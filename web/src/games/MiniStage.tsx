import { useEffect, useState } from "preact/hooks";
import "./mini.css";
import { nickname, type GameProps } from "./common";
import type { Block, Cell, MiniView } from "../../../shared/mini/kit";
import type { Seat } from "../../../shared/protocol";

// One screen for every mini game: the rules module describes the board,
// choices and text as blocks, and this component draws them.
export default function MiniStage(p: GameProps) {
  const main = p.view.data.mini as MiniView;
  // On one shared device, whoever's turn it is plays from this screen.
  const local =
    p.local?.view && main.turn === p.local.seat
      ? {
          seat: p.local.seat,
          view: p.local.view.data.mini as MiniView,
          send: p.local.send,
        }
      : null;
  const seat: Seat = local ? local.seat : p.seat,
    v = local ? local.view : main,
    sendRaw = local ? local.send : p.send;
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setDraft(""), [v.round, p.view.data.moves]);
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
              class={"mini-grid " + (b.shape || "square") + (b.tpl ? " lined" : "")}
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
                  aria-label={c.t ? c.t : "第 " + (i + 1) + " 格"}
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
          <div key={n} class="mini-choices">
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
          <div key={n} class="mini-buttons">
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
      case "pair":
        return (
          <div key={n} class="mini-pair">
            {b.title && <h3 class="mini-title">{b.title}</h3>}
            <p>
              <b>{me}</b>
              {b.left}
            </p>
            <p>
              <b>{ta}</b>
              {b.right}
            </p>
          </div>
        );
    }
  };
  return (
    <section class="couple-new-stage mini-stage" data-testid="mini-stage">
      <header class="couple-bar mini-bar">
        <span class={"mini-me" + (v.turn === seat ? " turn" : "")}>
          <i class={"dot k-" + (seat === 0 ? "a" : "b")} />
          {me}
          {v.score && <b>{v.score[seat]}</b>}
        </span>
        {v.scoreLabel && <small>{v.scoreLabel}</small>}
        <span class={"mini-me" + (v.turn === 1 - seat ? " turn" : "")}>
          {v.score && <b>{v.score[1 - seat]}</b>}
          {ta}
          <i class={"dot k-" + (seat === 0 ? "b" : "a")} />
        </span>
      </header>
      <p class="mini-status" aria-live="polite">
        {local ? `（${me} 的回合）` : ""}
        {v.status}
      </p>
      {v.blocks.map(block)}
    </section>
  );
}
