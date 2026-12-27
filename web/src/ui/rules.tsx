import { useEffect, useState } from "preact/hooks";
import type { GameMeta } from "../../../shared/catalog";
import rulesUrl from "../../../shared/mini/rules-text.json?url";

type Handbook = Record<string, string[]>;
let cached: Handbook | undefined;
let pending: Promise<Handbook> | undefined;

// A failed dynamic module import can stay rejected for the whole session.
// Fetch the data separately so retrying never requires leaving a room.
async function requestRules(): Promise<Handbook> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(rulesUrl, { signal: controller.signal });
    if (!response.ok) throw new Error("Missing game instructions");
    const data: Handbook = await response.json();
    if (
      !data ||
      !Object.values(data).every(
        (lines) =>
          Array.isArray(lines) &&
          lines.length &&
          lines.every((line) => typeof line === "string"),
      )
    )
      throw new Error("Invalid game instructions");
    return data;
  } finally {
    clearTimeout(timeout);
    pending = undefined;
  }
}

function loadRules() {
  return (pending ??= requestRules().then((data) => (cached = data)));
}

export function warmUpRules() {
  if (!cached)
    void loadRules().catch(() => {
      // A visible sheet will retry, then offer a manual retry on failure.
    });
}

function Steps({ lines }: { lines: string[] }) {
  return (
    <ol class="rules">
      {lines.map((line) => (
        <li>{line}</li>
      ))}
    </ol>
  );
}

function MiniSteps({ id }: { id: string }) {
  const [attempt, retry] = useState(0);
  const [lines, setLines] = useState<string[] | null | undefined>(cached?.[id]);
  useEffect(() => {
    if (cached?.[id]) {
      setLines(cached[id]);
      return;
    }
    let active = true;
    void loadRules().then(
      (data) => {
        if (active) setLines(data[id] || null);
      },
      () => {
        if (active) setLines(null);
      },
    );
    return () => {
      active = false;
    };
  }, [id, attempt]);

  if (lines) return <Steps lines={lines} />;
  return lines === null ? (
    <div class="rules-status" role="alert">
      玩法没能加载，请检查网络。
      <button
        class="secondary"
        onClick={() => {
          setLines(undefined);
          retry((n) => n + 1);
        }}
      >
        重新加载玩法
      </button>
    </div>
  ) : (
    <p class="rules-status" role="status" aria-busy="true">
      正在加载玩法…
    </p>
  );
}

export function RuleList({ game }: { game: GameMeta }) {
  return game.id.startsWith("m-") ? (
    <MiniSteps key={game.id} id={game.id.slice(2)} />
  ) : (
    <Steps lines={game.rules} />
  );
}
