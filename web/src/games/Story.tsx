import type { ComponentChildren } from "preact";
import { useRef, useState } from "preact/hooks";
import { type GameProps, useGame } from "./common";
import { Icon } from "../ui/icons";
import "./story.css";

// Acknowledge one choice before accepting another on a slow connection.
export function useStoryAction(
  p: GameProps,
  revision: { round: number; step?: number },
) {
  const send = useGame(p);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const act = async (command: string, choice: Record<string, unknown> = {}) => {
    if (pending.current || p.disabled) return;
    pending.current = true;
    setBusy(true);
    try {
      await send(command, { ...revision, ...choice });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return { act, disabled: p.disabled || busy };
}

export function StoryStrip({
  label,
  rounds,
  index,
  results,
  children,
}: {
  label: string;
  rounds: number;
  index: number;
  results: boolean[];
  children: ComponentChildren;
}) {
  return (
    <header class="story-strip">
      <b>{label}</b>
      <div class="story-track" aria-hidden="true">
        {Array.from({ length: rounds }, (_, i) => (
          <span
            class={
              i < results.length
                ? results[i]
                  ? "hit"
                  : "miss"
                : i === index - 1
                  ? "now"
                  : ""
            }
            key={i}
          >
            {i < results.length && (
              <Icon name={results[i] ? "star" : "close"} size={12} />
            )}
          </span>
        ))}
      </div>
      <span>{children}</span>
    </header>
  );
}

export function NextPage({
  last,
  ready,
  partnerReady,
  disabled,
  label,
  next,
}: {
  last: boolean;
  ready: boolean;
  partnerReady: boolean;
  disabled: boolean;
  label: string;
  next: () => void;
}) {
  return (
    <div class="story-next">
      {partnerReady && !ready && <small>TA 已经准备好啦</small>}
      <button class="story-primary" disabled={disabled || ready} onClick={next}>
        {ready ? "等 TA 看完" : last ? "查看结算" : label}
        {!ready && <Icon name="arrow" size={19} />}
      </button>
    </div>
  );
}
