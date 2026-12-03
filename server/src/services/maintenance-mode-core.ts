/**
 * Pure helpers for Lighthouse "maintenance mode" and the in-app update flow.
 * No I/O here, so every rule can be unit tested without a server or a database.
 */

export type MaintenancePhase = "idle" | "waiting" | "updating" | "updated" | "failed";

export type ChangelogEntry = {
  sha: string;
  title: string;
  author: string | null;
  date: string | null;
  url: string | null;
};

export type MaintenanceState = {
  /** True while no new task may start. Survives a service restart. */
  maintenance: boolean;
  phase: MaintenancePhase;
  repo: string | null;
  ref: string | null;
  fromSha: string | null;
  targetSha: string | null;
  fromVersion: string | null;
  changelog: ChangelogEntry[];
  startedAt: string | null;
  updatedAt: string;
  error: string | null;
  logPath: string | null;
};

const PHASES: ReadonlySet<string> = new Set(["idle", "waiting", "updating", "updated", "failed"]);
const MAX_CHANGELOG = 100;

export function defaultMaintenanceState(now = new Date()): MaintenanceState {
  return {
    maintenance: false,
    phase: "idle",
    repo: null,
    ref: null,
    fromSha: null,
    targetSha: null,
    fromVersion: null,
    changelog: [],
    startedAt: null,
    updatedAt: now.toISOString(),
    error: null,
    logPath: null,
  };
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Tolerant parse: anything unreadable becomes the default (maintenance off). */
export function parseMaintenanceState(raw: string | null | undefined, now = new Date()): MaintenanceState {
  const base = defaultMaintenanceState(now);
  if (!raw) return base;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return base; }
  if (!data || typeof data !== "object") return base;
  const d = data as Record<string, unknown>;
  const changelog = Array.isArray(d.changelog)
    ? d.changelog.flatMap((item): ChangelogEntry[] => {
        if (!item || typeof item !== "object") return [];
        const e = item as Record<string, unknown>;
        const sha = str(e.sha);
        const title = str(e.title);
        return sha && title ? [{ sha, title, author: str(e.author), date: str(e.date), url: str(e.url) }] : [];
      }).slice(0, MAX_CHANGELOG)
    : [];
  return {
    maintenance: d.maintenance === true,
    phase: typeof d.phase === "string" && PHASES.has(d.phase) ? (d.phase as MaintenancePhase) : "idle",
    repo: str(d.repo),
    ref: str(d.ref),
    fromSha: str(d.fromSha),
    targetSha: str(d.targetSha),
    fromVersion: str(d.fromVersion),
    changelog,
    startedAt: str(d.startedAt),
    updatedAt: str(d.updatedAt) ?? base.updatedAt,
    error: str(d.error),
    logPath: str(d.logPath),
  };
}

/** GitHub "owner/name" only; this value ends up in an API URL. */
export function isValidRepoSlug(repo: unknown): repo is string {
  if (typeof repo !== "string" || !/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(repo)) return false;
  return repo.split("/").every((part) => part !== "." && part !== "..");
}

export function isFullSha(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{40}$/i.test(value);
}

type CompareCommit = {
  sha?: unknown;
  html_url?: unknown;
  parents?: unknown;
  commit?: { message?: unknown; author?: { name?: unknown; date?: unknown } | null } | null;
  author?: { login?: unknown } | null;
};

/**
 * Turn GitHub's compare response into a plain change log: newest first, merge
 * commits dropped, first line of each message only.
 */
export function buildChangelog(compare: unknown): ChangelogEntry[] {
  const commits = (compare as { commits?: unknown } | null)?.commits;
  if (!Array.isArray(commits)) return [];
  const entries: ChangelogEntry[] = [];
  for (const raw of commits as CompareCommit[]) {
    if (!raw || typeof raw !== "object") continue;
    if (Array.isArray(raw.parents) && raw.parents.length > 1) continue;
    const sha = str(raw.sha);
    const message = str(raw.commit?.message);
    if (!sha || !message) continue;
    const title = message.split("\n")[0]!.trim();
    if (!title) continue;
    entries.push({
      sha,
      title: title.slice(0, 200),
      author: str(raw.commit?.author?.name) ?? str(raw.author?.login),
      date: str(raw.commit?.author?.date),
      url: str(raw.html_url),
    });
  }
  return entries.reverse().slice(0, MAX_CHANGELOG);
}

/**
 * Decide what a freshly started server should believe about an update that was
 * in flight when the previous process stopped.
 *  - updating + the installed commit is now the target  -> updated (show the change log)
 *  - updating + still on the old commit                  -> failed (rolled back or never ran)
 *  - waiting                                             -> idle (the update never started)
 * Maintenance mode itself is never changed here: the user leaves it explicitly.
 */
export function reconcileAfterBoot(
  state: MaintenanceState,
  installedSha: string | null,
  now = new Date(),
): MaintenanceState {
  const stamp = now.toISOString();
  if (state.phase === "updating") {
    if (installedSha && state.targetSha && installedSha.toLowerCase() === state.targetSha.toLowerCase()) {
      return { ...state, phase: "updated", error: null, updatedAt: stamp };
    }
    return {
      ...state,
      phase: "failed",
      error: "The update did not finish. Lighthouse is still on the previous version.",
      updatedAt: stamp,
    };
  }
  if (state.phase === "waiting") return { ...state, phase: "idle", updatedAt: stamp };
  return state;
}

/**
 * The update may start only when maintenance mode is on, the user asked for it
 * (phase "waiting") and nothing is running or about to run.
 */
export function canStartUpdate(
  state: MaintenanceState,
  drain: { activeRuns: number; pendingWakes: number },
): boolean {
  return state.maintenance && state.phase === "waiting" && drain.activeRuns === 0 && drain.pendingWakes === 0;
}

export function tailLines(text: string, count: number): string {
  const lines = text.split(/\r?\n/);
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines.slice(-count).join("\n");
}
