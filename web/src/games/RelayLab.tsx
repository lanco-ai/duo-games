import { useState } from "preact/hooks";
import type { MiniView, Block } from "../../../shared/mini/kit";
import "./relay-lab.css";
type Props = {
  v: MiniView;
  act: (cmd: string, p?: any) => Promise<void>;
  off: boolean;
};
export function Patchwork({ v, act, off }: Props) {
  const { round, clues, ink, axis } = v.weave!,
    n = round + 5,
    [cross, set] = useState(false);
  const head = (line: number) => {
    const { target, fit } = clues[line],
      own = Number(line >= n) === axis;
    return (
      <button
        class={"hem " + (fit ? "done " : "") + (own ? "own" : "")}
        disabled={
          off ||
          !fit ||
          !own ||
          !ink.some(
            (t, i) =>
              !t &&
              (line < n ? i % n === line : Math.floor(i / n) === line - n),
          )
        }
        onClick={() => act("seal", { i: line, r: round })}
      >
        {target}
      </button>
    );
  };
  return (
    <section class="patchwork">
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
              class={"stitch c" + t}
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
                  <path
                    d="M6 6L34 34M6 34L34 6"
                    fill="none"
                    stroke="currentColor"
                    stroke-linecap="round"
                    stroke-width="9"
                  />
                  <path
                    d="M5 32L32 5M6 5L15 14M26 25L34 33"
                    fill="none"
                    stroke="#fff"
                    opacity=".56"
                    stroke-width="2"
                  />
                </svg>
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
      <small>
        绿底表示匹配。点{axis ? "左侧" : "上方"}带金边的绿格，标出本
        {axis ? "行" : "列"}剩余空格。另一边交给搭档。
      </small>
    </section>
  );
}
export function Switchboard({ v, act, off }: Props) {
  const { defuser, module, advise, strikes } = v.panel!,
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
      {defuser && grid ? (
        <>
          <div class="harness">
            {grid.cells.map((c, i) => (
              <button
                aria-pressed={choice === i}
                disabled={off || !c.on}
                onClick={() => choose(i)}
              >
                <strong>{c.t?.split(" ✂")[0]}</strong>
                <svg viewBox="0 0 180 44">
                  <defs>
                    <linearGradient id={"ins" + i} x2="0" y2="1">
                      <stop stop-color="#fff" />
                      <stop offset=".42" stop-color={c.bg} />
                      <stop offset="1" stop-color="#11193c" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M8 20C52 64 109 -22 172 23"
                    fill="none"
                    stroke="#060c1d"
                    stroke-width="16"
                  />
                  <path
                    d="M8 20C52 64 109 -22 172 23"
                    fill="none"
                    stroke={"url(#ins" + i + ")"}
                    stroke-width="12"
                    stroke-dasharray={!c.dim ? "none" : "76 32 105"}
                  />
                  {[2, 160].map((x) => (
                    <g>
                      <rect
                        x={x}
                        y="10"
                        rx="4"
                        width="18"
                        height="25"
                        fill="#9cbbcd"
                        stroke="#081828"
                      />
                      <path
                        d={"M" + (x + 4) + " 20h10"}
                        stroke="#1b3849"
                        stroke-width="3"
                      />
                    </g>
                  ))}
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
