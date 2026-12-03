import { useMemo, useState } from "react";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  parseTitles,
  suggestNames,
  type NameTheme,
} from "../../lib/agent-name-suggestions";

const THEMES: Array<{ id: NameTheme; label: string }> = [
  { id: "marvel", label: "Marvel" },
  { id: "films", label: "Films" },
  { id: "manga", label: "Manga" },
  { id: "other", label: "Other" },
];

/**
 * Lighthouse: "Need a name?" — pick Marvel, Films, Manga or Other (type titles, separated by commas) and get
 * names that fit the agent's role. Clicking a name fills the name field.
 */
export function AgentNameSuggester({
  role,
  onPick,
}: {
  role: string;
  onPick: (name: string) => void;
}) {
  const [theme, setTheme] = useState<NameTheme | null>(null);
  const [titlesText, setTitlesText] = useState("");
  const [round, setRound] = useState(0);

  const result = useMemo(() => {
    if (!theme) return null;
    const titles = parseTitles(titlesText);
    if (theme === "other" && titles.length === 0) return null;
    // A different shuffle on each round, same for the same round, so the list does not jump while typing.
    const shuffle = (n: number) => ((n * 7919 + round * 104729) % 1000) / 1000;
    return suggestNames({ theme, titles, role, shuffle });
  }, [theme, titlesText, role, round]);

  return (
    <div className="flex flex-col gap-3" data-testid="agent-name-suggester">
      <p className="text-sm text-muted-foreground">Need a name? Pick a world and we will suggest some.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Name theme">
        {THEMES.map((t) => (
          <Button
            key={t.id}
            type="button"
            size="sm"
            variant={theme === t.id ? "default" : "outline"}
            aria-pressed={theme === t.id}
            onClick={() => setTheme(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {theme && (
        <div className="flex flex-col gap-1.5">
          <Input
            aria-label="Titles to focus on"
            className="h-9 rounded-lg border-transparent bg-muted shadow-none dark:bg-muted"
            placeholder={
              theme === "other"
                ? "Titles, separated by commas, e.g. Star Trek, The Matrix"
                : "Optional: focus on some titles, e.g. Harry Potter, Star Wars"
            }
            value={titlesText}
            onChange={(e) => setTitlesText(e.target.value)}
          />
        </div>
      )}

      {theme && result && result.suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {result.suggestions.map((s) => (
            <Button
              key={`${s.from}-${s.name}`}
              type="button"
              size="sm"
              variant="secondary"
              title={`From ${s.from}`}
              onClick={() => onPick(s.name)}
            >
              {s.name}
              <span className="ml-1.5 text-xs text-muted-foreground">{s.from}</span>
            </Button>
          ))}
          <Button type="button" size="sm" variant="ghost" aria-label="Show other names" onClick={() => setRound((n) => n + 1)}>
            <Shuffle className="size-3.5" />
          </Button>
        </div>
      )}

      {theme === "other" && !result && (
        <p className="text-xs text-muted-foreground">Type one or more titles, separated by commas.</p>
      )}
      {result && result.unknownTitles.length > 0 && (
        <p className="text-xs text-muted-foreground">
          We do not have names for: {result.unknownTitles.join(", ")}. Type a name yourself, or try another title.
        </p>
      )}
      {result && result.suggestions.length === 0 && result.unknownTitles.length === 0 && (
        <p className="text-xs text-muted-foreground">No names for this combination. Type a name yourself.</p>
      )}
    </div>
  );
}
