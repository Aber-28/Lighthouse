// Lighthouse: name suggestions for the first agent (the CEO) in the onboarding wizard.
// Pure data and functions, so they can be tested without React. Everything is built in:
// no network call and no API key.

export type SuggestionRole =
  | "ceo" | "cto" | "cmo" | "cfo" | "security" | "engineer"
  | "designer" | "pm" | "qa" | "devops" | "researcher" | "general";

export type NameTheme = "marvel" | "films" | "manga" | "other";

export interface Character {
  name: string;
  /** Roles this character fits, best fit first. */
  roles: SuggestionRole[];
}

export interface Franchise {
  id: string;
  title: string;
  /** Lower-case words a user might type for this title. */
  aliases: string[];
  group: Exclude<NameTheme, "other">;
  characters: Character[];
}

export const FRANCHISES: Franchise[] = [
  { id: "marvel", title: "Marvel", group: "marvel", aliases: ["marvel", "avengers", "mcu", "iron man", "x-men", "x men", "spider-man", "spiderman", "black panther", "guardians of the galaxy"], characters: [
    { name: "Nick Fury", roles: ["ceo", "security"] },
    { name: "Tony Stark", roles: ["cto", "ceo", "engineer"] },
    { name: "Pepper Potts", roles: ["ceo", "cfo", "pm"] },
    { name: "Peggy Carter", roles: ["ceo", "security"] },
    { name: "Shuri", roles: ["cto", "engineer", "researcher"] },
    { name: "Doctor Strange", roles: ["ceo", "researcher"] },
    { name: "Bruce Banner", roles: ["researcher", "engineer", "qa"] },
    { name: "Natasha Romanoff", roles: ["security", "researcher"] },
    { name: "Okoye", roles: ["security"] },
    { name: "Maria Hill", roles: ["pm", "ceo", "devops"] },
    { name: "Wong", roles: ["pm", "researcher", "general"] },
    { name: "J.A.R.V.I.S.", roles: ["devops", "pm", "general"] },
    { name: "Rocket", roles: ["engineer", "devops"] },
    { name: "Loki", roles: ["cmo", "designer"] },
    { name: "Happy Hogan", roles: ["pm", "security", "general"] },
  ] },
  { id: "starwars", title: "Star Wars", group: "films", aliases: ["star wars", "starwars", "jedi", "mandalorian"], characters: [
    { name: "Leia Organa", roles: ["ceo", "cmo"] },
    { name: "Yoda", roles: ["ceo", "researcher"] },
    { name: "Obi-Wan Kenobi", roles: ["ceo", "pm"] },
    { name: "R2-D2", roles: ["engineer", "devops", "qa"] },
    { name: "C-3PO", roles: ["pm", "cmo", "general"] },
    { name: "Han Solo", roles: ["devops", "general"] },
    { name: "Chewbacca", roles: ["engineer", "devops"] },
    { name: "Mon Mothma", roles: ["ceo"] },
    { name: "Lando Calrissian", roles: ["cfo", "cmo"] },
    { name: "Admiral Ackbar", roles: ["security", "qa"] },
  ] },
  { id: "lotr", title: "The Lord of the Rings", group: "films", aliases: ["lord of the rings", "lotr", "the hobbit", "hobbit", "middle-earth", "middle earth"], characters: [
    { name: "Gandalf", roles: ["ceo", "researcher"] },
    { name: "Aragorn", roles: ["ceo", "security"] },
    { name: "Galadriel", roles: ["ceo", "researcher"] },
    { name: "Elrond", roles: ["ceo", "pm"] },
    { name: "Samwise", roles: ["pm", "devops", "general"] },
    { name: "Legolas", roles: ["security", "qa"] },
    { name: "Gimli", roles: ["engineer", "security"] },
    { name: "Bilbo", roles: ["researcher", "designer"] },
    { name: "Saruman", roles: ["cto", "researcher"] },
  ] },
  { id: "harrypotter", title: "Harry Potter", group: "films", aliases: ["harry potter", "hogwarts", "potter"], characters: [
    { name: "Albus Dumbledore", roles: ["ceo", "researcher"] },
    { name: "Minerva McGonagall", roles: ["ceo", "pm"] },
    { name: "Hermione Granger", roles: ["cto", "researcher", "pm"] },
    { name: "Severus Snape", roles: ["security", "cfo", "qa"] },
    { name: "Luna Lovegood", roles: ["designer", "researcher"] },
    { name: "Arthur Weasley", roles: ["engineer", "devops"] },
    { name: "Rubeus Hagrid", roles: ["security", "general"] },
    { name: "Kingsley Shacklebolt", roles: ["security", "ceo"] },
  ] },
  { id: "startrek", title: "Star Trek", group: "films", aliases: ["star trek", "startrek", "enterprise", "starfleet"], characters: [
    { name: "Jean-Luc Picard", roles: ["ceo"] },
    { name: "Kathryn Janeway", roles: ["ceo", "researcher"] },
    { name: "Spock", roles: ["researcher", "cto", "qa"] },
    { name: "Data", roles: ["cto", "engineer", "researcher"] },
    { name: "Montgomery Scott", roles: ["engineer", "devops"] },
    { name: "Geordi La Forge", roles: ["engineer", "devops", "qa"] },
    { name: "Uhura", roles: ["cmo", "pm"] },
    { name: "Worf", roles: ["security"] },
    { name: "Beverly Crusher", roles: ["researcher", "qa"] },
  ] },
  { id: "matrix", title: "The Matrix", group: "films", aliases: ["matrix", "the matrix"], characters: [
    { name: "Morpheus", roles: ["ceo"] },
    { name: "Trinity", roles: ["security", "engineer"] },
    { name: "The Oracle", roles: ["researcher", "cmo"] },
    { name: "Tank", roles: ["devops", "engineer"] },
    { name: "Niobe", roles: ["ceo", "devops"] },
    { name: "Neo", roles: ["engineer", "cto"] },
  ] },
  { id: "godfather", title: "The Godfather", group: "films", aliases: ["godfather", "the godfather"], characters: [
    { name: "Vito Corleone", roles: ["ceo"] },
    { name: "Michael Corleone", roles: ["ceo", "cfo"] },
    { name: "Tom Hagen", roles: ["pm", "cfo", "researcher"] },
    { name: "Clemenza", roles: ["security", "devops"] },
  ] },
  { id: "backtothefuture", title: "Back to the Future", group: "films", aliases: ["back to the future", "bttf"], characters: [
    { name: "Doc Brown", roles: ["cto", "engineer", "researcher"] },
    { name: "Marty McFly", roles: ["general", "cmo"] },
  ] },
  { id: "ghibli", title: "Studio Ghibli", group: "films", aliases: ["ghibli", "studio ghibli", "spirited away", "totoro", "howl's moving castle", "howls moving castle", "kiki's delivery service", "princess mononoke"], characters: [
    { name: "Yubaba", roles: ["ceo", "cfo"] },
    { name: "Howl", roles: ["cto", "designer"] },
    { name: "Lady Eboshi", roles: ["ceo", "engineer"] },
    { name: "Kiki", roles: ["devops", "pm", "general"] },
    { name: "Sophie", roles: ["designer", "pm"] },
    { name: "Calcifer", roles: ["devops", "engineer"] },
    { name: "Totoro", roles: ["general"] },
    { name: "Nausicaä", roles: ["ceo", "researcher"] },
  ] },
  { id: "onepiece", title: "One Piece", group: "manga", aliases: ["one piece", "onepiece"], characters: [
    { name: "Monkey D. Luffy", roles: ["ceo"] },
    { name: "Nami", roles: ["cfo", "pm"] },
    { name: "Franky", roles: ["engineer", "cto", "devops"] },
    { name: "Usopp", roles: ["engineer", "designer"] },
    { name: "Nico Robin", roles: ["researcher"] },
    { name: "Zoro", roles: ["security"] },
    { name: "Sanji", roles: ["pm", "general"] },
    { name: "Chopper", roles: ["researcher", "qa"] },
    { name: "Brook", roles: ["designer", "cmo"] },
  ] },
  { id: "naruto", title: "Naruto", group: "manga", aliases: ["naruto", "boruto"], characters: [
    { name: "Tsunade", roles: ["ceo", "cfo"] },
    { name: "Kakashi Hatake", roles: ["ceo", "pm"] },
    { name: "Shikamaru Nara", roles: ["pm", "researcher", "ceo"] },
    { name: "Sakura Haruno", roles: ["qa", "researcher"] },
    { name: "Sai", roles: ["designer"] },
    { name: "Naruto Uzumaki", roles: ["ceo", "cmo"] },
    { name: "Itachi Uchiha", roles: ["security", "researcher"] },
    { name: "Shino Aburame", roles: ["researcher", "qa"] },
  ] },
  { id: "dragonball", title: "Dragon Ball", group: "manga", aliases: ["dragon ball", "dragonball", "dbz", "dragon ball z"], characters: [
    { name: "Bulma", roles: ["cto", "engineer", "ceo"] },
    { name: "Master Roshi", roles: ["ceo", "general"] },
    { name: "Piccolo", roles: ["security", "pm"] },
    { name: "Goku", roles: ["general", "cmo"] },
    { name: "Dr. Gero", roles: ["engineer", "researcher"] },
    { name: "Kami", roles: ["ceo", "researcher"] },
  ] },
  { id: "fma", title: "Fullmetal Alchemist", group: "manga", aliases: ["fullmetal alchemist", "fullmetal", "fma", "fullmetal alchemist brotherhood"], characters: [
    { name: "Roy Mustang", roles: ["ceo"] },
    { name: "Riza Hawkeye", roles: ["security", "pm"] },
    { name: "Edward Elric", roles: ["engineer", "cto", "researcher"] },
    { name: "Alphonse Elric", roles: ["qa", "pm"] },
    { name: "Winry Rockbell", roles: ["engineer", "devops"] },
    { name: "Izumi Curtis", roles: ["ceo", "researcher"] },
    { name: "Maes Hughes", roles: ["pm", "security", "cmo"] },
  ] },
  { id: "deathnote", title: "Death Note", group: "manga", aliases: ["death note", "deathnote"], characters: [
    { name: "L", roles: ["researcher", "security", "cto"] },
    { name: "Watari", roles: ["pm", "devops", "general"] },
    { name: "Near", roles: ["researcher", "ceo"] },
    { name: "Light Yagami", roles: ["ceo", "cmo"] },
    { name: "Ryuk", roles: ["qa", "general"] },
  ] },
  { id: "aot", title: "Attack on Titan", group: "manga", aliases: ["attack on titan", "aot", "shingeki no kyojin"], characters: [
    { name: "Erwin Smith", roles: ["ceo"] },
    { name: "Levi Ackerman", roles: ["security", "qa"] },
    { name: "Hange Zoë", roles: ["researcher", "engineer", "cto"] },
    { name: "Armin Arlert", roles: ["researcher", "ceo", "pm"] },
    { name: "Mikasa Ackerman", roles: ["security"] },
    { name: "Hitch Dreyse", roles: ["general"] },
  ] },
];

/** The first agent is the company's leader, so "general" suggests CEO-style names. */
export function toSuggestionRole(role: string | undefined | null): SuggestionRole {
  const r = (role ?? "").trim().toLowerCase();
  const known: SuggestionRole[] = ["ceo", "cto", "cmo", "cfo", "security", "engineer", "designer", "pm", "qa", "devops", "researcher"];
  return (known as string[]).includes(r) ? (r as SuggestionRole) : "ceo";
}

export function parseTitles(input: string): string[] {
  return input.split(/[,;\n]/).map((t) => t.trim()).filter(Boolean);
}

function norm(value: string): string {
  return value.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
}

/** Franchises that a typed title belongs to. Matches whole words or phrases only. */
export function matchFranchises(title: string): Franchise[] {
  const t = norm(title);
  if (!t) return [];
  return FRANCHISES.filter((f) =>
    [f.title, ...f.aliases].some((a) => {
      const n = norm(a);
      return n === t || ` ${t} `.includes(` ${n} `) || (t.length >= 4 && ` ${n} `.includes(` ${t} `));
    }),
  );
}

export interface SuggestInput {
  theme: NameTheme;
  /** Titles typed by the user. Used for "other"; for the three themes they narrow the list when they match. */
  titles?: string[];
  role?: string;
  limit?: number;
}

export interface Suggestion {
  name: string;
  from: string;
  fit: "best" | "good";
}

export interface SuggestResult {
  suggestions: Suggestion[];
  /** Titles the user typed that we do not have names for. */
  unknownTitles: string[];
}

/**
 * Suggest names. Characters that fit the role come first (best fit first), then the rest of the chosen
 * franchises. `shuffle` is injectable so tests are stable.
 */
export function suggestNames(input: SuggestInput, shuffle: (n: number) => number = () => 0): SuggestResult {
  const role = toSuggestionRole(input.role);
  const limit = input.limit ?? 6;
  const titles = input.titles ?? [];
  const unknownTitles: string[] = [];
  let pool: Franchise[] = [];

  if (input.theme === "other") {
    const seen = new Set<string>();
    for (const title of titles) {
      const found = matchFranchises(title);
      if (!found.length) unknownTitles.push(title);
      for (const f of found) if (!seen.has(f.id)) { seen.add(f.id); pool.push(f); }
    }
  } else {
    const inTheme = FRANCHISES.filter((f) => f.group === input.theme);
    const narrowed = new Set<string>();
    for (const title of titles) for (const f of matchFranchises(title)) if (f.group === input.theme) narrowed.add(f.id);
    pool = narrowed.size ? inTheme.filter((f) => narrowed.has(f.id)) : inTheme;
    for (const title of titles) if (!matchFranchises(title).length) unknownTitles.push(title);
  }

  const scored: Array<Suggestion & { score: number }> = [];
  for (const f of pool) {
    f.characters.forEach((c) => {
      const idx = c.roles.indexOf(role);
      if (idx === -1) return;
      scored.push({ name: c.name, from: f.title, fit: idx === 0 ? "best" : "good", score: (idx === 0 ? 0 : 1) + shuffle(scored.length) * 0.5 });
    });
  }
  scored.sort((a, b) => a.score - b.score);
  // Spread across franchises: take one from each in turn.
  const byFranchise = new Map<string, typeof scored>();
  for (const s of scored) byFranchise.set(s.from, [...(byFranchise.get(s.from) ?? []), s]);
  const out: Suggestion[] = [];
  while (out.length < limit && [...byFranchise.values()].some((l) => l.length)) {
    for (const list of byFranchise.values()) {
      const next = list.shift();
      if (next && out.length < limit) out.push({ name: next.name, from: next.from, fit: next.fit });
    }
  }
  return { suggestions: out, unknownTitles };
}
