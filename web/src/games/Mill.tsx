// The rules use a left-hand inlet. Rotate the plumbing and the coordinates
// together, while retaining the original tile indices for both players.
export function gardenCell(i: number) {
  return (i % 5) * 5 + 4 - Math.floor(i / 5);
}
export function Mill({
  stage,
  count,
  total,
}: {
  stage: number;
  count: number;
  total: number;
}) {
  const dusk = stage === 3,
    fall = stage === 2;
  return (
    <svg class="orchard-mill" viewBox="0 0 350 79" aria-hidden="true">
      <path
        fill={dusk ? "#585786" : fall ? "#ffd299" : "#80d8ed"}
        d="M0 0H350V79H0z"
      />
      <circle cx="239" cy="26" r="19" fill={dusk ? "#fffddd" : "#fff4ac"} />
      {[0, 1, 2].map((j) => (
        <path
          fill={["#fffaf0", "#fff", "#ffe9dd"][j]}
          d="M0 14q0-9 10-8q9-15 20 0q9-4 14 8Z"
          transform={
            "translate(" + [85, 196, 298][j] + " " + [13, 29, 8][j] + ")"
          }
        />
      ))}
      <path
        fill={dusk ? "#444379" : "#72bbbb"}
        d="M0 45L60 19 98 49 136 20 200 61 265 30 296 46 350 18V77H0Z"
      />
      <path
        fill={fall ? "#cb7438" : dusk ? "#293963" : "#609c63"}
        d="M0 33Q60 34 119 54T350 30V80H0Z"
      />
      <path
        fill={fall ? "#ffb645" : dusk ? "#538370" : "#a9d65b"}
        d="M0 44Q105 84 196 56T350 62V79H0Z"
      />
      {[9, 68, 84, 222, 279, 324, 340].map((x, j) => (
        <g transform={"translate(" + x + " " + (42 + (j % 3) * 7) + ")"}>
          <path stroke="#6c482f" stroke-width="4" d="M0 0V20" />
          <path fill={fall ? "#cf5739" : "#277452"} d="M0 -22L12 8H-12Z" />
          <path fill={fall ? "#ffaa26" : "#67aa41"} d="M0 -22L0 6H-11Z" />
        </g>
      ))}
      <g stroke="#673e32" stroke-width="3" stroke-linejoin="round">
        <path fill="#fff1cb" d="M95 67V32L132 12 170 32V67Z" />
        <path fill="#cf5233" d="M87 36L126 5H154L181 35H158L127 17 99 36Z" />
        <path fill="#493332" d="M115 44h17v23h-17Z" />
        <path fill="#b57443" d="M0 63H350V78H0z" />
        <path fill="#59d9fc" d="M126 57H191V83H159V69H126Z" />
        <path
          d="M144 62H175V79"
          stroke="white"
          stroke-dasharray="10 5"
          fill="none"
          class="fl-stream"
        />
        <g class="mill-wheel">
          <circle cx="159" cy="39" r="26" fill="#b66c2c" />
          <circle cx="159" cy="39" r="20" fill="#234f50" />
          {Array.from({ length: 10 }, (_, j) => (
            <path
              d="M159 39V11M154 11h10"
              stroke="#f5c886"
              stroke-width="4"
              transform={"rotate(" + j * 36 + " 159 39)"}
            />
          ))}
          <circle cx="159" cy="39" r="8" fill="#ffe0a6" />
        </g>
      </g>
      <g fill="#183f39" stroke="#fffbd3" stroke-width="1.8">
        <rect x="7" y="7" width="81" height="26" rx="13" />
        <rect x="267" y="7" width="76" height="26" rx="13" />
      </g>
      <g fill="#fffde0" font-size="14" font-weight="bold" text-anchor="middle">
        <text x="47" y="25">
          {["", "花圃", "山谷", "梯田"][stage]} {stage}/3
        </text>
        <text x="305" y="25">
          开花 {count}/{total}
        </text>
      </g>
    </svg>
  );
}
export function FlowerBed({
  stage,
  targets,
  bloom,
}: {
  stage: number;
  targets: number[];
  bloom: number[];
}) {
  return (
    <svg
      viewBox="0 0 350 78"
      role="img"
      aria-label={targets
        .map(
          (i) =>
            "第" + (i + 1) + "列" + (bloom.includes(i) ? "已开花" : "待浇水"),
        )
        .join("，")}
    >
      <path
        fill={["", "#447640", "#976134", "#1e4562"][stage]}
        d="M0 0H350V78H0Z"
      />
      <path d="M0 61H350V78H0Z" fill="#5e3c30" />
      <path d="M0 61H350V68H0Z" fill="#d49759" />
      {[0, 1, 2, 3, 4].map((j) => {
        const open = bloom.includes(j);
        return (
          <g transform={"translate(" + (35 + 70 * j) + " 0)"}>
            {!targets.includes(j) ? (
              <g>
                <path
                  fill="#264f2d"
                  d="M-30 61Q-40 24-11 38Q-14 10 6 20Q17 11 22 40Q38 25 32 61Z"
                />
                <path
                  fill="#85b647"
                  d="M-27 61Q-32 35-10 43T19 38Q35 40 28 61"
                />
                <path
                  stroke="#fbebac"
                  stroke-width="4"
                  d="M-16 51h4M3 42h4M13 55h4"
                />
              </g>
            ) : (
              <>
                <path
                  d="M-13 0V6H13V0M-16 6H16V11H-16Z"
                  fill={open ? "#57deff" : "#ffe489"}
                  stroke="#493924"
                  stroke-width="2"
                />
                <path
                  d="M0 9V43"
                  stroke={open ? "#62ebff" : "#ffeb96"}
                  stroke-width={open ? 9 : 3}
                  stroke-dasharray={open ? "" : "4 3"}
                />
                <ellipse rx="23" ry="4" cy="67" fill="#30162266" />
                <path
                  d="M0 48V30M0 46Q-17 46-19 33Q-5 33 0 46M0 46Q6 31 20 35Q16 47 0 46"
                  fill="#9fdf64"
                  stroke="#17492d"
                  stroke-width="2"
                />
                <g transform="translate(0 29)">
                  {open ? (
                    <g class="garden-bloom">
                      {Array.from({ length: 8 }, (_, k) => (
                        <ellipse
                          cy="-11"
                          rx="6.5"
                          ry="10.5"
                          fill={
                            [
                              "#fedb48",
                              "#ff7f97",
                              "#f7f1ff",
                              "#ffc5fc",
                              "#ffa43d",
                            ][j]
                          }
                          stroke="#fff6c5"
                          stroke-width="1.5"
                          transform={"rotate(" + 45 * k + ")"}
                        />
                      ))}
                      <circle
                        r="8"
                        fill="#fdaf2d"
                        stroke="#a9480a"
                        stroke-width="2"
                      />
                      <path
                        stroke="#723227"
                        stroke-width="2.6"
                        d="M-3 -3v4M3 -3v4"
                      />
                    </g>
                  ) : (
                    <g>
                      <path
                        d="M0-12Q-20 7 0 11Q20 7 0-12"
                        fill="#82dfff"
                        stroke="#fff9d7"
                        stroke-width="2"
                      />
                      <path d="M-4 4l1-5" stroke="#fff" stroke-width="3" />
                    </g>
                  )}
                </g>
                <path
                  fill={open ? "#4ac39d" : "#dc6a3f"}
                  d="M-20 47H20L15 67H-15Z"
                  stroke="#532e2b"
                  stroke-width="2"
                />
                <path fill="#ffe591" d="M-21 45H21V51H-21Z" />
                <text
                  y="64"
                  text-anchor="middle"
                  fill="#241811"
                  font-size="15"
                  font-weight="bold"
                >
                  {open ? "✓" : j + 1}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
