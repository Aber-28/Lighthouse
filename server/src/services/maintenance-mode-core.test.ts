import { describe, expect, it } from "vitest";
import {
  buildChangelog,
  canStartUpdate,
  defaultMaintenanceState,
  isValidRepoSlug,
  parseMaintenanceState,
  reconcileAfterBoot,
  tailLines,
} from "./maintenance-mode-core.js";

const A = "a".repeat(40);
const B = "b".repeat(40);

describe("parseMaintenanceState", () => {
  it("falls back to maintenance off for missing or broken data", () => {
    expect(parseMaintenanceState(null).maintenance).toBe(false);
    expect(parseMaintenanceState("{nope").maintenance).toBe(false);
    expect(parseMaintenanceState("[]").phase).toBe("idle");
  });
  it("keeps valid fields and drops bad ones", () => {
    const s = parseMaintenanceState(JSON.stringify({
      maintenance: true, phase: "bogus", targetSha: B,
      changelog: [{ sha: A, title: "x" }, { sha: 1 }, null],
    }));
    expect(s.maintenance).toBe(true);
    expect(s.phase).toBe("idle");
    expect(s.targetSha).toBe(B);
    expect(s.changelog).toHaveLength(1);
  });
});

describe("buildChangelog", () => {
  it("is newest first, skips merges, uses the first line only", () => {
    const out = buildChangelog({ commits: [
      { sha: A, parents: [{}], commit: { message: "Old change\n\nbody", author: { name: "Ann", date: "d1" } }, html_url: "u1" },
      { sha: "m", parents: [{}, {}], commit: { message: "Merge branch" } },
      { sha: B, parents: [{}], commit: { message: "New change" }, author: { login: "bob" } },
    ] });
    expect(out.map((e) => e.title)).toEqual(["New change", "Old change"]);
    expect(out[0]!.author).toBe("bob");
    expect(out[1]!.author).toBe("Ann");
  });
  it("tolerates garbage", () => {
    expect(buildChangelog(null)).toEqual([]);
    expect(buildChangelog({ commits: "x" })).toEqual([]);
  });
});

describe("reconcileAfterBoot", () => {
  const base = { ...defaultMaintenanceState(), maintenance: true, targetSha: B };
  it("updating + new commit installed -> updated, stays in maintenance", () => {
    const s = reconcileAfterBoot({ ...base, phase: "updating" }, B);
    expect(s.phase).toBe("updated");
    expect(s.maintenance).toBe(true);
  });
  it("updating + still old commit -> failed", () => {
    const s = reconcileAfterBoot({ ...base, phase: "updating" }, A);
    expect(s.phase).toBe("failed");
    expect(s.error).toMatch(/previous version/);
  });
  it("waiting -> idle, maintenance untouched", () => {
    const s = reconcileAfterBoot({ ...base, phase: "waiting" }, A);
    expect(s.phase).toBe("idle");
    expect(s.maintenance).toBe(true);
  });
});

describe("canStartUpdate", () => {
  const waiting = { ...defaultMaintenanceState(), maintenance: true, phase: "waiting" as const };
  it("needs maintenance on, waiting phase and no work", () => {
    expect(canStartUpdate(waiting, { activeRuns: 0, pendingWakes: 0 })).toBe(true);
    expect(canStartUpdate(waiting, { activeRuns: 1, pendingWakes: 0 })).toBe(false);
    expect(canStartUpdate(waiting, { activeRuns: 0, pendingWakes: 2 })).toBe(false);
    expect(canStartUpdate({ ...waiting, maintenance: false }, { activeRuns: 0, pendingWakes: 0 })).toBe(false);
    expect(canStartUpdate({ ...waiting, phase: "idle" }, { activeRuns: 0, pendingWakes: 0 })).toBe(false);
  });
});

describe("misc", () => {
  it("validates repo slugs", () => {
    expect(isValidRepoSlug("Aber-28/Lighthouse")).toBe(true);
    expect(isValidRepoSlug("a/b/c")).toBe(false);
    expect(isValidRepoSlug("../x")).toBe(false);
  });
  it("tails lines", () => {
    expect(tailLines("1\n2\n3\n", 2)).toBe("2\n3");
  });
});
