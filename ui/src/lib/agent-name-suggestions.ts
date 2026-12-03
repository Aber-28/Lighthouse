// Lighthouse: name suggestions for the first agent (the CEO) in the onboarding wizard.
// Pure data and functions, so they can be tested without React. Everything is built in:
// no network call and no API key.

export type SuggestionRole =
  | "ceo" | "cto" | "cmo" | "cfo" | "security" | "engineer"
  | "designer" | "pm" | "qa" | "devops" | "researcher" | "general"
  /** Any role: every character fits (for agents added after the first, when no role is chosen yet). */
  | "any";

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
  characters: Character[];
}

export const FRANCHISES: Franchise[] = [
  { id: "marvel", title: "Marvel", aliases: ["marvel", "avengers", "mcu", "iron man", "x-men", "x men", "spider-man", "spiderman", "black panther", "guardians of the galaxy"], characters: [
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
  { id: "dc", title: "DC", aliases: ["dc", "dc comics", "batman", "superman", "wonder woman", "justice league", "gotham"], characters: [
    { name: "Batman", roles: ["ceo", "security"] },
    { name: "Wonder Woman", roles: ["ceo", "security"] },
    { name: "Superman", roles: ["ceo"] },
    { name: "Alfred Pennyworth", roles: ["pm", "devops", "cfo"] },
    { name: "Lucius Fox", roles: ["cto", "cfo", "engineer"] },
    { name: "Barbara Gordon", roles: ["researcher", "devops", "cto"] },
    { name: "Cyborg", roles: ["engineer", "devops"] },
    { name: "Martian Manhunter", roles: ["researcher", "qa"] },
    { name: "Lex Luthor", roles: ["ceo", "cto", "cfo"] },
    { name: "Commissioner Gordon", roles: ["security", "pm"] },
    { name: "Mister Terrific", roles: ["cto", "researcher"] },
  ] },
  { id: "disney", title: "Disney", aliases: ["disney", "walt disney", "frozen", "the lion king", "lion king", "mulan", "beauty and the beast", "tangled", "big hero 6", "aladdin"], characters: [
    { name: "Mufasa", roles: ["ceo"] },
    { name: "Elsa", roles: ["ceo"] },
    { name: "Mulan", roles: ["ceo", "security"] },
    { name: "Tiana", roles: ["cfo", "pm", "ceo"] },
    { name: "Belle", roles: ["researcher", "designer"] },
    { name: "Hiro Hamada", roles: ["cto", "engineer"] },
    { name: "Baymax", roles: ["qa", "general", "researcher"] },
    { name: "Jiminy Cricket", roles: ["qa", "general"] },
    { name: "Genie", roles: ["cmo", "designer"] },
    { name: "Rapunzel", roles: ["designer"] },
    { name: "Maleficent", roles: ["ceo", "security"] },
    { name: "Mickey Mouse", roles: ["ceo", "cmo"] },
  ] },
  { id: "pixar", title: "Pixar", aliases: ["pixar", "toy story", "the incredibles", "incredibles", "wall-e", "wall e", "inside out", "monsters inc", "monsters, inc", "up", "cars", "ratatouille", "finding nemo"], characters: [
    { name: "Woody", roles: ["ceo", "pm"] },
    { name: "Buzz Lightyear", roles: ["security", "ceo"] },
    { name: "Mr. Incredible", roles: ["ceo", "security"] },
    { name: "Edna Mode", roles: ["designer", "cto"] },
    { name: "WALL-E", roles: ["engineer", "devops"] },
    { name: "EVE", roles: ["researcher", "qa"] },
    { name: "Joy", roles: ["ceo", "cmo"] },
    { name: "Sulley", roles: ["ceo", "security"] },
    { name: "Mike Wazowski", roles: ["pm", "cmo"] },
    { name: "Remy", roles: ["designer", "researcher"] },
    { name: "Mater", roles: ["devops", "general"] },
    { name: "Dory", roles: ["general"] },
  ] },
  { id: "got", title: "Game of Thrones", aliases: ["game of thrones", "got", "a song of ice and fire", "westeros"], characters: [
    { name: "Daenerys Targaryen", roles: ["ceo"] },
    { name: "Ned Stark", roles: ["ceo", "security"] },
    { name: "Jon Snow", roles: ["ceo", "security"] },
    { name: "Tyrion Lannister", roles: ["cfo", "pm", "researcher"] },
    { name: "Varys", roles: ["researcher", "security"] },
    { name: "Arya Stark", roles: ["security"] },
    { name: "Samwell Tarly", roles: ["researcher", "pm"] },
    { name: "Petyr Baelish", roles: ["cfo", "cmo"] },
    { name: "Brienne of Tarth", roles: ["security", "qa"] },
    { name: "Davos Seaworth", roles: ["pm", "devops"] },
  ] },
  { id: "greek", title: "Greek gods", aliases: ["greek gods", "greek mythology", "greek", "olympus", "olympians", "percy jackson"], characters: [
    { name: "Zeus", roles: ["ceo"] },
    { name: "Athena", roles: ["ceo", "researcher", "cto"] },
    { name: "Hera", roles: ["ceo", "cfo"] },
    { name: "Hermes", roles: ["cmo", "devops", "pm"] },
    { name: "Hephaestus", roles: ["engineer", "cto", "devops"] },
    { name: "Apollo", roles: ["cmo", "designer", "researcher"] },
    { name: "Artemis", roles: ["security", "qa"] },
    { name: "Ares", roles: ["security"] },
    { name: "Poseidon", roles: ["devops", "ceo"] },
    { name: "Hades", roles: ["cfo", "ceo"] },
    { name: "Demeter", roles: ["pm", "general"] },
    { name: "Dionysus", roles: ["cmo", "designer"] },
    { name: "Prometheus", roles: ["cto", "researcher"] },
    { name: "Aphrodite", roles: ["designer", "cmo"] },
    { name: "Hestia", roles: ["pm", "general"] },
    { name: "Themis", roles: ["qa", "cfo"] },
  ] },
  { id: "norse", title: "Norse gods", aliases: ["norse gods", "norse mythology", "norse", "vikings", "asgard"], characters: [
    { name: "Odin", roles: ["ceo", "researcher"] },
    { name: "Frigg", roles: ["ceo", "pm"] },
    { name: "Thor", roles: ["security", "engineer"] },
    { name: "Freya", roles: ["ceo", "cmo"] },
    { name: "Heimdall", roles: ["security", "qa"] },
    { name: "Tyr", roles: ["security", "qa"] },
    { name: "Bragi", roles: ["cmo", "designer"] },
    { name: "Idun", roles: ["pm", "general"] },
    { name: "Mimir", roles: ["researcher", "cto"] },
    { name: "Njord", roles: ["cfo", "devops"] },
    { name: "Baldur", roles: ["designer", "cmo"] },
    { name: "Sindri", roles: ["engineer", "cto"] },
  ] },
  { id: "egyptian", title: "Egyptian gods", aliases: ["egyptian gods", "egyptian mythology", "egyptian", "egypt", "pharaoh"], characters: [
    { name: "Ra", roles: ["ceo"] },
    { name: "Isis", roles: ["ceo", "researcher"] },
    { name: "Osiris", roles: ["ceo", "cfo"] },
    { name: "Horus", roles: ["ceo", "security"] },
    { name: "Thoth", roles: ["researcher", "cto"] },
    { name: "Anubis", roles: ["security", "qa"] },
    { name: "Ptah", roles: ["engineer", "cto", "designer"] },
    { name: "Ma'at", roles: ["qa", "cfo"] },
    { name: "Bastet", roles: ["security", "designer"] },
    { name: "Sekhmet", roles: ["security"] },
    { name: "Hathor", roles: ["cmo", "designer"] },
    { name: "Seshat", roles: ["researcher", "pm"] },
  ] },
  { id: "starwars", title: "Star Wars", aliases: ["star wars", "starwars", "jedi", "mandalorian"], characters: [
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
  { id: "lotr", title: "The Lord of the Rings", aliases: ["lord of the rings", "lotr", "the hobbit", "hobbit", "middle-earth", "middle earth"], characters: [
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
  { id: "harrypotter", title: "Harry Potter", aliases: ["harry potter", "hogwarts", "potter"], characters: [
    { name: "Albus Dumbledore", roles: ["ceo", "researcher"] },
    { name: "Minerva McGonagall", roles: ["ceo", "pm"] },
    { name: "Hermione Granger", roles: ["cto", "researcher", "pm"] },
    { name: "Severus Snape", roles: ["security", "cfo", "qa"] },
    { name: "Luna Lovegood", roles: ["designer", "researcher"] },
    { name: "Arthur Weasley", roles: ["engineer", "devops"] },
    { name: "Rubeus Hagrid", roles: ["security", "general"] },
    { name: "Kingsley Shacklebolt", roles: ["security", "ceo"] },
  ] },
  { id: "startrek", title: "Star Trek", aliases: ["star trek", "startrek", "enterprise", "starfleet"], characters: [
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
  { id: "matrix", title: "The Matrix", aliases: ["matrix", "the matrix"], characters: [
    { name: "Morpheus", roles: ["ceo"] },
    { name: "Trinity", roles: ["security", "engineer"] },
    { name: "The Oracle", roles: ["researcher", "cmo"] },
    { name: "Tank", roles: ["devops", "engineer"] },
    { name: "Niobe", roles: ["ceo", "devops"] },
    { name: "Neo", roles: ["engineer", "cto"] },
  ] },
  { id: "godfather", title: "The Godfather", aliases: ["godfather", "the godfather"], characters: [
    { name: "Vito Corleone", roles: ["ceo"] },
    { name: "Michael Corleone", roles: ["ceo", "cfo"] },
    { name: "Tom Hagen", roles: ["pm", "cfo", "researcher"] },
    { name: "Clemenza", roles: ["security", "devops"] },
  ] },
  { id: "backtothefuture", title: "Back to the Future", aliases: ["back to the future", "bttf"], characters: [
    { name: "Doc Brown", roles: ["cto", "ceo", "engineer", "researcher"] },
    { name: "Marty McFly", roles: ["general", "cmo"] },
    { name: "Clara Clayton", roles: ["researcher", "ceo"] },
  ] },
  { id: "ghibli", title: "Studio Ghibli", aliases: ["ghibli", "studio ghibli", "spirited away", "totoro", "howl's moving castle", "howls moving castle", "kiki's delivery service", "princess mononoke"], characters: [
    { name: "Yubaba", roles: ["ceo", "cfo"] },
    { name: "Howl", roles: ["cto", "designer"] },
    { name: "Lady Eboshi", roles: ["ceo", "engineer"] },
    { name: "Kiki", roles: ["devops", "pm", "general"] },
    { name: "Sophie", roles: ["designer", "pm"] },
    { name: "Calcifer", roles: ["devops", "engineer"] },
    { name: "Totoro", roles: ["general"] },
    { name: "Nausicaä", roles: ["ceo", "researcher"] },
  ] },
  { id: "onepiece", title: "One Piece", aliases: ["one piece", "onepiece"], characters: [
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
  { id: "naruto", title: "Naruto", aliases: ["naruto", "boruto"], characters: [
    { name: "Tsunade", roles: ["ceo", "cfo"] },
    { name: "Kakashi Hatake", roles: ["ceo", "pm"] },
    { name: "Shikamaru Nara", roles: ["pm", "researcher", "ceo"] },
    { name: "Sakura Haruno", roles: ["qa", "researcher"] },
    { name: "Sai", roles: ["designer"] },
    { name: "Naruto Uzumaki", roles: ["ceo", "cmo"] },
    { name: "Itachi Uchiha", roles: ["security", "researcher"] },
    { name: "Shino Aburame", roles: ["researcher", "qa"] },
  ] },
  { id: "dragonball", title: "Dragon Ball", aliases: ["dragon ball", "dragonball", "dbz", "dragon ball z"], characters: [
    { name: "Bulma", roles: ["cto", "engineer", "ceo"] },
    { name: "Master Roshi", roles: ["ceo", "general"] },
    { name: "Piccolo", roles: ["security", "pm"] },
    { name: "Goku", roles: ["general", "cmo"] },
    { name: "Dr. Gero", roles: ["engineer", "researcher"] },
    { name: "Kami", roles: ["ceo", "researcher"] },
  ] },
  { id: "fma", title: "Fullmetal Alchemist", aliases: ["fullmetal alchemist", "fullmetal", "fma", "fullmetal alchemist brotherhood"], characters: [
    { name: "Roy Mustang", roles: ["ceo"] },
    { name: "Riza Hawkeye", roles: ["security", "pm"] },
    { name: "Edward Elric", roles: ["engineer", "cto", "researcher"] },
    { name: "Alphonse Elric", roles: ["qa", "pm"] },
    { name: "Winry Rockbell", roles: ["engineer", "devops"] },
    { name: "Izumi Curtis", roles: ["ceo", "researcher"] },
    { name: "Maes Hughes", roles: ["pm", "security", "cmo"] },
  ] },
  { id: "deathnote", title: "Death Note", aliases: ["death note", "deathnote"], characters: [
    { name: "L", roles: ["researcher", "security", "cto"] },
    { name: "Watari", roles: ["pm", "devops", "general"] },
    { name: "Near", roles: ["researcher", "ceo"] },
    { name: "Light Yagami", roles: ["ceo", "cmo"] },
    { name: "Ryuk", roles: ["qa", "general"] },
  ] },
  { id: "aot", title: "Attack on Titan", aliases: ["attack on titan", "aot", "shingeki no kyojin"], characters: [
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
  if (r === "any") return "any";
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
  /** Ids of the worlds the user ticked (see FRANCHISES). Several can be ticked. */
  worlds?: string[];
  /** Titles typed by the user ("Other"), for example from parseTitles("Star Trek, Zorblax"). */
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
 * Suggest names from every ticked world and every typed title that we know. Characters that fit the role
 * come first, and the list takes turns between worlds so one world does not fill it. `shuffle` is injectable
 * so tests are stable.
 */
export function suggestNames(input: SuggestInput, shuffle: (n: number) => number = () => 0): SuggestResult {
  const role = toSuggestionRole(input.role);
  const limit = input.limit ?? 8;
  const unknownTitles: string[] = [];
  const pool: Franchise[] = [];
  const seen = new Set<string>();
  const add = (f: Franchise) => { if (!seen.has(f.id)) { seen.add(f.id); pool.push(f); } };

  for (const id of input.worlds ?? []) {
    const f = FRANCHISES.find((x) => x.id === id);
    if (f) add(f);
  }
  for (const title of input.titles ?? []) {
    const found = matchFranchises(title);
    if (!found.length) unknownTitles.push(title);
    found.forEach(add);
  }

  const scored: Array<Suggestion & { score: number }> = [];
  for (const f of pool) {
    f.characters.forEach((c) => {
      const idx = role === "any" ? 0 : c.roles.indexOf(role);
      if (idx === -1) return;
      scored.push({ name: c.name, from: f.title, fit: idx === 0 ? "best" : "good", score: (idx === 0 ? 0 : 1) + shuffle(scored.length) * 0.5 });
    });
  }
  scored.sort((a, b) => a.score - b.score);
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
