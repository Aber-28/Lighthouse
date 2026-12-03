import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { logger } from "../middleware/logger.js";
import { resolvePaperclipHomeDir } from "../home-paths.js";
import {
  buildChangelog,
  canStartUpdate,
  defaultMaintenanceState,
  isFullSha,
  isValidRepoSlug,
  parseMaintenanceState,
  reconcileAfterBoot,
  tailLines,
  type MaintenanceState,
} from "./maintenance-mode-core.js";

type Manifest = { source?: string; repo?: string; ref?: string; sha?: string; version?: string };

export type UpdateCheckResult =
  | { supported: false; reason: string }
  | {
      supported: true;
      updateAvailable: boolean;
      repo: string;
      ref: string;
      currentSha: string;
      currentVersion: string | null;
      latestSha: string;
    };

const GITHUB_TIMEOUT_MS = 15_000;
const WAIT_POLL_MS = 2_000;

async function githubJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "lighthouse-update-check" },
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status} for ${new URL(url).pathname}`);
  }
  return response.json();
}

/** The existing process-wide task drain (see task-admission.ts) is what actually stops new tasks. */
export type TaskDrainControl = {
  status: () => { activeRuns: number; pendingWakes: number };
  start: () => unknown;
  stop: () => unknown;
};

export function createMaintenanceMode(options: { drain: TaskDrainControl; homeDir?: string }) {
  const { drain: taskDrain } = options;
  const homeDir = options.homeDir ?? resolvePaperclipHomeDir();
  const statePath = path.join(homeDir, "maintenance.json");
  const manifestPath = path.join(homeDir, "cli", "install.json");
  const logPath = path.join(homeDir, "logs", "lighthouse-update.log");
  const exitPath = path.join(homeDir, "logs", "lighthouse-update.exit");
  let state: MaintenanceState = defaultMaintenanceState();
  let waitTimer: NodeJS.Timeout | null = null;
  let watchTimer: NodeJS.Timeout | null = null;

  function readManifest(): Manifest | null {
    try {
      return JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Manifest;
    } catch {
      return null;
    }
  }

  function save(next: MaintenanceState): MaintenanceState {
    state = { ...next, updatedAt: new Date().toISOString() };
    try {
      fs.mkdirSync(homeDir, { recursive: true });
      const tmp = `${statePath}.tmp-${process.pid}`;
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2), { mode: 0o600 });
      fs.renameSync(tmp, statePath);
    } catch (error) {
      logger.warn({ err: error }, "could not save maintenance state");
    }
    return state;
  }

  function stopWaiting() {
    if (waitTimer) clearInterval(waitTimer);
    waitTimer = null;
  }

  // The update command ends the process we run in. If it ends any other way, this server
  // is still alive, so the update did not take effect: say so instead of waiting forever.
  function watchUpdate() {
    if (watchTimer) clearInterval(watchTimer);
    const began = Date.now();
    watchTimer = setInterval(() => {
      if (state.phase !== "updating") { clearInterval(watchTimer!); watchTimer = null; return; }
      let code: string | null = null;
      try { code = fs.readFileSync(exitPath, "utf8").trim(); } catch { /* still running */ }
      if (code === null) return;
      if (code !== "0") {
        clearInterval(watchTimer!); watchTimer = null;
        save({ ...state, phase: "failed", error: `The update stopped with an error (code ${code}). Lighthouse is still on the previous version.` });
      } else if (Date.now() - began > 20_000 || fs.statSync(exitPath).mtimeMs < Date.now() - 20_000) {
        clearInterval(watchTimer!); watchTimer = null;
        save({ ...state, phase: "failed", error: "The update was installed but the service did not restart on its own. Restart Lighthouse to finish." });
      }
    }, 3_000);
    watchTimer.unref?.();
  }

  function startWaiting() {
    stopWaiting();
    waitTimer = setInterval(() => {
      if (state.phase !== "waiting") return stopWaiting();
      if (canStartUpdate(state, taskDrain.status())) {
        stopWaiting();
        launchUpdate();
      }
    }, WAIT_POLL_MS);
    waitTimer.unref?.();
  }

  function launchUpdate() {
    const shim = path.join(process.env.HOME ?? path.dirname(homeDir), ".local", "bin", "paperclipai");
    if (!fs.existsSync(shim)) {
      save({ ...state, phase: "failed", error: `The Lighthouse command was not found at ${shim}.` });
      return;
    }
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.writeFileSync(logPath, `Lighthouse update started ${new Date().toISOString()}\n`);
    fs.rmSync(exitPath, { force: true });
    save({ ...state, phase: "updating", startedAt: new Date().toISOString(), error: null, logPath });
    // Run through bash so the exit code is recorded for the watchdog above.
    const args = ["-c", '"$1" update --yes; echo $? > "$2"', "lighthouse-update", shim, exitPath];
    // The update restarts this service. A service manager can kill every process that
    // belongs to the service, so prefer a separate transient unit that survives the restart.
    const env = { ...process.env, PATH: process.env.PATH ?? "/usr/local/bin:/usr/bin:/bin" };
    const setenv = Object.entries(env)
      .filter(([key]) => key === "PATH" || key === "HOME" || key.startsWith("PAPERCLIP_"))
      .flatMap(([key, value]) => (value === undefined ? [] : [`--setenv=${key}=${value}`]));
    const unit = `lighthouse-update-${Date.now()}`;
    const viaSystemd = spawnSync("systemd-run", [
      "--user", "--collect", "--quiet", `--unit=${unit}`,
      `--property=StandardOutput=append:${logPath}`, `--property=StandardError=append:${logPath}`,
      ...setenv, "/bin/bash", ...args,
    ], { timeout: 10_000 });
    if (viaSystemd.status === 0) {
      watchUpdate();
      logger.info({ unit }, "maintenance: update started in a separate systemd unit");
      return;
    }
    const out = fs.openSync(logPath, "a");
    const child = spawn("/bin/bash", args, { detached: true, stdio: ["ignore", out, out], env });
    child.on("error", (error) => {
      save({ ...state, phase: "failed", error: `Could not start the update: ${error.message}` });
    });
    child.unref();
    watchUpdate();
    logger.info({ pid: child.pid }, "maintenance: update started as a detached process");
  }

  return {
    /** Call once at server start: restore maintenance mode and settle an interrupted update. */
    onBoot() {
      let raw: string | null = null;
      try { raw = fs.readFileSync(statePath, "utf8"); } catch { /* first run */ }
      state = reconcileAfterBoot(parseMaintenanceState(raw), readManifest()?.sha ?? null);
      if (raw) save(state);
      if (state.maintenance) {
        taskDrain.start();
        logger.warn("maintenance mode is ON: new tasks will not start until it is switched off");
      }
    },

    status() {
      const manifest = readManifest();
      const drain = taskDrain.status();
      return {
        ...state,
        installed: manifest
          ? { source: manifest.source ?? null, repo: manifest.repo ?? null, ref: manifest.ref ?? null,
              sha: manifest.sha ?? null, version: manifest.version ?? null }
          : null,
        activeRuns: drain.activeRuns,
        pendingWakes: drain.pendingWakes,
      };
    },

    /** Ask GitHub whether the installed commit is behind, and build the change log. */
    async check(): Promise<UpdateCheckResult & { changelog: MaintenanceState["changelog"] }> {
      const manifest = readManifest();
      if (!manifest || manifest.source !== "git" || !isValidRepoSlug(manifest.repo) || !manifest.ref || !isFullSha(manifest.sha)) {
        return {
          supported: false, changelog: [],
          reason: "This copy of Lighthouse was not installed with the one-line installer, so it cannot update itself. Re-run the installer to update.",
        };
      }
      const { repo, ref, sha } = manifest;
      const head = await githubJson(`https://api.github.com/repos/${repo}/commits/${encodeURIComponent(ref)}`);
      const latestSha = (head as { sha?: unknown }).sha;
      if (!isFullSha(latestSha)) throw new Error("GitHub did not return a commit for the update branch.");
      const updateAvailable = latestSha.toLowerCase() !== sha.toLowerCase();
      let changelog: MaintenanceState["changelog"] = [];
      if (updateAvailable) {
        const compare = await githubJson(`https://api.github.com/repos/${repo}/compare/${sha}...${latestSha}`);
        changelog = buildChangelog(compare);
      }
      // Keep what a returning user needs; never disturb an update that is already running.
      if (state.phase === "idle" || state.phase === "failed") {
        save({ ...state, phase: "idle", error: null, repo, ref, fromSha: sha, targetSha: updateAvailable ? latestSha : null,
          fromVersion: manifest.version ?? null, changelog: updateAvailable ? changelog : [] });
      }
      return { supported: true, updateAvailable, repo, ref, currentSha: sha, currentVersion: manifest.version ?? null,
        latestSha, changelog };
    },

    setMaintenance(on: boolean) {
      if (!on && (state.phase === "waiting" || state.phase === "updating")) {
        throw new Error("An update is in progress. Cancel it first, or wait for it to finish.");
      }
      if (on) taskDrain.start(); else taskDrain.stop();
      return save({ ...state, maintenance: on });
    },

    /** The user said yes to maintenance mode: stop new tasks and update once running ones finish. */
    startUpdate() {
      if (state.phase === "waiting" || state.phase === "updating") return state;
      if (!state.targetSha || !isFullSha(state.targetSha)) {
        throw new Error("Check for an update first.");
      }
      taskDrain.start();
      save({ ...state, maintenance: true, phase: "waiting", error: null });
      startWaiting();
      return state;
    },

    /** Stop waiting for running tasks. Maintenance mode stays on until the user leaves it. */
    cancelUpdate() {
      if (state.phase !== "waiting") throw new Error("There is no update waiting to start.");
      stopWaiting();
      return save({ ...state, phase: "idle" });
    },

    /** The user clicked OK on the change log (or on a failure). */
    acknowledge() {
      if (state.phase !== "updated" && state.phase !== "failed") return state;
      return save({ ...state, phase: "idle", error: null, changelog: state.phase === "updated" ? [] : state.changelog,
        targetSha: state.phase === "updated" ? null : state.targetSha });
    },

    readLogTail(lines = 30): string {
      try { return tailLines(fs.readFileSync(logPath, "utf8"), lines); } catch { return ""; }
    },
  };
}

export type MaintenanceMode = ReturnType<typeof createMaintenanceMode>;
