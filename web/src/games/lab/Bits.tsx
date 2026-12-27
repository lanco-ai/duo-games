import type { Seat } from "../../../../shared/protocol";
import type { GameProps } from "../common";
export type Props = {
  p: GameProps;
  v: any;
  seat: Seat;
  d: any;
  off: boolean;
  go: (data: any) => void;
  act: (cmd: string, p?: any) => Promise<void>;
  id: string;
  now: number;
  me: string;
  ta: string;
};
export const nums = (n: number) => Array.from({ length: n }, (_, i) => i);
export const matrix = (n: number) => ({
  gridTemplateColumns: "repeat(" + n + ", minmax(0,1fr))",
});
export function Time({ t, now }: { t: number; now: number }) {
  return <b>{t ? Math.max(0, (t - now) / 1000).toFixed(1) + " 秒" : "准备"}</b>;
}
export function Stamp({ x = 0, y = 0, r = 10, fill = "#ffe385" }) {
  return (
    <path
      d={
        nums(10)
          .map((i) => {
            const a = (i * Math.PI) / 5,
              t = r * (i % 2 ? 0.52 : 1);
            return (
              (i ? "L" : "M") +
              (x + t * Math.sin(a)) +
              " " +
              (y - t * Math.cos(a))
            );
          })
          .join("") + "Z"
      }
      fill={fill}
      stroke="#b67524"
      stroke-linejoin="round"
      stroke-width="1.5"
    />
  );
}
export function Glow({ h = 300, tone = "#faf1c0" }) {
  return (
    <g fill={tone}>
      {nums(56).map((i) => (
        <circle
          cx={(i * 89) % 351}
          cy={(i * i * 71) % h}
          r={(i % 3) * 0.6 + 0.45}
          opacity={0.4 + (i % 5) * 0.13}
        />
      ))}
    </g>
  );
}
export function Mountains({ sun = "#ffe7a5" }) {
  return (
    <g>
      <circle cx="279" cy="78" r="54" fill={sun} opacity=".28" />
      <circle cx="279" cy="78" r="38" fill={sun} />
      {[
        [12, 68],
        [245, 115],
        [75, 135],
      ].map(([x, y]) => (
        <path
          transform={`translate(${x} ${y})`}
          d="M0 0Q0-10 17-8Q21-26 43-18Q56-32 69-8Q97-11 100 0Z"
          fill="#fff9e6"
          opacity=".8"
        />
      ))}
      <path
        d="M0 230L58 128L136 208L194 164L220 194L265 149L360 224V400H0"
        fill="#a0bbbd"
      />
      <path d="M30 175L58 128L92 163L71 158L60 170L49 157Z" fill="#e9f8f1" />
      <path d="M0 185L65 232L150 199L221 240L360 155V400H0" fill="#579596" />
      <path d="M0 229Q92 268 204 263T360 215V400H0" fill="#2f7471" />
      {nums(30).map((i) => (
        <path
          transform={`translate(${(i * 35) % 367} ${290 - ((i * 25) % 39)}) scale(${0.6 + (i % 4) * 0.28})`}
          d="M0 0l8-22H4L12-44L20-22H16L24 0H14V13H10V0"
          fill="#205762"
        />
      ))}
    </g>
  );
}
export function Track({
  active,
  n,
  labels,
}: {
  active: number;
  n: number;
  labels?: string[];
}) {
  return (
    <div class="lx-path">
      {nums(n).map((i) => (
        <span class={active === i ? "here" : active > i ? "past" : ""}>
          {active > i ? "✓ " : null}
          {labels?.[i] || i + 1}
        </span>
      ))}
    </div>
  );
}
export function Select({
  items,
  on,
  selected,
  off = false,
}: {
  items: string[];
  on: (i: number) => void;
  selected: number;
  off?: boolean;
}) {
  return (
    <div class="lx-row">
      {items.map((v, i) => (
        <button
          class={selected === i ? "pick" : ""}
          disabled={off}
          onClick={() => on(i)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}
