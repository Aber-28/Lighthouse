import { api } from "./client";

export type MaintenancePhase = "idle" | "waiting" | "updating" | "updated" | "failed";

export type ChangelogEntry = {
  sha: string;
  title: string;
  author: string | null;
  date: string | null;
  url: string | null;
};

export type MaintenanceStatus = {
  maintenance: boolean;
  phase: MaintenancePhase;
  repo: string | null;
  ref: string | null;
  fromSha: string | null;
  targetSha: string | null;
  fromVersion: string | null;
  changelog: ChangelogEntry[];
  startedAt: string | null;
  error: string | null;
  installed: { source: string | null; repo: string | null; ref: string | null; sha: string | null; version: string | null } | null;
  activeRuns: number;
  pendingWakes: number;
  canManage?: boolean;
  logTail?: string;
};

export type UpdateCheck =
  | { supported: false; reason: string; changelog: ChangelogEntry[] }
  | {
      supported: true;
      updateAvailable: boolean;
      repo: string;
      ref: string;
      currentSha: string;
      currentVersion: string | null;
      latestSha: string;
      changelog: ChangelogEntry[];
    };

export const maintenanceApi = {
  status: () => api.get<MaintenanceStatus>("/instance/maintenance"),
  check: () => api.post<UpdateCheck>("/instance/maintenance/check", {}),
  startUpdate: () => api.post<MaintenanceStatus>("/instance/maintenance/start-update", {}),
  cancel: () => api.post<MaintenanceStatus>("/instance/maintenance/cancel", {}),
  acknowledge: () => api.post<MaintenanceStatus>("/instance/maintenance/acknowledge", {}),
  setMode: (on: boolean) => api.post<MaintenanceStatus>("/instance/maintenance/mode", { on }),
};

export const CHECK_FOR_UPDATE_EVENT = "lighthouse:check-for-update";
