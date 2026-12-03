import { describe, expect, it } from "vitest";
import type { MaintenanceStatus } from "@/api/maintenance";
import { resolveDialogView, shortSha } from "./maintenance-view";

const base: MaintenanceStatus = {
  maintenance: false, phase: "idle", repo: null, ref: null, fromSha: null, targetSha: null, fromVersion: null,
  changelog: [], startedAt: null, error: null, installed: null, activeRuns: 0, pendingWakes: 0, canManage: true,
};

describe("resolveDialogView", () => {
  it("stays hidden until the user asks", () => {
    expect(resolveDialogView({ status: base, serverUnreachable: false, userOpened: false, checkState: "idle" })).toBe("hidden");
  });
  it("server progress wins over the local conversation", () => {
    for (const phase of ["waiting", "updating", "updated", "failed"] as const) {
      expect(resolveDialogView({ status: { ...base, phase }, serverUnreachable: false, userOpened: false, checkState: "idle" })).toBe(phase);
    }
  });
  it("shows the change log after a restart without any click", () => {
    expect(resolveDialogView({ status: { ...base, phase: "updated", maintenance: true }, serverUnreachable: false, userOpened: false, checkState: "idle" })).toBe("updated");
  });
  it("non-admins never get the dialog from server phases", () => {
    expect(resolveDialogView({ status: { ...base, phase: "updated", canManage: false }, serverUnreachable: false, userOpened: false, checkState: "idle" })).toBe("hidden");
  });
  it("keeps showing progress while the service is down mid-update", () => {
    expect(resolveDialogView({ status: undefined, serverUnreachable: true, userOpened: true, checkState: "idle" })).toBe("updating");
  });
  it("walks the check conversation", () => {
    const s = (checkState: Parameters<typeof resolveDialogView>[0]["checkState"]) =>
      resolveDialogView({ status: base, serverUnreachable: false, userOpened: true, checkState });
    expect(s("checking")).toBe("checking");
    expect(s("up-to-date")).toBe("up-to-date");
    expect(s("available")).toBe("available");
    expect(s("error")).toBe("check-error");
    expect(s("unsupported")).toBe("unsupported");
  });
  it("shortens shas", () => {
    expect(shortSha("0123456789abcdef")).toBe("0123456");
    expect(shortSha(null)).toBe("");
  });
});
