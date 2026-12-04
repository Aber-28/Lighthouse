import { useMemo, useState } from "react";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FRANCHISES, parseTitles, suggestNames } from "../../lib/agent-name-suggestions";

/**
 * Lighthouse: "Need a name?" — tick one or more worlds (Marvel, Disney, Greek gods, ...) and/or "Other" (type
 * titles separated by commas) and get names that fit the agent's role. Clicking a name fills the name field.
 */
export function AgentNameSuggester({
  role,
  onPick,
}: {
  role: string;
  onPick: (name: string) => void;
}) {
  const [worlds, setWorlds] = useState<string[]>([]);
  const [otherOn, setOtherOn] = useState(false);
  const [titlesText, setTitlesText] = useState("");
  const [round, setRound] = useState(0);

  const toggleWorld = (id: string) =>
    setWorlds((current) => (current.includes(id) ? current.filter((w) => w !== id) : [...current, id]));

  const result = useMemo(() => {
    const titles = otherOn ? parseTitles(titlesText) : [];
    if (worlds.length === 0 && titles.length === 0) return null;
    // A different shuffle on each round, the same for the same round, so the list does not jump while typing.
    const shuffle = (n: number) => ((n * 7919 + round * 104729) % 1000) / 1000;
    return suggestNames({ worlds, titles, role, shuffle });
  }, [worlds, otherOn, titlesText, role, round]);

  return (
    <div className="flex flex-col gap-3" data-testid="agent-name-suggester">
      <p className="text-sm text-muted-foreground">Need a name? Pick one or more worlds and we will suggest some.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Name worlds">
        {FRANCHISES.map((f) => (
          <Button
            key={f.id}
            type="button"
            size="sm"
            variant={worlds.includes(f.id) ? "default" : "outline"}
            aria-pressed={worlds.includes(f.id)}
            onClick={() => toggleWorld(f.id)}
          >
            {f.title}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant={otherOn ? "default" : "outline"}
          aria-pressed={otherOn}
          onClick={() => setOtherOn((on) => !on)}
        >
          Other
        </Button>
      </div>

      {otherOn && (
        <Input
          aria-label="Titles to focus on"
          className="h-9 rounded-lg border-transparent bg-muted shadow-none dark:bg-muted"
          placeholder="Titles, separated by commas, e.g. Sherlock Holmes, Star Trek"
          value={titlesText}
          onChange={(e) => setTitlesText(e.target.value)}
        />
      )}

      {result && result.suggestions.length > 0 && (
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

      {otherOn && worlds.length === 0 && !result && (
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
