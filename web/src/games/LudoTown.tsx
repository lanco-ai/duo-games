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
export function Panorama({ zone, y }: { zone: number; y: number }) {
  return (
    <g transform={"translate(0 " + y + ")"}>
      {zone === 0 && (
        <>
          <path
            fill="#db9589"
            d="M0 66Q30 51 75 62T155 66T250 67T360 62V84H0Z"
          />
          {[0, 1, 2].map((i) => (
            <g transform={"translate(" + (154 + 65 * i) + " 2)"}>
              <path
                d="M0 74V18L29 5L58 18V74Z"
                fill={["#d58b6a", "#e19295", "#d1675f"][i]}
              />
              {repeat(4).map((k) => (
                <path d={"M" + (6 + k * 12) + " 54v14h7V54Z"} fill="#ffe797" />
              ))}
              <path d="M-2 19L29 3L60 19Z" fill="#855256" />
              <path d="M-3 58H61L57 48H0Z" fill="#fff4cf" />
              {repeat(5).map((j) => (
                <path d={"M" + j * 12 + " 48h6l-1 10h-7Z"} fill="#d4554c" />
              ))}
            </g>
          ))}
          <g transform="translate(26 75)">
            <path d="M0 0L6 -38L12 0" fill="#795139" />
            <path
              d="M-14 -33Q-15 -57 5 -56Q36 -63 30 -34T5 -22Z"
              fill="#a95465"
            />
          </g>
        </>
      )}
      {zone === 1 && (
        <>
          <path
            fill="#242655"
            d="M0 83V7L27 17L41 3L47 12L69 2L85 18L141 15L173 3L195 16L230 12L253 21L281 12L298 21L325 27L360 15V84Z"
          />
          {repeat(23).map((i) => (
            <path
              d={"M" + (8 + 15 * i) + " 57h8v15H" + (8 + 15 * i) + "Z"}
              fill={["#ffb288", "#ea8199", "#8ba3ef"][i % 3]}
            />
          ))}
          <g transform="translate(97 37)" stroke="#f8ab94" fill="none">
            <circle r="33" stroke-width="2" />
            {repeat(8).map((i) => (
              <g transform={"rotate(" + i * 45 + ")"}>
                <path d="M0 0V-32" />
                <circle cy="-32" r="4" fill="#ffcb73" />
              </g>
            ))}
            <path d="M-16 43L0 0L16 43" stroke-width="3" />
          </g>
          <path
            stroke="#ff89a4"
            fill="none"
            stroke-width="3"
            d="M158 14H221M156 70H209M244 73H311"
          />
        </>
      )}
      {zone === 2 && (
        <>
          <circle cx="230" cy="20" r="15" fill="#ffefb4" />
          <path
            fill="#488787"
            d="M0 44L109 12L142 34L188 7L240 32L289 15L360 47V76H0Z"
          />
          <path fill="#319ab3" d="M0 45H360V84H0Z" />
          {repeat(14).map((i) => (
            <path
              fill="none"
              d={
                "M" +
                ((i * 31) % 326) +
                " " +
                (63 + (i % 5) * 4) +
                "q6 4 12 0t13 0"
              }
              stroke="#cef9fc"
            />
          ))}
          <path d="M240 65H302L291 76H253Z" fill="#aa4238" />
          <path fill="#fff4dc" d="M271 61L271 7L242 61ZM276 61V16L298 61Z" />
        </>
      )}
      {zone === 3 && (
        <>
          <path
            fill="#8ead61"
            d="M0 56Q42 21 88 55T204 55T324 50L360 41V84H0Z"
          />
          {[30, 175].map((x) => (
            <g transform={"translate(" + x + " 5)"}>
              <path d="M0 72V15H51V72Z" fill="#fff7d6" />
              <path fill="#bb7052" d="M-7 16L25 -2L60 16Z" />
              <path fill="#804737" d="M8 55H26V72H8Z" />
              <path fill="#f3c257" d="M31 55H45V67H31Z" />
            </g>
          ))}
          {repeat(5).map((i) => (
            <g transform={"translate(" + (60 + i * 52) + " 80)"}>
              <path d="M0 0V-30" stroke="#9f6537" stroke-width="3" />
              <ellipse cy="-31" rx="14" ry="24" fill="#619052" />
            </g>
          ))}
        </>
      )}
      {zone === 4 && (
        <>
          {repeat(28).map((i) => (
            <circle
              cx={(i * 43) % 360}
              cy={(i * 19) % 84}
              r={i % 3 ? 1 : 1.7}
              fill="#fdedc8"
            />
          ))}
          <path
            d="M0 67L48 20L78 41L148 9L189 36L222 6L281 39L360 17V84H0Z"
            fill="#241a48"
          />
          <g transform="translate(270 4)">
            <path d="M0 76V20H32V76Z" fill="#f5ceab" />
            <path d="M-4 22L16 -4L36 22Z" fill="#f39b77" />
            <path fill="#a05c7f" d="M9 76V65Q16 55 23 65V76Z" />
          </g>
        </>
      )}
    </g>
  );
}
