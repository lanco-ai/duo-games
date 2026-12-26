import { Vista } from "./TableVistas";
const steps = (n: number) => Array.from({ length: n }, (_, i) => i);
export function LanternBack({ gold }: { gold: boolean }) {
  return (
    <svg class="cj-lamp" viewBox="0 0 50 70" aria-hidden="true">
      <path d="M24 0V15M24 49V66" stroke="#ffca6a" stroke-width="2" />
      <rect
        x="14"
        y="8"
        width="21"
        height="47"
        fill="#b57545"
        stroke="#442234"
        stroke-width="2"
        rx="4"
      />
      <path
        d="M6 23Q22 8 43 23V43Q22 57 6 43Z"
        fill={gold ? "#ffa430" : "#ea4b57"}
        stroke="#603649"
        stroke-width="2"
      />
      <path d="M12 25H37V41H12Z" fill={gold ? "#ffdb66" : "#ffac80"} />
      <path d="M24 23L32 33L24 43L16 33Z" fill="#fff9d4" />
    </svg>
  );
}
export function Theatre({ bonus, left }: { bonus: boolean; left: number }) {
  return (
    <svg class="cj-stage" viewBox="0 0 360 92" aria-hidden="true">
      <path d="M0 0H360V92H0Z" fill={left <= 3 ? "#632133" : "#1c1b43"} />
      {steps(48).map((i) => (
        <circle
          cx={(i * 37) % 360}
          cy={(i * 49) % 89}
          r={i % 4 ? 1 : 2}
          fill="#fbe7af"
        />
      ))}
      {[false, true].map((mirror) => (
        <g transform={mirror ? "translate(360) scale(-1 1)" : ""}>
          <path d="M0 0H164L292 92H77Z" fill="#f1a35b" opacity=".11" />
          <path
            d="M0 0H153Q105 29 70 21Q64 48 26 55L48 91H0Z"
            fill="#ad293c"
            stroke="#ffcc79"
            stroke-width="2"
          />
          <path
            d="M8 0Q18 45 4 55M42 0Q34 32 8 50M76 0Q64 13 8 54M16 60L32 93"
            fill="none"
            stroke="#681d34"
            stroke-width="8"
          />
          <path d="M0 53L25 47L27 55L0 60" fill="#f8bb57" />
          <path d="M106 18V40" stroke="#ffd479" stroke-width="1.5" />
          <path
            d="M106 32L110 40L119 41L112 48L115 57L106 53L97 57L100 48L93 41L102 40Z"
            fill="#ffdf83"
          />
        </g>
      ))}
      <g transform="translate(180 42)">
        <ellipse rx="56" ry="9" cy="37" fill="#e1a064" />
        <ellipse rx="47" ry="6" cy="35" fill="#fff1b7" />
        <path
          d="M-27 29Q-32 -28 0 -28Q34 -28 28 29L16 21L8 30L-2 23L-12 31L-19 22Z"
          fill="#fff4de"
          stroke="#836093"
          stroke-width="3"
        />
        <path
          d="M-12 -12V-6M12 -12V-6M-7 0Q0 10 7 0"
          stroke="#522544"
          stroke-linecap="round"
          stroke-width="4"
          fill="none"
        />
        <path d="M-11 17L0 21L11 17V28L0 23L-11 28Z" fill="#df4556" />
        <path
          d={
            bonus
              ? "M-16 -24L-19 -40L-4 -33L3 -44L10 -34L20 -40L17 -26Z"
              : "M-17 -23V-38H12V-23H22V-20H-23V-23Z"
          }
          fill={bonus ? "#ffc653" : "#804e93"}
        />
      </g>
    </svg>
  );
}
export function Casting({
  slot,
  water,
  stage,
}: {
  slot: number;
  water: number;
  stage: number;
}) {
  const cx = 180 + (slot + 1 - water / 2) * 84;
  const left = cx < 180,
    tip = left ? cx + 16 : cx - 16,
    grip = left ? 164 : 196;
  return (
    <Vista sky={["#7bd4e4", "#f5af7e", "#a58fbb"][stage]}>
      <path d="M0 38Q35 4 88 35T162 39T300 32L360 19V65H0Z" fill="#438784" />
      <path
        d="M0 47Q16 43 33 47T72 47T111 47T150 47T189 47T228 47T267 47T306 47T345 47L360 44V72H0Z"
        fill="#248aaf"
        stroke="#e6ffed"
        stroke-width="2"
      />
      <g
        transform={left ? "translate(187 44) scale(-1 1)" : "translate(173 44)"}
      >
        <path
          d="M-50 -9H53L36 11H-37Z"
          fill="#cd493e"
          stroke="#732f33"
          stroke-width="2"
        />
        <path d="M-29 -9V-28H6V-9Z" fill="#fdd989" />
        <path d="M-24 -13V-24H1V-13Z" fill="#31748e" />
        <path d="M-35 -28H11M-16 -29V-40" stroke="#914331" stroke-width="4" />
        <path d="M-15 -40L5 -36L-15 -32Z" fill="#ed585d" />
        <circle cx="22" cy="-18" r="8" fill="#fce4bd" />
        <path d="M9 -21H33L20 -32Z" fill="#eba845" />
      </g>
      {!!water && (
        <>
          <path
            d={"M" + grip + " 34 Q" + (grip + tip) / 2 + " -1 " + tip + " 12"}
            fill="none"
            stroke="#462b2a"
            stroke-linecap="round"
            stroke-width="3.7"
          />
          <path
            d={"M" + grip + " 34 Q" + (grip + tip) / 2 + " -1 " + tip + " 12"}
            fill="none"
            stroke="#ffad47"
            stroke-width="1.7"
            stroke-dasharray="6 4"
          />
          <circle
            cx={grip}
            cy="34"
            r="4.5"
            fill="#ffcc62"
            stroke="#352940"
            stroke-width="2"
          />
          <path
            d={"M" + tip + " 12L" + cx + " 59V72"}
            fill="none"
            stroke="#fffadd"
            stroke-width="2"
          />
          <ellipse
            cx={cx}
            cy="66"
            rx="14"
            ry="3"
            fill="none"
            stroke="white"
            stroke-width="1.5"
          />
          <ellipse
            cx={cx}
            cy="61"
            rx="4"
            ry="7"
            fill="#f76644"
            stroke="white"
            stroke-width="1.6"
          />
        </>
      )}
    </Vista>
  );
}
export function Express({ length }: { length: number }) {
  return (
    <Vista sky={length < 10 ? "#81c5d7" : length < 20 ? "#d4b58d" : "#7d79bb"}>
      <path
        d="M0 48L34 17L65 38L125 6L166 38L203 18L280 47L331 14L360 31V72H0"
        fill="#588579"
      />
      <path d="M102 18L125 6L143 20L122 16L118 21Z" fill="white" />
      {steps(19).map((i) => (
        <path
          transform={"translate(" + i * 20 + " " + (36 + (i % 3) * 5) + ")"}
          fill="#365c49"
          d="M-16 19L0 -23L16 19Z"
        />
      ))}
      <path d="M0 52H360V73H0Z" fill="#c98857" />
      {steps(10).map((i) => (
        <path d={"M" + (i * 37 - 2) + " 72q15 -29 30 0Z"} fill="#674237" />
      ))}
      <path d="M0 51H360" stroke="#432e28" stroke-width="4" />
      <g
        style={{
          transform: "translateX(" + (72 + length * 6.9) + "px)",
          transition: "transform .36s",
        }}
      >
        {[0, 1, 2].map((i) => (
          <g transform={"translate(" + -i * 43 + " 23)"}>
            <path d="M-42 21V2H-3V21Z" fill={i ? "#f5c05b" : "#d24a33"} />
            <path d="M-38 5H-26V13H-38ZM-19 5H-7V13H-19" fill="#304657" />
            <path d="M-45 1H0M-42 21H-3" stroke="#5d352a" stroke-width="3" />
            <circle cx="-35" cy="22" r="5" fill="#302634" />
            <circle cx="-10" cy="22" r="5" fill="#302634" />
          </g>
        ))}
        <path d="M-12 29H24V43H-12Z" fill="#af4532" />
        <path d="M9 30L5 19H20L17 30Z" fill="#493436" />
        <circle cx="15" cy="43" r="7" fill="#372b29" />
        <circle cx="15" cy="43" r="3.5" fill="#fce1a3" />
        {[5, -7, -19].map((x, i) => (
          <circle
            cx={x}
            cy={14 - i * 5}
            r={4 + i * 2}
            fill="#fffbe4"
            opacity=".89"
          />
        ))}
      </g>
    </Vista>
  );
}
export function Tempest({ debt, cost }: { debt: number; cost: number }) {
  return (
    <svg
      class="cj-storm"
      viewBox="0 0 360 176"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <rect
        width="360"
        height="176"
        fill={debt ? "#891b44" : cost === 3 ? "#29294d" : "#385c88"}
      />
      {steps(14).map((i) => (
        <circle
          cx={i * 29}
          cy={4 + (i % 3) * 6}
          r={23 + (i % 4) * 4}
          fill={i % 2 ? "#1d2c51" : "#252348"}
        />
      ))}
      {steps(70).map((i) => (
        <path
          d={"M" + ((i * 47) % 360) + " " + ((i * 83) % 176) + "l-3 8"}
          stroke="#c2d5ee"
          stroke-width="1.6"
          opacity=".6"
        />
      ))}
      {[122, 138, 158].map((y, i) => (
        <path
          d={
            "M0 " +
            y +
            "q21 -19 43 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0v62H0Z"
          }
          fill={["#4483aa", "#164e72", "#143651"][i]}
          stroke="#8dcfe1"
          stroke-width="2"
        />
      ))}
      <path d="M278 136L289 59H310L321 136Z" fill="#ffc777" />
      <path
        d="M282 126L319 110L315 93L285 109ZM287 86L312 72L309 58L290 67"
        fill="#e3553d"
      />
      <path d="M281 60H317V38L299 24L281 38Z" fill="#332b49" />
      <path d="M288 55V40H310V55Z" fill="#ffed97" />
      <path d="M296 42L92 1L30 76L300 51Z" fill="#ffea8a" opacity=".28" />
    </svg>
  );
}
export function Chart({ attack, sonar }: { attack: boolean; sonar: boolean }) {
  return (
    <svg class="cj-chart" viewBox="0 0 360 360" aria-hidden="true">
      <rect
        width="360"
        height="360"
        fill={attack ? (sonar ? "#12596c" : "#1a6681") : "#529f9d"}
      />
      {[false, true].map((turn) => (
        <g transform={turn ? "translate(360 360) rotate(180)" : ""}>
          <path
            d="M0 0H99L141 41L90 72L47 81L58 129L0 163Z"
            fill="#edce89"
            stroke="#b0e2ba"
            stroke-width="8"
          />
          <path d="M0 0H89L97 23L78 54L31 66L35 88L0 116Z" fill="#528757" />
          <path d="M160 267L198 249L229 276L180 291Z" fill="#e6cb86" />
        </g>
      ))}
      <path
        d="M16 36Q183 58 94 140T217 217T344 320"
        fill="none"
        stroke="#ffd89d"
        stroke-width="3"
        stroke-dasharray="6 5"
        opacity=".67"
      />
      <g transform="translate(180 180)" opacity=".57">
        {[49, 70, 81].map((r) => (
          <circle r={r} stroke="#e7facc" fill="none" stroke-width="2" />
        ))}
        {steps(8).map((i) => (
          <g
            transform={
              "rotate(" + i * 45 + ") scale(" + (i % 2 ? 0.63 : 1) + ")"
            }
          >
            <path d="M0 -105L14 -11L0 0L-14 -11Z" fill="#f6e6b4" />
            <path d="M0 -105L14 -11L0 0Z" fill="#773c27" />
          </g>
        ))}
      </g>
      {sonar && (
        <path d="M180 180L180 0Q238 4 317 66Z" fill="#75ffc9" opacity=".3" />
      )}
    </svg>
  );
}
export function Swell() {
  return (
    <svg
      class="cj-school"
      viewBox="0 0 360 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M15 0L-10 100H47L85 0M154 0L120 100H143L214 0"
        fill="#b6fff7"
        opacity=".13"
      />
      {steps(26).map((i) => (
        <circle
          cx={(i * 53) % 357}
          cy={(i * 39) % 94}
          r={1 + (i % 4)}
          fill="none"
          stroke="#a3ffff"
          opacity=".54"
        />
      ))}
      {steps(3).map((k) => (
        <g
          transform={
            "translate(" + (14 + k * 123) + " " + (k % 2 ? 22 : 66) + ")"
          }
        >
          {steps(7).map((n) => (
            <path
              transform={
                "translate(" +
                n * 13 +
                " " +
                16 * Math.cos(n + k) +
                ") scale(" +
                (n % 2 ? 0.55 : 0.8) +
                ")"
              }
              d="M-12 0Q-3 -9 7 -2L14 -7V7L7 2Q-3 9 -12 0"
              fill="#065170"
              opacity=".61"
            />
          ))}
        </g>
      ))}
      {steps(14).map((i) => (
        <path
          transform={
            "translate(" +
            i * 28 +
            " 110) scale(" +
            ((i % 3) * 0.21 + 0.54) +
            ")"
          }
          d="M0 0Q-13 -16 -5 -40L5 -25L17 -53Q21 -31 9 -16L24 -28L19 0Z"
          fill="#197568"
          stroke="#74ba8f"
          stroke-width="1.3"
        />
      ))}
    </svg>
  );
}
export function StormTicket({ face }: { face: string }) {
  const suit = face[0],
    rank = face.slice(1);
  const shade = (
    {
      "♠": "#304a7b",
      "♥": "#b92e51",
      "♣": "#17736d",
      "♦": "#ad4433",
    } as Record<string, string>
  )[suit];
  return (
    <span class="cj-ticket" style={{ "--suit": shade }}>
      <svg viewBox="0 0 56 88" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M4 0H52Q56 0 56 4V84Q56 88 52 88H4Q0 88 0 84V4Q0 0 4 0Z"
          fill={shade}
        />
        <path d="M0 31L4 25L27 18L52 25L56 31V60L28 70L0 60Z" fill="#fff8db" />
        <path
          d="M5 35L28 25L51 35V57L28 65L5 57Z"
          fill="none"
          stroke={shade}
          stroke-width="1.5"
          opacity=".39"
        />
        <path
          d="M7 12H14M42 12H49M7 76H14M42 76H49"
          stroke="#ffdd96"
          stroke-width="2"
        />
        {rank === "2" ? (
          <path d="M32 67L17 77H28L23 86L40 74H29Z" fill="#ffde68" />
        ) : rank === "8" ? (
          <path
            d="M28 69L37 73Q37 81 28 85Q19 81 19 73Z"
            fill="#7af5e8"
            stroke="#fff7df"
            stroke-width="1.5"
          />
        ) : (
          <path d="M24 76L28 72L32 76L28 80Z" fill="#ffdc98" />
        )}
      </svg>
      <b>{suit}</b>
      <strong>{rank}</strong>
    </span>
  );
}
