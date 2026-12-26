import { useState } from "preact/hooks";
import type { MiniView, Block } from "../../../shared/mini/kit";
import "./relay-lab.css";
type Props = {
  v: MiniView;
  act: (cmd: string, p?: any) => Promise<void>;
  off: boolean;
};
export function Patchwork({ v, act, off }: Props) {
  const { round, clues, ink, axis, focus, reveal } = v.weave!,
    n = round + 5,
    [cross, set] = useState(false),
    [aim, setAim] = useState(false);
  const head = (line: number) => {
    const { target, fit } = clues[line],
      own = Number(line >= n) === axis;
    return (
      <button
        class={"hem " + (fit ? "done " : "") + (own ? "own" : "")}
        disabled={
          off ||
          !own ||
          (!aim &&
            (!fit ||
              !ink.some(
                (t, i) =>
                  !t &&
                  (line < n ? i % n === line : Math.floor(i / n) === line - n),
              )))
        }
        onClick={() => {
          if (aim) {
            setAim(false);
            void act("focus", { i: line % n, r: round });
          } else void act("seal", { i: line, r: round });
        }}
      >
        {target}
      </button>
    );
  };
  return (
    <section class="patchwork" data-dusk={round}>
      <div class="loom-row">
        {clues.slice(0, n).map((c, i) => (
          <i class={c.fit ? "done" : ""} />
        ))}
      </div>
      <header>
        <b>
          {["晨雾", "暮色", "星河"][round]}挂毯　{round + 1}/3
        </b>
        <span>
          {clues.filter((c) => c.fit).length} / {2 * n} 条吻合
        </span>
      </header>
      <div
        class="tapestry"
        style={{ gridTemplateColumns: "1.16fr repeat(" + n + ",1fr)" }}
      >
        <b>
          {n}×{n}
        </b>
        {clues.slice(0, n).map((_, i) => head(i))}
        {clues.slice(n).map((_, y) => [
          head(n + y),
          ...ink.slice(y * n, y * n + n).map((t, x) => (
            <button
              aria-label={y + 1 + "行" + (x + 1) + "列"}
              class={
                "stitch c" +
                t +
                (focus[0] === x || focus[1] === y ? " spot" : "") +
                (Math.floor(reveal / 2) === y * n + x ? " center" : "")
              }
              disabled={off || (cross && t > 0)}
              onClick={() =>
                act(cross ? "cross" : "fill", {
                  i: (y + 1) * (n + 1) + x + 1,
                  prev: t,
                  r: round,
                })
              }
            >
              {t === -1 ? (
                "×"
              ) : t > 0 ? (
                <svg viewBox="0 0 40 40">
                  <path d="M20 1L39 20 20 39 1 20Z" fill="currentColor" />
                  {[0, 90, 180, 270].map((a) => (
                    <path
                      d="M20 20Q4 9 20 5Q34 8 20 20"
                      fill="#fff8dd"
                      transform={"rotate(" + a + " 20 20)"}
                    />
                  ))}
                  <circle cx="20" cy="20" r="5" fill="#ffbd52" />
                </svg>
              ) : Math.floor(reveal / 2) === y * n + x ? (
                reveal % 2 ? (
                  "◆"
                ) : (
                  "×"
                )
              ) : (
                ""
              )}
            </button>
          )),
        ])}
      </div>
      <footer>
        {["落针 / 拆线", "标记空格 ×"].map((t, i) => (
          <button aria-pressed={cross === !!i} onClick={() => set(!!i)}>
            {t}
          </button>
        ))}
      </footer>
      {reveal < 0 ? (
        <button
          class="loom-pick"
          aria-pressed={aim}
          disabled={off}
          onClick={() => setAim(!aim)}
        >
          {aim
            ? "点金边数字指定一" + (axis ? "行" : "列")
            : focus[axis] >= 0
              ? "已定位 · 等 TA 选另一轴"
              : (focus[1 - axis] >= 0 ? "TA 已定位 · " : "") +
                "合力照格 · 选" +
                (axis ? "行" : "列") +
                " ×1"}
        </button>
      ) : (
        <b>
          交点 {focus[1] + 1} 行 {focus[0] + 1} 列 ·{" "}
          {reveal % 2 ? "需要落针" : "留空"}
        </b>
      )}
      <small>
        绿底表示匹配。点{axis ? "左侧" : "上方"}带金边的绿格，标出本
        {axis ? "行" : "列"}剩余空格。另一边交给搭档。
      </small>
    </section>
  );
}
export function Switchboard({ v, act, off }: Props) {
  const { defuser, module, advise, strikes, sample } = v.panel!,
    [choice, choose] = useState(-1),
    [page, turn] = useState(0);
  const grid = v.blocks.find(
    (b): b is Extract<Block, { b: "grid" }> => b.b === "grid",
  );
  const pages = v.blocks.filter(
    (b): b is Extract<Block, { b: "log" }> => b.b === "log" && !!b.title,
  );
  const msg = advise < 0 ? "待传号" : "指令 0" + (advise + 1);
  return (
    <section class="switchboard">
      <header>
        <span>
          0{module + 1} / 03　{defuser ? "剪线台" : "译码本"}
        </span>
        <b>
          {"●".repeat(strikes)}
          {"○".repeat(3 - strikes)}　{msg}
        </b>
      </header>
      <div class="relay-screen">
        <svg viewBox="0 0 280 52" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <path d={"M" + i * 13 + " 0v52"} stroke="#71dbc733" />
          ))}
          <path
            d="M0 26H46L54 16 62 41 76 6 86 26H102L108 16 116 38 122 26H193L199 12 207 41 213 22 222 26H280"
            fill="none"
            stroke={strikes ? "#ff7961" : "#7af8cc"}
            stroke-width="2"
          />
        </svg>
        <b>{sample ? "取样 · " + sample : "单次取样通道"}</b>
      </div>
      {defuser && grid ? (
        <>
          <div class="harness">
            {grid.cells.map((c, i) => (
              <button
                aria-pressed={choice === i}
                disabled={off || !!c.dim}
                onClick={() => choose(i)}
              >
                <strong>{c.t?.split(" ✂")[0]}</strong>
                <svg viewBox="0 0 50 166" aria-hidden="true">
                  {[7, 139].map((y) => (
                    <g>
                      <rect
                        x="8"
                        y={y}
                        width="34"
                        height="20"
                        rx="4"
                        fill="#8a9dae"
                        stroke="#151926"
                        stroke-width="3"
                      />
                      <circle cx="25" cy={y + 10} r="6" fill="#273c4b" />
                      <path
                        d={"M21 " + (y + 10) + "h8"}
                        stroke="#e4f1ea"
                        stroke-width="2"
                      />
                    </g>
                  ))}
                  {[18, 12, 3].map((w, j) => (
                    <path
                      d={
                        i % 2
                          ? "M25 25C-15 68 64 98 25 141"
                          : "M25 25C64 68 -15 98 25 141"
                      }
                      stroke={j === 0 ? "#0d1324" : j === 1 ? c.bg : "#fff5"}
                      stroke-width={w}
                      stroke-dasharray={c.dim ? "55 28 90" : undefined}
                      fill="none"
                      stroke-linecap="round"
                    />
                  ))}
                  {choice === i && !c.dim && (
                    <path
                      d="M8 81h34"
                      stroke="white"
                      stroke-width="4"
                      stroke-dasharray="5 3"
                    />
                  )}
                </svg>
                <i>
                  {c.dim
                    ? "断"
                    : advise === i
                      ? "★"
                      : choice === i
                        ? "◀"
                        : "○"}
                </i>
              </button>
            ))}
          </div>
          {!sample && (
            <button
              class="wire-sample"
              disabled={off || choice < 0 || !!grid.cells[choice]?.dim}
              onClick={() => act("sample", { i: choice, module })}
            >
              把所选线的编号和颜色发给 TA
            </button>
          )}
          <button
            class="isolate"
            disabled={
              off ||
              choice < 0 ||
              !grid.cells[choice]?.on ||
              (module === 2 && advise !== choice)
            }
            onClick={() => {
              void act("cut", { i: choice, module });
              choose(-1);
            }}
          >
            {module === 2 && advise !== choice
              ? "等译码员发来同号指令"
              : choice < 0
                ? "先选线，再剪断"
                : "剪断第 " + (choice + 1) + " 根线"}
          </button>
        </>
      ) : (
        <>
          <nav>
            {pages.map((p, i) => (
              <button
                aria-pressed={page === i}
                onClick={() => {
                  turn(i);
                  choose(-1);
                }}
              >
                {i + 3} 根
              </button>
            ))}
          </nav>
          <div class="decode">
            <small>按顺序找第一条符合的条件</small>
            {pages[page]?.lines.map((t, i) => (
              <button aria-pressed={choice === i} onClick={() => choose(i)}>
                {i + 1}　{t}
              </button>
            ))}
          </div>
          <b>发送建议线号</b>
          <footer>
            {Array.from({ length: page + 3 }, (_, i) => (
              <button
                disabled={off}
                aria-pressed={advise === i}
                onClick={() => act("advise", { i, module })}
              >
                {i + 1}
              </button>
            ))}
          </footer>
        </>
      )}
      <small>
        {module === 2 ? "终局需建议与选线一致。" : "拆完立即换岗。"}
        {v.blocks.map((b) => (b.b === "log" && !b.title ? b.lines[0] : null))}
      </small>
    </section>
  );
}
