import type { MaintenanceStatus } from "@/api/maintenance";

export type DialogView =
  | "hidden"
  | "checking"
  | "up-to-date"
  | "unsupported"
  | "check-error"
  | "available"
  | "waiting"
  | "updating"
  | "updated"
  | "failed";

/**
 * What the update dialog shows. The server owns the real progress (waiting,
 * updating, updated, failed), so those always win; the rest is the local
 * "Check for update" conversation.
 */
export function resolveDialogView(input: {
  status: MaintenanceStatus | undefined;
  serverUnreachable: boolean;
  userOpened: boolean;
  checkState: "idle" | "checking" | "up-to-date" | "unsupported" | "error" | "available";
}): DialogView {
  const { status, serverUnreachable, userOpened, checkState } = input;
  if (status?.canManage) {
    if (status.phase === "waiting") return "waiting";
    if (status.phase === "updating") return "updating";
    if (status.phase === "updated") return "updated";
    if (status.phase === "failed") return "failed";
  }
  // The service is restarting after an update we started: keep the user informed.
  if (serverUnreachable && userOpened && checkState === "idle") return "updating";
  if (!userOpened) return "hidden";
  switch (checkState) {
    case "checking": return "checking";
    case "up-to-date": return "up-to-date";
    case "unsupported": return "unsupported";
    case "error": return "check-error";
    case "available": return "available";
    default: return "checking";
  }
}

export function shortSha(sha: string | null | undefined): string {
  return sha ? sha.slice(0, 7) : "";
}
