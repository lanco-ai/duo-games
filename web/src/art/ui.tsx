import { critterSVG, kindOf, type Mood, type Pose, INK } from "./critter";
export function Critter({
  avatar,
  color,
  mood = "normal",
  pose = "stand",
  size = 64,
  shadow = true,
  label,
  class: cls = "",
}: {
  avatar?: string;
  color: string;
  mood?: Mood;
  pose?: Pose;
  size?: number;
  shadow?: boolean;
  label?: string;
  class?: string;
}) {
  return (
    <svg
      class={"critter " + cls}
      width={size}
      height={size}
      viewBox="-4 -8 108 108"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : "true"}
      dangerouslySetInnerHTML={{
        __html: critterSVG(kindOf(avatar), color, mood, pose, shadow),
      }}
    />
  );
}
/** Characters and tether share one coordinate system and one animation. */
export function TetheredPair({
  left,
  right,
  size = 96,
  mood = "joy",
  leftOnline = true,
  rightOnline = true,
}: {
  left?: { avatar?: string; color: string } | null;
  right?: { avatar?: string; color: string } | null;
  size?: number;
  mood?: Mood;
  leftOnline?: boolean;
  rightOnline?: boolean;
}) {
  return (
    <svg
      class={
        "tethered-pair" +
        (left && right && leftOnline && rightOnline ? " hop" : "")
      }
      width={(size * 248) / 108}
      height={size}
      viewBox="-4 -8 248 108"
      aria-hidden="true"
    >
      <g class="pair-thread" opacity={left && right ? 1 : 0.45}>
        <path
          d="M50,78 Q120,100 190,78"
          fill="none"
          stroke={INK}
          stroke-width="5"
          stroke-linecap="round"
        />
        <path
          d="M50,78 Q120,100 190,78"
          fill="none"
          stroke="#E8364F"
          stroke-width="3"
          stroke-linecap="round"
        />
      </g>
      {left ? (
        <g
          data-pair-seat="0"
          class={leftOnline ? "" : "offline"}
          dangerouslySetInnerHTML={{
            __html: critterSVG(kindOf(left.avatar), left.color, mood),
          }}
        />
      ) : (
        <g data-pair-seat="0">
          <WaitingCritter />
        </g>
      )}
      {right ? (
        <g
          data-pair-seat="1"
          transform="translate(140 0)"
          class={rightOnline ? "" : "offline"}
          dangerouslySetInnerHTML={{
            __html: critterSVG(kindOf(right.avatar), right.color, mood),
          }}
        />
      ) : (
        <g data-pair-seat="1" transform="translate(140 0)">
          <WaitingCritter />
        </g>
      )}
    </svg>
  );
}
function WaitingCritter() {
  return (
    <>
      <rect
        x="23"
        y="28"
        width="54"
        height="68"
        rx="24"
        fill="#FFF8E6"
        fill-opacity=".6"
        stroke={INK}
        stroke-width="3"
        stroke-dasharray="5 4"
      />
      <text x="50" y="76" text-anchor="middle" fill={INK} font-size="38">
        ?
      </text>
    </>
  );
}
