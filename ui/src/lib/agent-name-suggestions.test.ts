import { describe, expect, it } from "vitest";
import { FRANCHISES, matchFranchises, parseTitles, suggestNames, toSuggestionRole } from "./agent-name-suggestions";

describe("agent name suggestions", () => {
  it("offers at least 12 worlds, each with names for a CEO", () => {
    expect(FRANCHISES.length).toBeGreaterThanOrEqual(12);
    for (const f of FRANCHISES) {
      expect(suggestNames({ worlds: [f.id], role: "ceo" }).suggestions.length, f.title).toBeGreaterThan(0);
    }
    expect(new Set(FRANCHISES.map((f) => f.id)).size).toBe(FRANCHISES.length);
  });

  it("treats the first (general) agent as the CEO", () => {
    expect(toSuggestionRole("general")).toBe("ceo");
    expect(toSuggestionRole("")).toBe("ceo");
    expect(toSuggestionRole("cto")).toBe("cto");
  });

  it("suggests leaders for a CEO", () => {
    const names = suggestNames({ worlds: ["marvel"], role: "ceo" }).suggestions.map((s) => s.name);
    expect(names).toContain("Nick Fury");
    expect(suggestNames({ worlds: ["greek"], role: "ceo" }).suggestions.map((s) => s.name)).toContain("Zeus");
  });

  it("changes with the role", () => {
    const ceo = suggestNames({ worlds: ["fma"], role: "ceo", limit: 20 }).suggestions.map((s) => s.name);
    const eng = suggestNames({ worlds: ["fma"], role: "engineer", limit: 20 }).suggestions.map((s) => s.name);
    expect(ceo).toContain("Roy Mustang");
    expect(eng).toContain("Winry Rockbell");
    expect(ceo).not.toContain("Winry Rockbell");
  });

  it("mixes several selected worlds", () => {
    const r = suggestNames({ worlds: ["greek", "disney", "starwars"], role: "ceo", limit: 9 });
    expect(new Set(r.suggestions.map((s) => s.from))).toEqual(new Set(["Greek gods", "Disney", "Star Wars"]));
  });

  it("combines ticked worlds with typed titles", () => {
    expect(parseTitles("Star Trek, The Matrix ,")).toEqual(["Star Trek", "The Matrix"]);
    const r = suggestNames({ worlds: ["norse"], titles: parseTitles("Star Trek, Zorblax"), role: "ceo", limit: 12 });
    const from = new Set(r.suggestions.map((s) => s.from));
    expect(from.has("Norse gods")).toBe(true);
    expect(from.has("Star Trek")).toBe(true);
    expect(r.unknownTitles).toEqual(["Zorblax"]);
  });

  it("suggests names of any role for agents added after the first", () => {
    expect(toSuggestionRole("any")).toBe("any");
    const names = suggestNames({ worlds: ["marvel"], role: "any", limit: 30 }).suggestions.map((s) => s.name);
    expect(names).toContain("Nick Fury");
    expect(names).toContain("Shuri");
    expect(names).toContain("Okoye");
  });

  it("returns nothing when nothing is chosen", () => {
    expect(suggestNames({ role: "ceo" }).suggestions).toEqual([]);
  });

  it("matches whole words only", () => {
    expect(matchFranchises("naruto")[0]?.id).toBe("naruto");
    expect(matchFranchises("zzz")).toEqual([]);
  });
});
