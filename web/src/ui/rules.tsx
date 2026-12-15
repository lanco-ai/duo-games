import { useEffect, useState } from "preact/hooks";
import type { GameMeta } from "../../../shared/catalog";

let loaded: Record<string, string[]> | null = null;
const miniKey = (g: GameMeta) => (g.id.startsWith("m-") ? g.id.slice(2) : "");

/** The how-to-play list. Mini games load their lines on first use. */
export function RuleList({ game }: { game: GameMeta }) {
  const key = miniKey(game);
  const [rules, setRules] = useState<string[]>(
    key ? loaded?.[key] || [] : game.rules,
  );
  useEffect(() => {
    if (!key) return setRules(game.rules);
    if (loaded) return setRules(loaded[key] || []);
    let live = true;
    void import("../../../shared/mini/rules-text").then((m) => {
      loaded = m.miniRules;
      if (live) setRules(m.miniRules[key] || []);
    });
    return () => {
      live = false;
    };
  }, [game.id]);
  return (
    <ol class="rules">
      {rules.map((r) => (
        <li>{r}</li>
      ))}
    </ol>
  );
}
