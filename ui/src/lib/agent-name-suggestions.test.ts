import { describe, expect, it } from "vitest";
import { matchFranchises, parseTitles, suggestNames, toSuggestionRole } from "./agent-name-suggestions";

describe("agent name suggestions", () => {
  it("treats the first (general) agent as the CEO", () => {
    expect(toSuggestionRole("general")).toBe("ceo");
    expect(toSuggestionRole("")).toBe("ceo");
    expect(toSuggestionRole("cto")).toBe("cto");
  });

  it("suggests leaders for a CEO from Marvel", () => {
    const { suggestions } = suggestNames({ theme: "marvel", role: "ceo" });
    expect(suggestions.map((s) => s.name)).toContain("Nick Fury");
    expect(suggestions.every((s) => s.from === "Marvel")).toBe(true);
  });

  it("changes with the role", () => {
    const ceo = suggestNames({ theme: "manga", role: "ceo", limit: 20 }).suggestions.map((s) => s.name);
    const eng = suggestNames({ theme: "manga", role: "engineer", limit: 20 }).suggestions.map((s) => s.name);
    expect(ceo).toContain("Roy Mustang");
    expect(eng).toContain("Winry Rockbell");
    expect(ceo).not.toContain("Winry Rockbell");
  });

  it("uses the typed titles for Other", () => {
    expect(parseTitles("Star Trek, The Matrix ,")).toEqual(["Star Trek", "The Matrix"]);
    const r = suggestNames({ theme: "other", titles: parseTitles("Star Trek, Zorblax"), role: "ceo" });
    expect(r.suggestions.map((s) => s.name)).toContain("Jean-Luc Picard");
    expect(r.suggestions.every((s) => s.from === "Star Trek")).toBe(true);
    expect(r.unknownTitles).toEqual(["Zorblax"]);
  });

  it("narrows a theme when a matching title is typed", () => {
    const r = suggestNames({ theme: "films", titles: ["Harry Potter"], role: "ceo" });
    expect(r.suggestions.every((s) => s.from === "Harry Potter")).toBe(true);
  });

  it("matches whole words only", () => {
    expect(matchFranchises("naruto")[0]?.id).toBe("naruto");
    expect(matchFranchises("zzz")).toEqual([]);
  });
});
