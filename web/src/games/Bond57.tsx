import "./bond57.css";
type Front = {
  d: any;
  seat: number;
  send: (c: string, p: any) => unknown;
  off: boolean;
};
export function Gallery({ d, seat, send, off }: Front) {
  const lead = seat === d.hero,
    waiting = d.lane < 0 && d.offers.length;
  const title: Record<string, string> = {
    choice: "四选一",
    text: "写答案",
    rank: "排顺序",
    slider: "量表",
  };
  return (
    <div class="bond57 portraits">
      <header>
        <b>私人画廊</b>
        <span>
          第 {d.idx + 1}/{d.total} 幅
        </span>
        <span>★ {d.stars}</span>
      </header>
      <svg viewBox="0 0 340 156" class="portrait-scene">
        <path d="M0 0H340V155H0" fill="#663a4b" />
        {Array.from({ length: 18 }, (_, i) => (
          <path
            d={"M" + i * 21 + " 0V150"}
            stroke="#c58d584f"
            stroke-width="4"
          />
        ))}
        <path d="M0 111H340V156H0Z" fill="#ae7049" />
        {[32, 140, 260].map((x, i) => (
          <g
            transform={"translate(" + x + " 23)"}
            stroke="#6b3821"
            stroke-width="2"
          >
            <rect width="54" height="72" rx="2" fill="#ce913b" />
            <rect x="5" y="5" width="44" height="62" fill="#ffe3a7" />
            <rect
              x="10"
              y="10"
              width="34"
              height="52"
              fill={["#95b8ac", "#c8715c", "#456386"][i]}
            />
            <path
              d="M12 62Q11 42 27 44Q43 42 42 62Z"
              fill={["#ac6239", "#425944", "#c56b5e"][i]}
            />
            <path
              d="M12 21Q8 5 23 20H34Q45 5 42 28A15 14 0 1 1 12 27Z"
              fill={["#ffe3ae", "#fff9d4", "#dba067"][i]}
            />
            <circle cx="21" cy="29" r="1" />
            <circle cx="32" cy="29" r="1" />
            <path d="M23 35Q27 39 31 35" fill="none" />
            <path d="M-13 -18H62L87 84H-31Z" fill="#ffe7ae30" stroke="none" />
          </g>
        ))}
        {[22, 122, 218].map((x) => (
          <path
            d={"M" + x + " 99q47 48 97 0"}
            stroke="#802232"
            stroke-width="6"
            fill="none"
          />
        ))}
        {[22, 122, 218, 316].map((x) => (
          <g>
            <rect x={x - 3} y="98" width="6" height="46" fill="#de9a45" />
            <circle cx={x} cy="95" r="7" fill="#ffd375" />
          </g>
        ))}
      </svg>
      {waiting ? (
        <>
          <p>
            {lead
              ? "你是主角，选择这一轮的展厅"
              : "等主角挑展厅，猜准后一起点亮画框"}
          </p>
          <div class="gallery-entrances">
            {d.offers.map((o: any, i: number) => (
              <button
                disabled={off || !lead}
                onClick={() => send("deal", { idx: d.idx, i })}
              >
                <em>0{i + 1}</em>
                <b>{o.name}</b>
                <small>{title[o.kind]}</small>
                <strong>
                  +{o.bounty} / −{i}
                </strong>
              </button>
            ))}
          </div>
          <p>猜对加星，猜错扣星。越靠右，分值越高。</p>
        </>
      ) : (
        <p>
          {d.lane >= 0
            ? "展厅 0" +
              (d.lane + 1) +
              " · 答对底奖 " +
              d.tier * (1 + d.lane) +
              " 星"
            : "限时盲答"}
        </p>
      )}
    </div>
  );
}
export function Shells({ d, seat, send, off }: Front) {
  const choices = [
    ["早餐", "黄昏", "下雨", "假期"],
    ["一道菜", "一段路", "一种气味", "下雪", "笑声"],
    ["那年夏天", "旅行", "家门口", "告白", "学校", "约定"],
  ][d.band - 4];
  return (
    <div class="bond57 seashell">
      <header>
        <b>拾贝剧场</b>
        <span>{d.topic}</span>
        <span>相合 {d.duets}</span>
      </header>
      <div class="sea-pearls">
        <small>联想 {Math.min(10, d.round + 1)}/10</small>
        {Array.from({ length: 10 }, (_, i) => (
          <i class={d.round === i ? "now" : d.round > i ? "done" : ""} />
        ))}
      </div>
      <div class="shell-scene">
        <svg viewBox="0 0 340 145" aria-hidden="true">
          <rect width="340" height="145" fill="#7ad6cc" />
          <circle cx="245" cy="42" r="32" fill="#ffe19e" />
          <path d="M0 54Q50 40 105 59T208 59T340 53V145H0" fill="#3e99a5" />
          <path d="M0 97Q78 109 128 92T340 79V145H0" fill="#fff9d4" />
          <path d="M0 105Q80 120 150 96T340 88V145H0" fill="#e7c384" />
          <path
            d="M37 87Q34 42 57 28"
            stroke="#965530"
            stroke-width="8"
            fill="none"
          />
          <path
            d="M60 29Q29 8 10 51Q40 32 60 29Q91 26 103 50Q91 11 62 25Q65 4 38 0Z"
            fill="#207159"
          />
          <path d="M233 58H309L300 64H243Z" fill="#7c4845" />
          <path d="M267 8V56H238ZM270 21V56H304Z" fill="#fff8d6" />
          {[90, 101, 113, 125, 136].map((y, i) => (
            <g fill="#c18e56">
              <circle cx={16 + 9 * i} cy={y} r="2" />
              <circle cx={282 + 7 * i} cy={y - 5} r="2" />
            </g>
          ))}
          {[112, 227].map((x, i) => (
            <g transform={"translate(" + x + " 84)"}>
              <path
                d="M0 45Q-64 21 -48 -15Q-44 -29 -32 -24Q-23 -41 -11 -32Q0 -47 14 -32Q31 -37 35 -23Q55 -23 53 -5Q48 28 0 45"
                fill={i ? "#e48678" : "#ffe7c1"}
                stroke="#a95b47"
                stroke-width="2"
              />
              {[-36, -12, 12, 36].map((dx) => (
                <path
                  d={"M0 42Q" + dx + " 6 " + dx + " -21"}
                  stroke="#b36357"
                  stroke-width="2"
                  fill="none"
                />
              ))}
              <circle cy="2" r="21" fill="#fff4d9" />
            </g>
          ))}
        </svg>
        {[0, 1].map((i) => (
          <b class={"shell-label seat" + i}>
            {d.chord[i] >= 0 ? choices[d.chord[i]] : d.voted[i] ? "✓" : "？"}
          </b>
        ))}
      </div>
      {d.round < 10 &&
        (d.voted.every(Boolean) ? (
          <p>
            {d.tuned
              ? "同一枚贝壳，双方补一次字数探测"
              : "把两个词连起来，写一个共同联想"}
          </p>
        ) : (
          <>
            <p>
              {d.voted[seat]
                ? "等 TA 秘密选贝壳"
                : "各自选一枚，揭开后一起联想"}
            </p>
            <div class="shell-options" data-count={choices.length}>
              {choices.map((x, i) => (
                <button
                  disabled={off || d.voted[seat]}
                  aria-pressed={d.chord[seat] === i}
                  onClick={() => send("chord", { round: d.round, i })}
                >
                  {x}
                </button>
              ))}
            </div>
          </>
        ))}
    </div>
  );
}
export function Firecamp({ d, seat, send, off }: Front) {
  const m = ["帐篷", "燃料", "烟花"],
    waiting = d.phase === "choose" && !d.picked.every(Boolean);
  return (
    <div class="bond57 camp">
      <div class="camp-scene">
        <svg viewBox="0 0 340 154">
          <rect
            width="340"
            height="154"
            fill={
              ["#383b64", "#336987", "#5d425f", "#292f56", "#292845"][d.idx]
            }
          />
          <circle cx="258" cy="40" r="25" fill="#ffdb83" />
          <circle
            cx="249"
            cy="32"
            r="21"
            fill={
              ["#383b64", "#336987", "#5d425f", "#292f56", "#292845"][d.idx]
            }
          />
          {Array.from({ length: 40 }, (_, i) => (
            <circle
              r={i % 3 === 1 ? 1.4 : 0.7}
              fill="#ffdeb0"
              cx={(i * 79) % 334}
              cy={(i * 31) % 94}
            />
          ))}
          <path d="M0 70L79 18L134 70L180 44L340 92V154H0" fill="#57658b" />
          <path d="M43 42L79 18L100 37L77 33L65 41L58 37" fill="#ffe9c9" />
          <path d="M0 87Q139 44 340 90V154H0" fill="#214054" />
          {[12, 40, 85, 134, 189, 258, 296, 312].map((x) => (
            <path
              d={
                "M" +
                x +
                " " +
                (26 + (x % 24)) +
                "l-17 30h8l-13 25h10l-12 25h48l-13-25h8l-14-25h10Z"
              }
              fill="#0f3440"
            />
          ))}
          <ellipse cx="170" cy="133" rx="152" ry="30" fill="#4c6557" />
          <path
            d="M29 117L77 52L136 59L161 113L103 125Z"
            fill="#b34f34"
            stroke="#652c29"
            stroke-width="2"
          />
          <path d="M29 117L77 52L109 125Z" fill="#f6ad51" />
          <path d="M49 118L76 72L93 123Z" fill="#714139" />
          <ellipse cx="191" cy="126" rx="41" ry="11" fill="#de9662" />
          <path
            d="M180 122C144 103 195 78 185 61Q203 69 201 90L210 78Q227 121 200 122Z"
            fill="#fa6f32"
          />
          <path d="M182 122Q173 110 192 90Q212 119 192 122Z" fill="#ffda77" />
          <path
            d="M159 134L219 118M160 118L219 134"
            stroke="#8e4630"
            stroke-width="7"
            stroke-linecap="round"
          />
          {[249, 282].map((x, i) => (
            <g transform={"translate(" + x + " " + (110 + i * 9) + ")"}>
              <circle r="17" cy="-9" fill={i ? "#ffefcc" : "#e8a975"} />
              <circle r="5" cx="-10" cy="-23" fill="#e8b367" />
              <circle r="5" cx="10" cy="-23" fill="#e8b367" />
              <circle r="2" cx="-8" cy="-10" />
              <circle r="2" cx="4" cy="-10" />
              <path
                d="M-14 3Q0 -2 13 3L17 20H-18Z"
                fill={i ? "#b06358" : "#64a2b5"}
              />
            </g>
          ))}
        </svg>
      </div>
      <b>{d.prompt}</b>
      {waiting ? (
        <>
          <p>
            {d.picked[seat]
              ? "已封好物资，等 TA"
              : "每种只有两份，暗选相同物资才能生效"}
          </p>
          <div class="camp-stock">
            {m.map((x, i) => (
              <button
                onClick={() => send("supply", { i })}
                disabled={off || d.picked[seat] || !d.reserves[i]}
                aria-pressed={d.signal[seat] === i}
              >
                <svg class="camp-gear" viewBox="0 0 60 48" fill="none" stroke="#604739" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.65" aria-hidden="true">
                  {i === 0 ? <>
                    <path d="m5 39 17-30 20 1 14 29Z" fill="#edbb72" />
                    <path d="M22 9l16 30h18L42 10Z" fill="#cb815e" />
                    <path d="m15 39 7-20 8 20Z" fill="#536578" />
                    <path d="m18 5 4 5 4-5M5 36l-2 6m53-6 2 6" />
                  </> : i === 1 ? <>
                    <path d="M16 26 38 15l14 3v14L26 42l-10-2Z" fill="#ad7150"/>
                    <ellipse cx="22" cy="33" rx="9" ry="8" fill="#f2ca8d"/>
                    <path d="M25 27 47 17l-14-9L11 19l4 12Z" fill="#b67d57"/>
                    <ellipse cx="17" cy="25" rx="8" ry="7" fill="#f8d09c"/>
                    <path d="m29 19 10-5M31 32l11-5m-27-2q2-3 4 1m3 8q2-3 4 .5"/>
                  </> : <>
                    <path d="m11 44 16-20M19 16l18 12-12 10L14 29Z" fill="#bc615a" />
                    <path d="m19 16 19-3-1 15Z" fill="#edba6e"/>
                    <path d="m18 23 13 9m8-25 2-4m2 10 8-1m-8 6 5 5M22 9l-3-4" />
                    <path d="M49 26q0 7-6 7 6 0 6 6 0-6 6-6-6 0-6-7Z" fill="#f5c974"/>
                  </>}
                </svg>
                <strong>
                  {x} ×{d.reserves[i]}
                </strong>
                <small>{["失误保心", "平局也补能", "答对加分"][i]}</small>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>
          {d.linked
            ? "合装 " + m[d.signal[0]] + " 生效"
            : "物资不同 · 未触发增益"}
        </p>
      )}
    </div>
  );
}
