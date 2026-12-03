import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMaintenanceMode } from "./maintenance-mode.js";

const SHA_OLD = "a".repeat(40);
const SHA_NEW = "b".repeat(40);

let home: string;
let oldHome: string | undefined;
let runs = { activeRuns: 0, pendingWakes: 0 };
const drain = () => ({ status: () => runs, start: vi.fn(), stop: vi.fn() });

function writeManifest(sha: string) {
  fs.mkdirSync(path.join(home, "cli"), { recursive: true });
  fs.writeFileSync(path.join(home, "cli", "install.json"),
    JSON.stringify({ source: "git", repo: "Aber-28/Lighthouse", ref: "master", sha, version: "1.0.0" }));
}
function writeShim(body: string) {
  const bin = path.join(home, ".local", "bin");
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, "paperclipai"), `#!/bin/bash\n${body}\n`, { mode: 0o755 });
}
function saveState(state: object) {
  fs.writeFileSync(path.join(home, "maintenance.json"), JSON.stringify(state));
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

beforeEach(() => {
  home = fs.mkdtempSync(path.join(os.tmpdir(), "lh-maint-"));
  oldHome = process.env.HOME;
  process.env.HOME = home;
  runs = { activeRuns: 0, pendingWakes: 0 };
});
afterEach(() => {
  process.env.HOME = oldHome;
  fs.rmSync(home, { recursive: true, force: true });
});

describe("maintenance mode service", () => {
  it("restores maintenance mode after a restart", () => {
    const d = drain();
    saveState({ maintenance: true, phase: "idle" });
    createMaintenanceMode({ drain: d, homeDir: home }).onBoot();
    expect(d.start).toHaveBeenCalledTimes(1);
  });

  it("shows the change log after the new version boots, and stays in maintenance", () => {
    writeManifest(SHA_NEW);
    saveState({ maintenance: true, phase: "updating", targetSha: SHA_NEW, changelog: [{ sha: SHA_NEW, title: "Fix" }] });
    const m = createMaintenanceMode({ drain: drain(), homeDir: home });
    m.onBoot();
    expect(m.status().phase).toBe("updated");
    expect(m.status().changelog).toHaveLength(1);
    m.acknowledge();
    expect(m.status().phase).toBe("idle");
    expect(m.status().maintenance).toBe(true);
    m.setMaintenance(false);
    expect(m.status().maintenance).toBe(false);
  });

  it("refuses to leave maintenance while an update is waiting", () => {
    writeManifest(SHA_OLD);
    saveState({ maintenance: true, phase: "idle", targetSha: SHA_NEW });
    runs = { activeRuns: 2, pendingWakes: 0 };
    const d = drain();
    const m = createMaintenanceMode({ drain: d, homeDir: home });
    m.onBoot();
    m.startUpdate();
    expect(m.status().phase).toBe("waiting");
    expect(() => m.setMaintenance(false)).toThrow(/in progress/);
    m.cancelUpdate();
    expect(m.status().phase).toBe("idle");
    expect(m.status().maintenance).toBe(true);
  });

  it("does not start the update while tasks run, and fails cleanly when the update command errors", async () => {
    writeManifest(SHA_OLD);
    writeShim("echo building; exit 3");
    saveState({ maintenance: true, phase: "idle", targetSha: SHA_NEW });
    runs = { activeRuns: 1, pendingWakes: 0 };
    const m = createMaintenanceMode({ drain: drain(), homeDir: home });
    m.onBoot();
    m.startUpdate();
    await wait(2600);
    expect(m.status().phase).toBe("waiting"); // a task is still running
    runs = { activeRuns: 0, pendingWakes: 0 };
    await wait(2600);
    expect(["updating", "failed"]).toContain(m.status().phase);
    await wait(3600);
    expect(m.status().phase).toBe("failed");
    expect(m.status().error).toMatch(/code 3/);
    expect(m.readLogTail()).toContain("building");
  }, 20_000);

  it("says so when this copy cannot update itself", async () => {
    const m = createMaintenanceMode({ drain: drain(), homeDir: home });
    m.onBoot();
    const result = await m.check();
    expect(result.supported).toBe(false);
  });
});
