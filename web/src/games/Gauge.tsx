import type { JSX } from "preact";
export function setting(x: number, y: number, low: number, high: number) {
  const a = (Math.atan2(x, -y) * 180) / Math.PI;
  return Math.round(
    low + Math.min(1, Math.max(0, (a + 135) / 270)) * (high - low),
  );
}
export function Gauge({
  low,
  high,
  pair,
  num,
  active,
  change,
}: {
  low: number;
  high: number;
  pair: boolean;
  num: number;
  active: boolean;
  change: (n: number) => void;
}) {
  const max = high - Number(pair);
  const rotate = max > low ? ((num - low) / (max - low)) * 270 - 135 : 0;
  const dial = (e: JSX.TargetedPointerEvent<SVGSVGElement>) => {
    if (
      !active ||
      !e.isPrimary ||
      !e.currentTarget.hasPointerCapture(e.pointerId)
    )
      return;
    const { left, top, width, height } =
        e.currentTarget.getBoundingClientRect(),
      x = ((e.clientX - left) * 300) / width - 150,
      y = ((e.clientY - top) * 238) / height - 129;
    if (Math.hypot(x, y) < 40 || y > Math.abs(x) * 1.4) return;
    change(setting(x, y, low, max));
  };
  return (
    <svg
      class="hazard-dial"
      viewBox="0 0 300 238"
      onPointerDown={(e) => {
        if (active && e.button === 0 && e.isPrimary) {
          e.currentTarget.setPointerCapture(e.pointerId);
          dial(e);
        }
      }}
      onPointerMove={dial}
      aria-hidden="true"
    >
      <path
        d="M54 201C-35 112 58 158 53 60S178 78 192 17S329 90 263 145S331 195 265 225"
        stroke="#ec4b49"
        stroke-width="8"
        fill="none"
      />
      <path
        d="M13 183C115 166 -26 14 93 23S286 5 275 90S259 202 219 227"
        stroke="#3dded9"
        stroke-width="7"
        fill="none"
      />
      <g transform="translate(150 129)">
        <circle r="104" fill="#17212f" stroke="#060e1d" stroke-width="8" />
        <circle r="98" fill="#0a1725" stroke="#476273" stroke-width="5" />
        {Array.from({ length: 51 }, (_, i) => (
          <path
            transform={"rotate(" + (i * 5.4 - 135) + ")"}
            d={i % 5 ? "M0 -90v8" : "M0 -92v16"}
            stroke={active && i * 5.4 - 135 <= rotate ? "#ffbc4f" : "#57e6dd"}
            stroke-width={i % 5 ? 3 : 5}
          />
        ))}
        {active && (
          <path
            d="M0 -89L8 -67H-8Z"
            fill="#fff"
            transform={"rotate(" + rotate + ")"}
          />
        )}
        <circle r="63" fill="#1e3043" stroke="#31475b" stroke-width="6" />
        <g fill="#e3fafa" font-size="15" text-anchor="middle">
          <text y="-23" font-size="12">
            {active ? (pair ? "双报" : "单报") : "等 TA"}
          </text>
          <text
            font-size={active && !pair ? 43 : 24}
            y="15"
            fill="#ffdb6c"
            font-weight="bold"
          >
            {active ? (pair ? num + " / " + (num + 1) : num) : low + "–" + high}
          </text>
          <text x="-45" y="82">
            {low}
          </text>
          <text x="45" y="82">
            {high}
          </text>
          <text y="39" font-size="12">
            剩 {high - low + 1} 个
          </text>
        </g>
      </g>
    </svg>
  );
}
