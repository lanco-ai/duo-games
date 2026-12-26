const repeat = (n: number) => Array.from({ length: n }, (_, i) => i);

export function StopIcon({ kind }: { kind: string }) {
  return (
    <g
      fill="#fffbee"
      stroke="#713d43"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      {kind === "truth" ? (
        <>
          <path d="M-9 -8H8Q13 -8 12 -2V3Q13 7 6 7L0 7L-7 11V7Q-12 6 -12 2V-3Q-12 -8 -9 -8Z" />
          <path d="M-6 -2H6M-6 2H2" />
        </>
      ) : kind === "challenge" ? (
        <>
          <circle r="11" fill="#fff3ca" />
          <circle r="7" fill="#ef7452" />
          <circle r="3" />
          <path d="M0 0L10 -10M6 -7L6 -12M7 -6H12" />
        </>
      ) : kind === "memory" ? (
        <>
          <rect x="-10" y="-3" width="20" height="13" rx="2" fill="#ffde86" />
          <path d="M-12 -6H12V-1H-12Z" />
          <path
            fill="#fa577a"
            d="M-2 10V-6Q-13 -9 -7 -12Q-3 -13 0 -6Q4 -14 8 -12Q12 -9 2 -6V10Z"
          />
        </>
      ) : kind === "fork" ? (
        <>
          <path d="M0 12V-12" stroke-width="4" />
          <path d="M-10 -10H7L12 -6L7 -2H-10ZM10 1H-6L-12 5L-6 9H10Z" />
        </>
      ) : kind === "redline" ? (
        <>
          <circle cx="-6" r="6.5" />
          <circle cx="6" r="6.5" />
          <path d="M-7 0Q0 -6 7 0" stroke-width="3" stroke="#d52f4c" />
        </>
      ) : kind === "start" ? (
        <>
          <path d="M-9 10V-1L0 -10L9 -1V10H-9Z" />
          <path fill="#ea7863" d="M-12 -1L0 -12L12 -1L10 2L0 -7L-10 2Z" />
          <path d="M-3 10V3H3V10Z" />
        </>
      ) : (
        <>
          <circle r="10" cy="3" stroke-width="4" fill="none" />
          <path fill="#e3ffff" d="M-8 -10L-3 -15H3L8 -10L0 -3Z" />
        </>
      )}
    </g>
  );
}
export function Panorama({
  zone: z,
  y,
  active,
}: {
  zone: number;
  y: number;
  active: boolean;
}) {
  const green = ["#c3d879", "#bd92ae", "#f6cf87", "#93c479", "#9b98ca"][z];
  const dirt = ["#a37449", "#8b5980", "#b47746", "#508350", "#66649c"][z];
  const left = z % 2 === 0;
  const x = left ? 225 : 80;
  const shape =
    "M17 44Q27 15 62 20Q93 1 142 14T193 13T270 16Q344 1 340 41Q353 70 281 62Q251 69 199 65T128 72Q61 81 26 65Q16 60 17 44Z";
  return (
    <g transform={"translate(0 " + y + ")"}>
      <path
        d={shape}
        transform="translate(0 6)"
        fill={dirt}
        stroke="#d3fff5"
        stroke-width="4"
      />
      <path
        d={shape}
        transform="translate(0 6)"
        fill={dirt}
        stroke={dirt}
        stroke-width="1"
      />
      <path
        d={shape}
        fill={green}
        stroke={active ? "#ffdc74" : "#fae4bf"}
        stroke-width={active ? 4 : 2}
      />
      <g transform={"translate(" + x + " -1)"}>
        {z === 0 && (
          <g>
            <path
              d="M-21 29V2H39V29Z"
              fill="#f9ddaf"
              stroke="#964d41"
              stroke-width="2"
            />
            <path d="M-26 11L-19 -4H38L45 11Z" fill="#fff4e0" />
            {repeat(5).map((i) => (
              <path
                d={
                  "M" +
                  (-25 + i * 14) +
                  " 11L" +
                  (-19 + i * 13) +
                  " -4h7l-3 15Z"
                }
                fill="#d94d4b"
              />
            ))}
            <path d="M-12 15H2V27H-12ZM13 15H27V29H13Z" fill="#965b4d" />
          </g>
        )}
        {z === 1 && (
          <g>
            <circle
              cx="7"
              cy="6"
              r="18"
              stroke="#79365e"
              stroke-width="2"
              fill="none"
            />
            {repeat(8).map((i) => (
              <g transform={"rotate(" + i * 45 + " 7 6)"}>
                <path d="M7 6V-12" stroke="#fadabc" stroke-width="2" />
                <circle
                  cx="7"
                  cy="-12"
                  r="4"
                  fill={i % 2 ? "#e54c69" : "#f6c24c"}
                />
              </g>
            ))}
            <path
              d="M-6 32L7 6L20 32"
              stroke="#663556"
              stroke-width="3"
              fill="none"
            />
            <circle cx="7" cy="6" r="5" fill="#ffe6a4" />
          </g>
        )}
        {z === 2 && (
          <g>
            <path d="M-26 21H27L15 33H-16Z" fill="#af4b39" />
            <path
              d="M-19 16L0 -12V16ZM4 -6L24 16H4Z"
              fill="#fffdf3"
              stroke="#318f97"
              stroke-width="1.4"
            />
          </g>
        )}
        {z === 3 && (
          <g>
            <path d="M-19 30V5H24V30Z" fill="#fff7ce" />
            <path d="M-25 10L2 -12L30 10Z" fill="#d75842" />
            <path d="M-11 14H-1V25H-11ZM6 15H16V30H6Z" fill="#774938" />
          </g>
        )}
        {z === 4 && (
          <g>
            <path d="M-21 28H28V11L4 -3L-21 11Z" fill="#fcf0df" />
            <path d="M-5 10H13V-10H-5Z" fill="#fff3c2" />
            <path d="M-8 -8L4 -23L16 -8Z" fill="#62325c" />
            <path d="M-2 27V21Q4 11 10 21V27" fill="#b7744c" />
            <circle cx="4" cy="0" r="4" fill="#e7ae5f" />
          </g>
        )}
      </g>
      {[x - 51, x + 48, x + 65].map((px, i) => (
        <g transform={"translate(" + px + " " + (i % 2 === 0 ? 13 : 22) + ")"}>
          <path d="M0 2V11" stroke="#784b37" stroke-width="3" />
          <circle r={i === 2 ? 6 : 9} fill={z === 0 ? "#d86778" : "#24775e"} />
          <circle
            r={i === 2 ? 5 : 7}
            cy="-3"
            fill={z === 0 ? "#ffa6b4" : "#8fba47"}
          />
          <circle cx="-1" cy="-4" r="2" fill="#fff3a8" />
        </g>
      ))}
      {repeat(15).map((i) => (
        <circle
          cx={33 + i * 19}
          cy={53 + ((i * 31) % 11)}
          r={i % 3 ? 1.4 : 2.3}
          fill={i % 2 ? "#fff2b4" : "#fff7df"}
        />
      ))}
    </g>
  );
}
export function Archipelago() {
  return (
    <>
      <defs>
        <linearGradient id="lr-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#222344" />
          <stop offset=".43" stop-color="#226b92" />
          <stop offset="1" stop-color="#54b5ac" />
        </linearGradient>
      </defs>
      <rect width="360" height="445" fill="url(#lr-water)" />
      {repeat(130).map((i) => (
        <path
          d={
            "M" +
            (((i * 37) % 354) - 4) +
            " " +
            (((i * 83) % 437) + 13) +
            "q4 4 8 0t8 0"
          }
          fill="none"
          stroke="#c0efef"
          opacity=".56"
          stroke-width="1.2"
        />
      ))}
      <path
        d="M0 60L11 48L38 61L72 28L119 72L183 52L242 63L305 15L360 53V86H0"
        fill="#495778"
      />
      <path
        d="M37 61L72 28L87 42L66 37ZM280 35L305 15L322 27L307 22L290 34Z"
        fill="#bdcedd"
      />
    </>
  );
}
