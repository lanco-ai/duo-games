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
  mirror,
  pair,
  num,
  active,
  change,
}: {
  low: number;
  high: number;
  mirror?: boolean;
  pair: boolean;
  num: number;
  active: boolean;
  change: (n: number) => void;
}) {
  const max = mirror ? Math.floor((low + high - 2) / 2) : high - Number(pair);
  const rotate = high > low ? ((num - low) / (high - low)) * 270 - 135 : 0;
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
        d="M8 40L40 6H260L292 40V203L263 233H37L8 203Z"
        stroke="#e8a34d"
        stroke-width="3"
        fill="#273e50"
      />
      {[22, 278].map((x) => (
        <g>
          {[39, 202].map((y) => (
            <g>
              <circle cx={x} cy={y} r="6" fill="#ffdf90" />
              <path
                d={"M" + (x - 3) + " " + (y - 3) + "l6 6"}
                stroke="#966531"
                stroke-width="2"
              />
            </g>
          ))}
          {Array.from({ length: 8 }, (_, i) => (
            <rect
              x={x - 9}
              y={66 + i * 15}
              width="18"
              height="9"
              rx="2"
              fill={i < 8 - (high - low) / 13 ? "#ff8656" : "#51717f"}
            />
          ))}
        </g>
      ))}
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
        {active && mirror && (
          <path
            d="M0 -89L8 -67H-8Z"
            fill="#ff7a68"
            transform={"rotate(" + -rotate + ")"}
          />
        )}
        <circle r="63" fill="#1e3043" stroke="#31475b" stroke-width="6" />
        <g fill="#e3fafa" font-size="15" text-anchor="middle">
          <text y="-23" font-size="12">
            {active ? (mirror ? "双端夹击" : pair ? "双报" : "单报") : "等 TA"}
          </text>
          <text
            font-size={mirror ? 20 : active && !pair ? 43 : 24}
            y="15"
            fill="#ffdb6c"
            font-weight="bold"
          >
            {active
              ? mirror
                ? num + " / " + (low + high - num)
                : pair
                  ? num + " / " + (num + 1)
                  : num
              : low + "–" + high}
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
