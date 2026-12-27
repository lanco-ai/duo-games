import { useState } from "preact/hooks";
import { range, spot, type TableUI } from "./Tables57";
import {
  beamOptions,
  beamShadow,
  starStage,
} from "../../../shared/mini/star-path";
import { Arena, HiddenSlate, Turtle } from "./Arena57";
import { Panorama, Cub } from "./Theatres57";
import { photoUrl } from "./album";
const info: Record<string, [number, string, string]> = {
  connect6: [11, "双星观测站", "首星定方向，第二星封闭线间空点"],
  capturego: [6, "蜜蜡蜂巢", "围住全部相邻空房提子，石块会逐段移开"],
  fadettt: [4, "午夜旋转木马", "各留三只幽灵，第四只替换最老的"],
  morris: [0, "风车城堡", "横竖三连可拆塔，余三座时能飞行"],
  reversi: [8, "极光镜场", "点落点预览光束，选择要转色的线路"],
  jungle: [5, "森林保育站", "送两只幼崽回家。鼠克象，狮虎跃河"],
  darkchess: [6, "沙海神殿", "兵克将，其余大吃小。先擒五枚"],
  breakthrough: [7, "雪原夺旗", "占对岸本色旗或两兵过线。斜吃，结队直冲"],
  checkers: [8, "双旗竞技场", "斜走冲底加冕。选兵后点路线终点"],
  isolation: [7, "火山群岛", "先跳再沉一座岛，无路的一方落败"],
};
const rA = [0, 1, 2, 3, 7, 11, 15, 14, 13, 12, 8, 4],
  rB = [5, 6, 10, 9];
const ringSlots = [
  [0, 0],
  [0.5, 0],
  [1, 0],
  [1, 0.5],
  [1, 1],
  [0.5, 1],
  [0, 1],
  [0, 0.5],
];
const animal = ["鼠", "猫", "犬", "狼", "豹", "虎", "狮", "象"],
  char = ["兵", "马", "车", "相", "士", "将"];
const color = ["#ff7353", "#4099ee"];
function Token({ id, t, i, d }: { id: string; t: number; i: number; d: any }) {
  const blue =
    (id === "jungle"
      ? Math.floor(t / 8)
      : id === "darkchess"
        ? Math.floor(t / 6)
        : t % 2) === 1;
  const c = color[Number(blue)];
  if (id === "connect6")
    return t < 0 ? (
      <i class={d.shadow.includes(i) ? "umbra" : "tb-star"}>
        {d.shadow.includes(i) ? "╳" : ""}
      </i>
    ) : (
      <i class={"gemstone " + (blue ? "azure" : "")}>✦</i>
    );
  if (id === "capturego")
    return (
      <>
        <i class="cavity" />
        {t === -2 ? (
          <b class="tb-rock">✹</b>
        ) : t < 0 ? null : (
          <svg viewBox="0 0 60 60" class="bee">
            <g stroke="#41252d" stroke-width="3" fill="#fffbdb">
              <ellipse
                cx="18"
                cy="23"
                rx="11"
                ry="15"
                transform="rotate(-42 18 23)"
              />
              <ellipse
                cx="42"
                cy="23"
                rx="11"
                ry="15"
                transform="rotate(42 42 23)"
              />
              <ellipse cx="30" cy="34" rx="14" ry="19" fill={c} />
              <path d="M17 34Q30 42 43 34M20 44Q30 50 40 44" stroke-width="5" />
              <path
                d="M23 26v2m14-2v2"
                stroke-linecap="round"
                stroke-width="4"
              />
            </g>
          </svg>
        )}
      </>
    );
  if (id === "fadettt")
    return t < 0 ? (
      <i class="fair-moon">✦</i>
    ) : (
      <svg viewBox="0 0 70 70">
        <path
          fill={c}
          stroke="#fff3cc"
          stroke-width="3"
          d="M11 58V32A24 24 0 1 1 59 32V60L46 53L36 62L24 53Z"
        />
        <path
          d="M26 29v5m18-5v5M29 41q6 7 12 0"
          stroke="#251638"
          stroke-linecap="round"
          stroke-width="5"
          fill="none"
        />
      </svg>
    );
  if (id === "morris")
    return t < 0 ? (
      <i class="turret" />
    ) : (
      <svg viewBox="0 0 60 60">
        <path
          stroke="#352937"
          stroke-width="3.5"
          fill={c}
          d="M9 55V47H15V26L9 21V7H20V15H25V7H35V15H40V7H51V21L45 26V47H51V55Z"
        />
        <path d="M23 48V38A7 7 0 0 1 37 38V48Z" fill="#392b39" />
        <path d="M16 26H44M12 48H48" stroke="#ffe3ab" stroke-width="3" />
      </svg>
    );
  if (id === "darkchess")
    return t === -2 ? (
      <HiddenSlate cell={i} />
    ) : t < 0 ? null : (
      <strong class={"seal " + (blue ? "azure" : "")}>{char[t % 6]}</strong>
    );
  if (id === "jungle") {
    const slug = [
      "meerkat",
      "red-fox",
      "brown-bear",
      "koala",
      "squirrel",
      "tiger",
      "lion",
      "elephant",
    ][t % 8];
    return (
      <>
        {t >= 0 && (
          <span class={"safari-piece " + (blue ? "azure" : "")}>
            {t % 8 >= 5 ? (
              <img src={photoUrl(slug)} alt={animal[t % 8]} />
            ) : (
              <svg viewBox="0 0 60 60">
                <g
                  stroke="#3c2a27"
                  stroke-width="2.7"
                  stroke-linejoin="round"
                  fill={
                    ["#c8ad97", "#ffa361", "#b4693e", "#a5afbf", "#ffbf4b"][
                      t % 8
                    ]
                  }
                >
                  {t % 8 === 0 || t % 8 === 4 ? (
                    <>
                      <circle cx="14" cy="16" r="10" />
                      <circle cx="46" cy="16" r="10" />
                    </>
                  ) : t % 8 === 2 ? (
                    <>
                      <ellipse cx="12" cy="24" rx="8" ry="17" />
                      <ellipse cx="48" cy="24" rx="8" ry="17" />
                    </>
                  ) : (
                    <path d="M9 28L7 4L25 14H35L53 4L51 28" />
                  )}
                  <ellipse cx="30" cy="31" rx="23" ry="20" />
                  <ellipse
                    cx="30"
                    cy="40"
                    rx="12"
                    ry="9"
                    fill="#fff2c8"
                    stroke="none"
                  />
                  <path
                    stroke-linecap="round"
                    stroke-width="5"
                    d="M20 29v2m20-2v2M28 38h4"
                  />
                  {t % 8 === 4 && (
                    <path
                      d="M17 17l2 2m6-5v2m8-2v2m8 0l2 2m-32 20v1m38 0v1"
                      stroke-width="4"
                    />
                  )}
                </g>
              </svg>
            )}
            <b>
              {animal[t % 8]}
              {(t % 8) + 1}
            </b>
          </span>
        )}
        {(d.lost.includes(i) || (t >= 0 && d.carriers.includes(t))) && (
          <em class="cub">
            <svg viewBox="-34 -30 68 60" aria-label="幼崽">
              <Cub />
            </svg>
          </em>
        )}
      </>
    );
  }
  if (id === "breakthrough")
    return (
      <>
        {d.flag.includes(i) && (
          <svg class="flag" viewBox="0 0 30 37">
            <path d="M3 36V2" stroke="#513239" stroke-width="4" />
            <path
              d="M4 4H29L22 13L29 22H4Z"
              stroke="#fff3b7"
              stroke-width="2"
              fill={d.flag[0] === i ? color[0] : color[1]}
            />
            <path fill="#fff4af" d="M10 7L18 13L10 18Z" />
          </svg>
        )}
        {t >= 0 && (
          <svg viewBox="0 0 50 50" class="knight">
            <g stroke="#182443" stroke-width="2.3" stroke-linejoin="round">
              <path fill={c} d="M27 15Q30 2 14 9Q16 -1 28 2Q40 3 35 16" />
              <path d="M9 23Q9 9 25 9T41 23L39 36L31 40H19L11 36Z" fill={c} />
              <path d="M7 22H43L40 30H10Z" fill="#172839" />
              <path
                d="M25 9V30M12 35L6 44H44L38 35"
                fill={c}
                stroke="#162643"
              />
              <path
                d={blue ? "M17 35L25 40L33 35" : "M17 40L25 35L33 40"}
                stroke="#fff6cc"
                stroke-width="4"
                fill="none"
              />
              <path
                d="M15 26H20M30 26H35"
                stroke="#ffeb75"
                stroke-width="3.2"
                stroke-linecap="round"
              />
            </g>
          </svg>
        )}
      </>
    );
  if (id === "isolation") return t >= 0 ? <Turtle blue={blue} /> : null;
  return t < 0 ? null : (
    <i class={"checker " + (blue ? "azure" : "")}>
      {t > 1 ? (
        "♛"
      ) : id === "checkers" ? (
        <svg viewBox="0 0 30 30">
          <path
            d="M15 4L20 13L15 22L10 13ZM5 8L9 17L9 22L6 18ZM25 8L21 17L21 22L24 18Z"
            fill="#ffe7a8"
          />
          <path stroke="#ffe7a8" stroke-width="2" d="M10 24H20" />
        </svg>
      ) : null}
    </i>
  );
}
function center(i: number, id: string, w: number, h: number) {
  if (id === "morris") {
    const [x, y] = ringSlots[i % 8],
      r = 42 - Math.floor(i / 8) * 14;
    return [50 + (x - 0.5) * 2 * r, 50 + (y - 0.5) * 2 * r];
  }
  return [
    (((i % w) +
      0.5 +
      (id === "capturego" ? (Math.floor(i / w) % 2) * 0.5 : 0)) *
      100) /
      (id === "capturego" ? 6.5 : w),
    ((Math.floor(i / w) + 0.5) * 100) / h,
  ];
}
function Underlay({
  id,
  d,
  w,
  h,
  shown,
}: {
  id: string;
  d: any;
  w: number;
  h: number;
  shown: number[];
}) {
  const pt = (n: number) => center(n, id, w, h).join(",");
  const poly = (a: number[]) => a.map(pt).join(" ");
  return (
    <svg
      class="tb-under"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      fill="none"
    >
      {id === "morris" ? (
        <>
          <rect width="100" height="100" fill="#417a79" />
          <rect x="6" y="6" width="88" height="88" rx="6" fill="#8ba659" />
          {[0, 1, 2, 3].map((k) => (
            <g transform={"rotate(" + 90 * k + " 50 50)"}>
              {range(10).map((i) => (
                <g
                  transform={
                    "translate(" + (12 + i * 8.25) + " " + ((i % 2) + 14) + ")"
                  }
                >
                  <circle cx="0" cy="1" r="3.5" fill="#35553f" />
                  <circle r="3" fill={i % 2 ? "#598642" : "#3b723c"} />
                  <circle cx="-.5" cy="-.8" r="1.8" fill="#a9bb55" />
                </g>
              ))}
              <path d="M22 29H78" stroke="#498e94" stroke-width="7" />
              <path
                d="M22 28H78"
                stroke="#a3dadd"
                stroke-width=".7"
                stroke-dasharray="2 3"
              />
              <path d="M45 12H55V33H45Z" fill="#9e6942" />
              <path
                d="M50 13V33"
                stroke="#e3ad68"
                stroke-width="8"
                stroke-dasharray="1.8 .6"
              />
            </g>
          ))}
          <g stroke="#ffdb95" stroke-width="1.7" fill="none">
            {range(3).map((r) => (
              <rect
                x={8 + 14 * r}
                y={8 + 14 * r}
                width={84 - 28 * r}
                height={84 - 28 * r}
                rx="1"
                fill="none"
              />
            ))}
            <path d="M50 8V36M8 50H36M64 50H92M50 64V92" />
            <circle cx="50" cy="50" r="9" fill="#704335" />
            {range(4).map((i) => (
              <path
                d="M50 50V42H54V48H50"
                fill="#fff1ca"
                stroke-width=".6"
                transform={"rotate(" + (d.n * 36 + 20 + i * 90) + " 50 50)"}
              />
            ))}
          </g>
        </>
      ) : id === "connect6" ? (
        <>
          {range(120).map((k) => (
            <circle
              cx={(k * 13) % 99}
              cy={(k * k * 11) % 97}
              r={k % 4 ? 0.16 : 0.36}
              fill="#ffedc9"
            />
          ))}
          <ellipse
            cx="50"
            cy="50"
            rx="48"
            ry="21"
            stroke="#bb9b6280"
            stroke-width=".6"
            transform="rotate(-33 50 50)"
          />
          {[19, 36, 46].map((r) => (
            <circle
              cx="50"
              cy="50"
              r={r}
              stroke="#a097ae55"
              stroke-width=".4"
            />
          ))}
          {range(11).map((i) => (
            <path
              stroke="#eee5be47"
              stroke-width=".3"
              d={
                "M4.55 " +
                ((i + 0.5) * 100) / 11 +
                "h90.9 M" +
                ((i + 0.5) * 100) / 11 +
                " 4.55v90.9"
              }
            />
          ))}
          <polyline points={poly(d.beam)} stroke="#f4c859" stroke-width=".9" />
        </>
      ) : id === "fadettt" ? (
        <>
          <path
            d="M10 13H87V87H13V13M37.5 37.5h25v25h-25Z"
            stroke="#fff7dd"
            stroke-width=".8"
            stroke-dasharray="1.5 2"
          />
          {[rA, rB].map((r, j) =>
            d.stage === j || d.stage === 2 ? (
              <polyline
                points={poly([...r, r[0]])}
                stroke="#ffbf56"
                stroke-width="1.9"
              />
            ) : null,
          )}
        </>
      ) : id === "jungle" || id === "breakthrough" || id === "isolation" ? (
        <>
          {range(66).map((i) => (
            <path
              d={"M" + ((i * 57) % 98) + " " + ((i * 23) % 99) + "q1 1 2 0t2 0"}
              stroke="#dbffff"
              stroke-width=".58"
              opacity=".43"
            />
          ))}
        </>
      ) : null}
      {shown?.length > 1 && (
        <polyline
          points={poly(shown)}
          stroke="#ffb52b"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      )}
    </svg>
  );
}
function ray(a: number[]) {
  return [
    ...new Set(
      a
        .slice(1)
        .map(
          (x) =>
            ["↖", "↑", "↗", "←", "", "→", "↙", "↓", "↘"][
              4 +
                Math.sign((x % 8) - (a[0] % 8)) +
                3 * Math.sign(Math.floor(x / 8) - Math.floor(a[0] / 8))
            ],
        ),
    ),
  ].join("");
}
function routeHalo(id: string, d: any, plan: number[] | null) {
  if (id === "connect6") {
    if (d.first >= 0) return beamOptions(d);
    if (plan && d.n > 0) {
      const board = d.board.slice();
      board[plan[0]] = 0;
      return beamOptions({ ...d, board, n: d.n + 1, first: plan[0] });
    }
  }
  if (id === "darkchess" && plan?.[1] === -1) {
    const i = plan[0],
      reach: number[] = [];
    for (const [dx, dy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
      ...(d.stage === 2
        ? [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ]
        : []),
    ]) {
      for (let k = 1; k <= (d.stage ? 2 : 1); k++) {
        const x = (i % 6) + dx * k,
          y = Math.floor(i / 6) + dy * k,
          b = y * 6 + x;
        if (x < 0 || x > 5 || y < 0 || y > 4 || d.board[b] === -2) break;
        reach.push(b);
        if (d.board[b] !== -1) break;
      }
    }
    return reach;
  }
  return [];
}
function PathOverlay({
  w,
  h,
  id,
  line,
  broken,
}: {
  w: number;
  h: number;
  id: string;
  line: number[];
  broken: boolean;
}) {
  if (line.length < 2) return null;
  const coord = (i: number) => center(i, id, w, h),
    points = line.map((n) => coord(n).join(",")).join(" ");
  return (
    <svg
      class="t57-overlay"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        stroke-width="2.5"
        stroke="#281731a8"
        points={points}
        fill="none"
      />
      <polyline
        stroke-width="1.35"
        stroke={broken ? "#ff7155" : "#fff58b"}
        points={points}
        fill="none"
        stroke-dasharray="2.8 .9"
      />
      {line.slice(1).map((i, k) => {
        const [x, y] = coord(i),
          captured =
            id === "checkers" && Math.abs((line[k] % 8) - (i % 8)) === 2;
        const [cx, cy] = coord((i + line[k]) / 2);
        return (
          <g>
            {captured && (
              <g transform={"translate(" + cx + " " + cy + ")"}>
                <circle
                  r="3.8"
                  fill="#811534"
                  stroke="#ffe9a5"
                  stroke-width=".6"
                />
                <path
                  d="M-1.9 -1.9L1.9 1.9M-1.9 1.9L1.9 -1.9"
                  stroke="#fff6d9"
                  stroke-width="1.1"
                />
              </g>
            )}
            {id === "checkers" && (
              <g transform={"translate(" + x + " " + y + ")"}>
                <circle
                  r="3.8"
                  fill="#fdd771"
                  stroke="#5c3220"
                  stroke-width=".7"
                />
                <text
                  x="0"
                  y="1.95"
                  text-anchor="middle"
                  fill="#4a2416"
                  font-size="5.3"
                >
                  {k + 1}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
export function Tournament({ id, d, seat, v, options, off, go }: TableUI) {
  const [w, title, tip] = info[id],
    h = w ? d.board.length / w : 0;
  const [origin, select] = useState(-1),
    [plan, choose] = useState<number[] | null>(null);
  const routes = options.filter((a) => a[0] === origin);
  const move =
    ["jungle", "darkchess", "breakthrough", "checkers"].includes(id) ||
    (id === "morris" && d.stock[seat] === 0 && !d.take);
  function click(i: number) {
    const taken = options.filter((a) => a[0] === i);
    const dest = routes.find((a) => a.at(-1) === i);
    if (move && dest && i !== origin) {
      choose(dest);
      return;
    }
    if (!taken.length) return;
    select(i);
    choose(!move || taken[0][1] === -1 ? taken[0] : null);
  }
  const pending = !!options.length && !off;
  const path =
    move && plan && plan[1] >= 0 && plan[0] < 24 + (id === "morris" ? 0 : 100)
      ? plan
      : id === "connect6" && d.first >= 0 && plan
        ? [d.first, plan[0]]
        : d.path || d.trail || [];
  const halo = routeHalo(id, d, plan);
  const shade =
    id === "connect6" && d.first >= 0 && plan
      ? beamShadow(d.board, d.first, plan[0])
      : [];
  const leap = id === "checkers" && plan && Math.abs(plan[0] - plan[1]) > 10;
  const hint =
    id === "connect6" && halo.length
      ? shade.length
        ? "暗影将封 " + shade.length + " 点"
        : "次星有 " + halo.length + " 处可选"
      : id === "darkchess" && plan?.[1] === -1
        ? "周围已探明 " + halo.length + " 格"
        : leap
          ? "连跳 " + (plan!.length - 1) + " 段，红叉为被吃子"
          : d.last || tip;
  const overlay =
    id === "isolation" && plan
      ? [d.board.indexOf(seat), plan[0]]
      : id === "checkers" && plan
        ? plan
        : [];
  const stamp =
    id === "morris"
      ? d.stock.some((x: number) => x > 0)
        ? "库存 " + d.stock.join(" / ")
        : "旋环替代移塔"
      : id === "isolation"
        ? d.anchor >= 0
          ? "② 击沉"
          : "① 跳岛"
        : id === "fadettt"
          ? d.rotate
            ? "旋转回合"
            : "布阵回合"
          : id === "connect6"
            ? d.first < 0
              ? "首星"
              : "次星"
            : id === "darkchess"
              ? "石板 " + d.board.filter((a: number) => a === -2).length
              : "第 " + (d.n + 1) + " 手";
  const describe = (a: number[]) =>
    id === "morris" && a[0] >= 24
      ? ["外", "中", "内"][a[0] - 24] + "环" + (a[1] > 0 ? "顺转" : "逆转")
      : id === "reversi"
        ? "翻 " + (a.length - 1) + " 枚"
        : id === "fadettt"
          ? a[1] === 0
            ? "落下幽灵"
            : a[1] > 0
              ? "顺时针"
              : "逆时针"
          : id === "morris"
            ? d.take
              ? "拆塔"
              : move
                ? "移塔"
                : "筑塔"
            : id === "capturego"
              ? a[1]
                ? "提 " + a[1] + " 子"
                : "落蜂"
              : id === "isolation"
                ? d.anchor < 0
                  ? "跳到 " + spot(a[0], 7)
                  : "击沉 " + spot(a[0], 7)
                : id === "darkchess" && a[1] === -1
                  ? "揭开 " + spot(a[0], 6)
                  : id === "connect6"
                    ? "点亮 " + spot(a[0], w)
                    : a.map((n) => spot(n, w)).join("→");
  const showRoutes = routes.length > 1 && (!move || id === "checkers");
  return (
    <>
      <div class="tb-board">
        <div class="tb-title">
          <b>{title}</b>
          <span>{stamp}</span>
        </div>
        {["darkchess", "isolation", "checkers"].includes(id) ? (
          <Arena id={id} stage={d.stage} metric={v.score} />
        ) : (
          <Panorama id={id} step={d.n} />
        )}
        <div
          class={
            "tb-mat phase-" +
            d.stage +
            (id === "isolation" && d.anchor >= 0 ? " shooting" : "")
          }
          style={{
            aspectRatio:
              id === "jungle"
                ? "5/6"
                : id === "darkchess"
                  ? "6/5"
                  : id === "capturego"
                    ? "1.17"
                    : "1",
          }}
        >
          <Underlay id={id} d={d} w={w} h={h} shown={path} />
          <PathOverlay
            id={id}
            w={w}
            h={h}
            line={overlay}
            broken={d.anchor >= 0}
          />
          {d.board.map((t: number, i: number) => {
            const [x, y] = center(i, id, w, h);
            const own = options.some((a) => a[0] === i),
              target = move && routes.some((a) => a.at(-1) === i),
              hilite = id === "reversi" && plan?.slice(1).includes(i);
            const isPair =
              id === "checkers" && ((i % 8) + Math.floor(i / 8)) % 2 === 0;
            const picks = origin === i || (target && plan?.at(-1) === i);
            const water =
              (id === "jungle" && d.water.includes(i)) ||
              (id === "breakthrough" &&
                Math.floor(i / 7) === 3 &&
                !d.gates.includes(i % 7)) ||
              (id === "isolation" && t === -2);
            const row =
              id === "jungle" || id === "breakthrough" ? Math.floor(i / w) : 0;
            const tile = [
              "tb-tile",
              halo.includes(i) ? "scope" : "",
              shade.includes(i) ? "eclipse" : "",
              own ? "can" : "",
              t < 0 ? "free" : "",
              picks ? "chosen" : "",
              target ? "target" : "",
              hilite ? "prism" : "",
              isPair ? "cream" : "",
              water ? "water" : "",
              d.spot === i || d.first === i ? "recent" : "",
              row === 3 && id === "breakthrough" && !water ? "wood" : "",
              id === "capturego" && options.some((a) => a[0] === i && a[1])
                ? "catch"
                : "",
            ].join(" ");
            return (
              <button
                data-square={i}
                class={tile}
                aria-label={
                  (w ? spot(i, w) : "塔位 " + (i + 1)) +
                  (target ? " 可到达" : "")
                }
                style={{
                  left: x + "%",
                  top: y + "%",
                  width:
                    (w === 0 ? 12.8 : id === "capturego" ? 15.3 : 100 / w) +
                    "%",
                  height:
                    (h === 0 ? 12.8 : id === "capturego" ? 18.8 : 100 / h) +
                    "%",
                }}
                onClick={() => click(i)}
                disabled={!pending || (!own && !target)}
              >
                {id === "isolation" && !water && (
                  <svg class="t57-isle" viewBox="0 0 60 60">
                    <path
                      d="M6 30L15 20L27 19L34 10L48 14L55 30L47 46L18 49L5 41Z"
                      fill="#43864d"
                    />
                    <path
                      d="M8 29L17 21L31 20L35 14L45 17L50 29L44 37L14 39Z"
                      fill="#86b554"
                    />
                    {i % 3 === 0 && (
                      <path
                        d="M26 40L31 19M31 19Q15 0 9 18L26 21Q13 19 15 33L30 24L47 33Q48 23 37 20L52 19Q40 5 31 19"
                        stroke="#397143"
                        stroke-width="3"
                        fill="#307f4b"
                      />
                    )}
                    {(d.stage === 2 || (d.anchor >= 0 && own)) && (
                      <path
                        d="M6 29L30 35L21 21L39 27L34 9M28 34L33 41L30 51"
                        stroke={picks ? "#c62a22" : "#704c2e"}
                        stroke-width={picks ? 5 : 2.5}
                        fill="none"
                      />
                    )}
                  </svg>
                )}
                {id === "isolation" && water && (
                  <svg class="wake" viewBox="0 0 60 60">
                    <path
                      d="M4 35Q12 28 20 35T36 35T52 35M13 42Q21 35 29 42T45 42"
                      stroke="#a0f5db"
                      stroke-width="2"
                      fill="none"
                    />
                    <path fill="#08677c" d="M19 30L33 10L41 30Z" />
                  </svg>
                )}
                {id === "jungle" && !water && (
                  <svg class="grass" viewBox="0 0 60 60">
                    <path
                      fill={i % 3 ? "#5b9841" : "#699644"}
                      d="M3 52L6 40L12 50L16 45L19 52ZM37 9L42 13L47 4L48 12L55 9L49 18H41Z"
                    />
                    {i % 2 === 0 && (
                      <g fill="#fff9b8">
                        <circle cx="8" cy="13" r="2" />
                        <circle cx="12" cy="8" r="2" />
                        <circle cx="16" cy="13" r="2" />
                      </g>
                    )}
                  </svg>
                )}
                {id === "breakthrough" && row !== 3 && (
                  <svg class="snow" viewBox="0 0 60 60">
                    <path
                      d={
                        i % 2
                          ? "M1 23L12 13L20 15L23 8M36 59L42 46L54 40L57 36"
                          : "M2 43L10 48L14 43L25 53L33 59M48 1L49 10L59 17"
                      }
                      fill="none"
                      stroke="#6392aa"
                      stroke-width="1.6"
                    />
                  </svg>
                )}
                {id === "checkers" && isPair && (
                  <svg viewBox="0 0 48 48" class="engrave">
                    <path
                      stroke="#995c28"
                      opacity=".52"
                      fill="none"
                      d="M2 2H46V46H2ZM24 12L36 24L24 36L12 24ZM24 18L30 24L24 30L18 24Z"
                    />
                  </svg>
                )}
                {id === "reversi" && [0, 7, 56, 63].includes(i) && (
                  <span class="shard">✧</span>
                )}
                <Token id={id} t={t} i={i} d={d} />
                {id === "fadettt" && t >= 0 && (
                  <span class="age">
                    {1 +
                      d.age.filter(
                        (age: number, j: number) =>
                          d.board[j] === t && age < d.age[i],
                      ).length}
                  </span>
                )}
                {id === "fadettt" &&
                  t < 0 &&
                  (d.stage === 2 || (d.stage === 0 ? rA : rB).includes(i)) && (
                    <span class="orbit">↻</span>
                  )}
              </button>
            );
          })}
        </div>
      </div>
      {id === "darkchess" && (
        <div class="tb-armies">
          {char.map((text, i) => (
            <div>
              <b>
                {(i < 3 ? 3 : 2) -
                  d.captured.filter((x: number) => x === i).length}
              </b>
              <strong>{text}</strong>
              <b>
                {(i < 3 ? 3 : 2) -
                  d.captured.filter((x: number) => x === i + 6).length}
              </b>
            </div>
          ))}
        </div>
      )}
      {id === "connect6" && (
        <div class="starmap-legend">
          <b>
            {
              ["＋ 横竖", "× 斜线", "▣ 近距"][
                starStage(d.n + (d.first < 0 && plan ? 1 : 0))
              ]
            }
          </b>
          <span>亮圈可落次星</span>
          <em>暗影 {d.shadow.length || shade.length}</em>
        </div>
      )}
      {id === "morris" && move && pending && (
        <div class="tb-routes">
          {options
            .filter((a) => a[0] >= 24)
            .map((a) => (
              <button
                class={a === plan ? "hot" : ""}
                onClick={() => {
                  select(-1);
                  choose(a);
                }}
              >
                {describe(a)}
              </button>
            ))}
        </div>
      )}
      {showRoutes && (
        <div class="tb-routes">
          {routes.map((a, i) => (
            <button
              class={a === plan ? "hot" : ""}
              data-choice={i}
              onClick={() => choose(a)}
            >
              {id === "reversi" ? ray(a) + " " : ""}
              {describe(a)}
            </button>
          ))}
        </div>
      )}
      <div class="tb-bottom">
        <div>
          {id === "reversi" && (seat ? "我执白 · " : "我执黑 · ")}
          {hint}
        </div>
        {pending && (
          <button
            class="tb-primary"
            data-fire
            disabled={!plan}
            onClick={() => plan && go(plan)}
          >
            {plan
              ? describe(plan) + " ✓"
              : origin >= 0
                ? "选落点"
                : move
                  ? "先选棋子"
                  : "选一格"}
          </button>
        )}
      </div>
      {d.last && <div class="tb-guide">{tip}</div>}
    </>
  );
}
