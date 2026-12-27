import { useEffect, useState } from "preact/hooks";
import type { ComponentType } from "preact";
import "./mini.css";
import "./playtables.css";
import "./compact-boards.css";
import "./puzzle-tables.css";
import "./puzzle-night.css";
import { lazy, Suspense } from "preact/compat";
import { Orchard } from "./Orchard";

import { Reflex } from "./Reflex";
import { Lanterns } from "./Lanterns";
import { SwipeBoard } from "./SwipeBoard";
import { nickname, type GameProps } from "./common";
import type { Block, Cell, MiniView } from "../../../shared/mini/kit";
import type { Seat } from "../../../shared/protocol";
const PuzzleTables = lazy(() =>
  import("./PuzzleTables").then((m) => ({ default: m.PuzzleTables })),
);
const BoardTables = lazy(() =>
  import("./BoardTables").then((m) => ({ default: m.BoardTables })),
);
const Melon = lazy(() => import("./arena/Melon"));
const Tiles = lazy(() => import("./arena/Tiles"));

import type { ArenaProps } from "./arena/util";

/** The 3D campus is large, so it loads only when someone opens it. */
function Campus(props: ArenaProps) {
  const [C, setC] = useState<ComponentType<ArenaProps> | null>(null);
  useEffect(() => {
    void import("./arena/Campus").then((m) => setC(() => m.default));
  }, []);
  return C ? <C {...props} /> : <p class="mini-text">正在搭校园…</p>;
}
const SocialTables = lazy(() =>
  import("./SocialTables").then((m) => ({ default: m.SocialTables })),
);
const StrategyTables = lazy(() =>
  import("./StrategyTables").then((m) => ({ default: m.StrategyTables })),
);
const Workshop = lazy(() => import("./Workshop"));
const ids = (names: string) => new Set(names.split(" ").map((k) => "m-" + k));
const Labs57 = lazy(() => import("./Labs57"));
const labs57 = ids(
  "stack lights slider sudoku whack schulte stroop mathrace pat7 numbomb bulls coins sweeper spot hanzi pixeltrace nonogram 24",
);
const Stories57 = lazy(() => import("./Stories57"));
const stories57 = ids(
  "morra wordchain taboo dateveto compliment campus packing hotpotato",
);
const Tables57 = lazy(() => import("./Tables57"));
const tables57 = ids(
  "liar shutbox fadettt connect6 capturego morris jungle darkchess breakthrough checkers isolation reversi treasure oldmaid gofish auction sevens crazy8",
);
const social = ids(
  "predict never story twentyq madlibs emojiguess rps flowers candy samewave pig meld",
);
const strategy = ids("kalah quarto cattrap blackjack yacht");
const workshop = ids("bomb pipes blockduo arrows wavelength");
// Only public boards where the partner can act during a turn.
const partnerActions = ids("pig sweeper simon hanoi 2048 onestroke");
const ARENAS = { melon: Melon, tiles: Tiles, campus: Campus };

// One screen for every mini game: the rules module describes the board,
// choices and text as blocks, and this component draws them.
export default function MiniStage(p: GameProps) {
  const main = p.view.data.mini as MiniView;
  const shared = !!p.local?.view;
  // On one shared device, whoever's turn it is plays from this screen.
  // When both act at once, the two players take turns holding the phone.
  const [holder, setHolder] = useState<Seat>(p.seat);
  const localSeat = p.local?.seat;
  const [visiting, visit] = useState(false);
  const partner =
    shared && main.turn != null && partnerActions.has(p.view.kind);
  useEffect(() => visit(false), [main.turn, main.round, p.view.run, shared]);
  const actor = main.turn ?? holder;
  const useLocal =
    shared && (partner && visiting ? 1 - actor : actor) === localSeat;
  const seat: Seat = useLocal ? (localSeat as Seat) : p.seat;
  return (
    <Pane
      key={seat}
      p={p}
      seat={seat}
      v={useLocal ? (p.local!.view!.data.mini as MiniView) : main}
      send={useLocal ? p.local!.send : p.send}
      swap={
        partner
          ? () => visit(!visiting)
          : shared && main.turn == null
            ? () => setHolder((1 - seat) as Seat)
            : null
      }
      handed={shared && useLocal}
    />
  );
}

function Pane({
  p,
  seat,
  v,
  send: sendRaw,
  swap,
  handed,
}: {
  p: GameProps;
  seat: Seat;
  v: MiniView;
  send: GameProps["send"];
  swap: (() => void) | null;
  handed: boolean;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setDraft(""), [v.round]);
  const act = async (command: string, payload: any = {}) => {
    if (busy || p.disabled) return;
    setBusy(true);
    try {
      await sendRaw({
        type: "game",
        run: p.view.run,
        command,
        payload: { ...payload, r: v.round },
      });
    } finally {
      setBusy(false);
    }
  };
  const off = p.disabled || busy;
  const me = nickname(p, seat),
    ta = nickname(p, 1 - seat);
  const block = (b: Block, n: number) => {
    switch (b.b) {
      case "text":
        return (
          <p key={n} class={"mini-text " + (b.size || "")}>
            {b.text}
          </p>
        );
      case "grid":
        return (
          <div key={n} class="mini-board-wrap">
            {b.title && <h3 class="mini-title">{b.title}</h3>}
            <div
              class={
                "mini-grid " + (b.shape || "square") + (b.tpl ? " lined" : "")
              }
              style={{
                gridTemplateColumns: b.tpl || `repeat(${b.cols}, 1fr)`,
                gridTemplateRows: b.tpl,
                aspectRatio: b.tpl ? "1" : undefined,
              }}
            >
              {b.cells.map((c: Cell, i) => (
                <button
                  key={i}
                  class={
                    "mini-cell" +
                    (c.k ? " k-" + c.k : "") +
                    (c.s ? " s-" + c.s : "") +
                    (c.hl ? " hl" : "") +
                    (c.dim ? " dim" : "") +
                    (c.on ? " on" : "")
                  }
                  style={c.bg ? { background: c.bg } : undefined}
                  disabled={!c.on || off}
                  aria-label={
                    (c.t ? c.t + " · " : "") + "第 " + (i + 1) + " 格"
                  }
                  onClick={() => void act(b.cmd, { i })}
                >
                  {c.t}
                </button>
              ))}
            </div>
          </div>
        );
      case "choices":
        return (
          <div key={n} class="mini-choices" data-count={b.items.length}>
            {b.title && <h3 class="mini-title">{b.title}</h3>}
            {b.items.map((it) => (
              <button
                class={it.hl ? "picked" : ""}
                disabled={it.on === false || off}
                onClick={() => void act(b.cmd, { v: it.v })}
              >
                {it.t}
              </button>
            ))}
          </div>
        );
      case "input":
        return (
          <form
            key={n}
            class="mini-input"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              void act(b.cmd, { text: draft.trim() });
              setDraft("");
            }}
          >
            <input
              aria-label={b.hint}
              placeholder={b.hint}
              maxLength={b.max}
              inputMode={b.num ? "numeric" : undefined}
              value={draft}
              disabled={off}
              onInput={(e) => setDraft(e.currentTarget.value)}
            />
            <button disabled={off || !draft.trim()}>确定</button>
          </form>
        );
      case "buttons":
        return (
          <div key={n} class="mini-buttons" data-count={b.items.length}>
            {b.items.map((it) => (
              <button
                disabled={it.on === false || off}
                onClick={() => void act(it.cmd, it.p || {})}
              >
                {it.t}
              </button>
            ))}
          </div>
        );
      case "log":
        return b.lines.length ? (
          <div key={n} class="mini-log">
            {b.title && <h3 class="mini-title">{b.title}</h3>}
            {b.lines.map((l) => (
              <p>{l}</p>
            ))}
          </div>
        ) : null;
      case "arena": {
        if (b.kind === "stack") return null;
        const Arena = ARENAS[b.kind];
        return (
          <Arena
            key={b.kind}
            d={
              b.kind === "melon"
                ? { ...b.data, code: p.code, run: p.view.run, seat }
                : b.data
            }
            off={!!p.disabled}
            now={() => p.transport.now()}
            send={(command, payload = {}) =>
              sendRaw({ type: "game", run: p.view.run, command, payload })
            }
          />
        );
      }
      case "pair":
        return (
          <div key={n} class="mini-pair">
            {b.title && <h3 class="mini-title">{b.title}</h3>}
            <p>
              <b>{b.names ? b.names[0] : me}</b>
              {b.left}
            </p>
            <p>
              <b>{b.names ? b.names[1] : ta}</b>
              {b.right}
            </p>
          </div>
        );
    }
  };
  const id = p.view.kind;
  const props = { id, v, seat, off, act, me, ta };
  function content() {
    if (labs57.has(id))
      return <Labs57 {...{ ...props, p, renderBlock: block, now: p.now }} />;
    if (stories57.has(id))
      return <Stories57 {...{ ...props, p, renderBlock: block, now: p.now }} />;
    if (tables57.has(id))
      return <Tables57 {...{ ...props, p, renderBlock: block, now: p.now }} />;
    if (v.snake)
      return (
        <Orchard
          s={v.snake}
          seat={seat}
          off={p.disabled}
          now={p.now}
          step={(d) =>
            void sendRaw({
              type: "game",
              run: p.view.run,
              command: "turn",
              payload: { d },
            })
          }
        />
      );
    if (["m-lock", "m-hanoi", "m-onestroke"].includes(id))
      return <PuzzleTables {...props} />;
    if (id === "m-2048") return <Lanterns {...props} />;
    if (id === "m-mazeduo") return <SwipeBoard {...props} />;
    if (["m-connect4", "m-ultimate", "m-boxes", "m-memory"].includes(id))
      return <BoardTables {...props} />;
    if (["m-quickdraw", "m-stopwatch", "m-tug", "m-simon"].includes(id))
      return <Reflex {...props} now={p.now} />;
    if (social.has(id))
      return <SocialTables {...props}>{v.blocks.map(block)}</SocialTables>;
    if (strategy.has(id))
      return <StrategyTables {...props}>{v.blocks.map(block)}</StrategyTables>;
    if (workshop.has(id))
      return (
        <Workshop {...props} key={id + "-" + v.round} renderBlock={block} />
      );
    return v.blocks.map(block);
  }
  return (
    <section
      class="couple-new-stage mini-stage"
      data-game={id.slice(2)}
      data-testid="mini-stage"
    >
      <header class="couple-bar mini-bar">
        <span class={"mini-me" + (v.turn === seat ? " turn" : "")}>
          <i class={"dot k-" + (seat === 0 ? "a" : "b")} />
          <span class="player-label">{me}</span>
          {v.score && (
            <b key={"me" + v.score[seat]} class="post-score">
              {v.score[seat]}
            </b>
          )}
        </span>
        <small>{v.scoreLabel}</small>
        <span class={"mini-me" + (v.turn === 1 - seat ? " turn" : "")}>
          {v.score && (
            <b key={"ta" + v.score[1 - seat]} class="post-score">
              {v.score[1 - seat]}
            </b>
          )}
          <span class="player-label">{ta}</span>
          <i class={"dot k-" + (seat === 0 ? "b" : "a")} />
        </span>
      </header>
      <p class="mini-status" aria-live="polite">
        {swap ? `（现在是 ${me} 的画面）` : handed ? `（${me} 的回合）` : ""}
        {v.status}
      </p>
      {swap && (
        <div class="mini-buttons">
          <button disabled={off} onClick={swap}>
            {v.turn == null
              ? "把手机交给 "
              : seat === v.turn
                ? "搭档操作 · "
                : "回到回合 · "}
            {ta}
          </button>
        </div>
      )}
      <Suspense fallback={<p class="stage-loading">正在铺好桌面…</p>}>
        {content()}
      </Suspense>
    </section>
  );
}
