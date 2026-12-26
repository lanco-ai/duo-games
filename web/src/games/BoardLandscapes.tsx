export function LagoonArt() {
  return (
    <svg class="bl-reef" viewBox="0 0 320 320" aria-hidden="true">
      <defs>
        <linearGradient id="bl-sea" x2=".32" y2="1">
          <stop stop-color="#38b8c6" />
          <stop offset=".45" stop-color="#117496" />
          <stop offset="1" stop-color="#0b2855" />
        </linearGradient>
        <linearGradient id="bl-coral" x2=".8" y2="1">
          <stop stop-color="#ffb989" />
          <stop offset="1" stop-color="#d7557c" />
        </linearGradient>
      </defs>
      <rect width="320" height="320" fill="url(#bl-sea)" />
      <path
        d="M46 0L6 214L125 0H165L41 252L187 0H276L87 320L302 0Z"
        fill="#ceffff"
        opacity=".12"
      />
      <g fill="none" stroke="#a0f3ee" stroke-width="2" opacity=".28">
        {Array.from({ length: 8 }, (_, i) => (
          <path
            d="M-15 0q38 17 87 0t95 0t93 0t95 0"
            transform={
              "translate(" + ((-i * 12) % 25) + " " + (13 + i * 28) + ")"
            }
          />
        ))}
      </g>
      <path d="M0 246Q60 269 91 295Q217 319 320 212V320H0Z" fill="#134366" />
      <path d="M0 277Q55 302 117 303T320 267V320H0Z" fill="#176280" />
      <g
        stroke="url(#bl-coral)"
        stroke-width="7"
        stroke-linecap="round"
        fill="none"
      >
        <path d="M36 308C58 265 23 265 40 220M38 247Q64 248 63 218M41 264Q9 266 12 236M43 283Q73 279 73 250M30 246L16 226" />
        <path d="M257 311Q239 269 271 253T291 210M258 266Q232 268 228 233M245 258L245 227M274 249L273 217M256 286Q298 280 302 250" />
      </g>
      <g fill="#42c4bf">
        <path d="M20 320Q-5 290 9 264Q35 285 20 320M75 320Q43 288 65 276Q87 297 75 320M75 320Q74 267 110 260Q110 290 75 320M317 313Q280 268 309 243Q317 260 317 313M252 320Q208 312 213 280Q236 282 252 320" />
      </g>
      <path
        fill="#71b4a3"
        d="M0 298Q35 281 96 312T240 306Q286 277 320 300V320H0Z"
      />
      <g fill="none" stroke="#b5edfb" opacity=".5">
        {Array.from({ length: 15 }, (_, i) => (
          <circle
            cx={7 + ((i * 67) % 305)}
            cy={17 + i * 18}
            r={(i % 4) + 1.5}
          />
        ))}
      </g>
    </svg>
  );
}

export function Pearl() {
  return (
    <svg class="bl-pearl" viewBox="0 0 44 44" aria-hidden="true">
      <path
        d="M14 38Q-4 23 6 13Q6 7 15 8Q23 0 29 8Q38 6 39 16Q47 26 29 37Z"
        fill="#ffa381"
        stroke="#a64c4e"
        stroke-width="2"
      />
      <path
        d="M20 33L9 14M22 33L16 9M25 33L29 10M27 33L37 15"
        stroke="#ffe3ac"
        stroke-width="2"
      />
      <path
        d="M5 25Q21 17 39 25Q34 39 23 39Q12 39 5 25"
        fill="#ffdec5"
        stroke="#803960"
      />
      <circle cx="22" cy="24" r="10" fill="#ffbb38" stroke="#874929" />
      <circle cx="20" cy="21" r="6" fill="#ffe778" />
      <circle cx="18" cy="19" r="3.5" fill="#fffbea" />
    </svg>
  );
}

export function Lantern({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 40 60" aria-hidden="true">
      <path d="M20 0V60" stroke="#fbcc79" stroke-width="2" />
      <path d="M16 60L19 48L21 48L24 60Z" fill="#de5643" />
      <rect x="11" y="5" width="18" height="45" rx="3" fill="#ffdc82" />
      <rect
        x="2"
        y="9"
        width="36"
        height="37"
        rx="14"
        fill={on ? "#ffb937" : "#c23841"}
        stroke="#57203b"
      />
      <ellipse
        cx="20"
        cy="27"
        rx="12"
        ry="18"
        stroke="#ff9e65"
        fill={on ? "#ffec82" : "#eb5648"}
      />
      <path
        d="M20 10V45M2 26H38M3 19H37M3 35H37"
        stroke="#ffbd6b"
        stroke-width="1.2"
      />
      <path
        d="M20 14L32 27L20 40L8 27Z"
        fill={on ? "#ea7b1b" : "#8d2032"}
        stroke="#ffcf80"
      />
      <path
        d="M20 18L22 25L28 27L22 29L20 36L18 29L12 27L18 25Z"
        fill="#ffe8a3"
      />
    </svg>
  );
}

export function CityWalls() {
  return (
    <g class="bl-city">
      <path fill="#235956" d="M0 0H7V7H0Z" />
      {Array.from({ length: 6 }, (_, i) => (
        <g transform={"translate(" + (i + 0.75) + " 0)"}>
          <path
            d="M0 1Q.1 .97 .16 1T.34 1M.31 6Q.41 5.95 .48 6T.66 6"
            stroke="#6cbca6"
            stroke-width=".028"
            fill="none"
          />
          <path
            d="M.17 1.12L.22 1L.27 1.12ZM.9 5.94L.95 5.82L1 5.94Z"
            fill="#6ea057"
          />
        </g>
      ))}
      {[0.5, 1.5, 2.5].map((x, i) => (
        <g>
          <rect
            x={x}
            y={x + 0.12}
            width={7 - 2 * x}
            height={7 - 2 * x}
            rx=".13"
            stroke="#122e38"
            stroke-width=".36"
            fill="none"
          />
          <rect
            x={x}
            y={x}
            width={7 - 2 * x}
            height={7 - 2 * x}
            rx=".13"
            stroke={i === 2 ? "#f9d290" : "#b9cbab"}
            stroke-width=".34"
            fill={i === 0 ? "none" : i === 1 ? "#436d5c" : "#45644c"}
          />
          <rect
            x={x}
            y={x}
            width={7 - 2 * x}
            height={7 - 2 * x}
            rx=".13"
            stroke="#5e705b"
            stroke-width=".31"
            stroke-dasharray=".03 .23"
            fill="none"
          />
        </g>
      ))}
      <path
        d="M3.5 .5V2.5M.5 3.5H2.5M4.5 3.5H6.5M3.5 4.5V6.5"
        fill="none"
        stroke="#ba7951"
        stroke-width=".31"
      />
      <path
        d="M3.5 .5V2.5M.5 3.5H2.5M4.5 3.5H6.5M3.5 4.5V6.5"
        fill="none"
        stroke="#ffd590"
        stroke-width=".28"
        stroke-dasharray=".09 .025"
      />
      <path d="M3.08 3.28H3.93V3.94H3.08Z" fill="#d6b789" />
      <path d="M3 3.28L3.5 2.98L4 3.28Z" fill="#b9413e" />
      <path d="M3.36 3.94V3.67Q3.5 3.45 3.64 3.67V3.94Z" fill="#4e3b33" />
      <path
        d="M3.5 3.02V2.8L3.79 2.86L3.5 2.92"
        stroke="#ffe594"
        stroke-width=".02"
        fill="#eec451"
      />
    </g>
  );
}

export function Lotus() {
  return (
    <svg class="bl-lotus" viewBox="-20 -20 40 40" aria-hidden="true">
      <path d="M18 -5A19 19 0 1 0 18 6L0 0Z" fill="#369165" stroke="#b6d97e" />
      {Array.from({ length: 7 }, (_, i) => (
        <path
          transform={"rotate(" + (i * 360) / 7 + ")"}
          d="M0 -15Q11 -6 0 3Q-11 -6 0 -15"
          stroke="#b35865"
          fill="#ffc7bf"
        />
      ))}
      <circle r="5" fill="#ffc230" stroke="#fff2a2" />
    </svg>
  );
}
