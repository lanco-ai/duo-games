// 大厅里的“棋桌”：异步潮汐棋的入口和棋盘浮层。
// 打开棋盘时每 8 秒告诉服务器“我在看”，两人都在看时可以切到实时。
import { useEffect, useRef, useState } from "preact/hooks";
import { Modal } from "./common";
import { api, roomStorageKey } from "../api";
import { sessionStore } from "../storage";
import type { Transport } from "../net/transport";
import type { Profile, Seat } from "../../../shared/protocol";
import { TideBoard } from "../games/Tide";
import horizon from "../assets/folio/horizon.webp";
import { DecorArt, ItemArt } from "../art/island";
import { DECOR, type Item } from "../../../shared/island/rules";
import "../games/tide.css";

export function TideTable(p: {
  sameDevice?: boolean;
  code: string;
  token: string;
  seat: Seat;
  profiles: [Profile | null, Profile | null];
  transport?: Transport;
  now: number;
}) {
  const [m, setM] = useState<any>(undefined),
    [open, setOpen] = useState(location.hash === "#tide"),
    [ending, setEnding] = useState(false),
    [loadingFailed, setLoadingFailed] = useState(false),
    [starting, setStarting] = useState(false),
    newPending = useRef(false),
    reads = useRef(0),
    [error, setError] = useState("");
  const me = p.seat,
    other = (1 - me) as Seat,
    partner = p.profiles[other]?.nickname || "TA";
  // A slow initial lookup must not replace a board just opened by either player.
  function receive(match: any) {
    reads.current++;
    setLoadingFailed(false);
    setM(match);
  }
  async function load() {
    const id = ++reads.current;
    try {
      const r = await api(
        "rooms/" + p.code + "/tide",
        "GET",
        undefined,
        p.token,
      );
      if (id === reads.current) receive(r.match);
    } catch {
      if (id === reads.current) setLoadingFailed(true);
    }
  }
  /** 发一个操作；失败时说明原因，再拉一次真实状态（不清掉提示） */
  const call = async (body?: object) => {
    if (!body) return void load();
    const before = reads.current;
    try {
      const r = await api("rooms/" + p.code + "/tide", "POST", body, p.token);
      setError("");
      // A room event can already have delivered the next turn while our
      // earlier move is still in flight. Reconcile with the latest board.
      if (before === reads.current) receive(r.match);
      else await load();
      return true;
    } catch (e) {
      const msg = (e as Error).message;
      setError(
        e instanceof TypeError || msg.includes("连接")
          ? "连不上服务器，等一下再试"
          : msg,
      );
      void load();
      return false;
    }
  };
  async function startMatch() {
    if (p.sameDevice || newPending.current || (m && !m.finished)) return;
    newPending.current = true;
    setStarting(true);
    setError("");
    try {
      await call({ cmd: "new" });
    } finally {
      setStarting(false);
      newPending.current = false;
    }
  }
  useEffect(() => {
    void call();
  }, [p.code, p.token]);
  // 对方也能开新局。上一局的结束确认不可带到新棋桌。
  useEffect(() => {
    setEnding(false);
  }, [m?.id]);
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), 2600);
    return () => clearTimeout(t);
  }, [error]);
  useEffect(
    () =>
      p.transport?.subscribe((msg) => {
        if (msg.t === "extra" && msg.event.kind === "tide") void call();
      }),
    [p.transport],
  );
  useEffect(() => {
    const sync = () => setOpen(location.hash === "#tide");
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);
  // 看着棋盘时的心跳
  useEffect(() => {
    if (p.sameDevice || !open || !m?.id || m.finished) return;
    const key = roomStorageKey("tideVisit." + p.code + "." + me);
    let visit = 0;
    const watch = async (on: boolean) => {
      if (on && !visit) {
        // A fresh visit must sort after this tab's previous one, including
        // a fast reload or a clock correction when reconnecting.
        const last = Number(sessionStore.getItem(key));
        const now = Math.floor(p.transport?.now() || Date.now());
        visit = Number.isSafeInteger(last + 1) ? Math.max(now, last + 1) : now;
        sessionStore.setItem(key, String(visit));
      }
      if (!visit) return;
      const currentVisit = visit;
      if (!on) visit = 0;
      const id = reads.current;
      try {
        const r = await api(
          "rooms/" + p.code + "/tide",
          "POST",
          { cmd: "watch", on, visit: currentVisit },
          p.token,
          // WebKit can already be unloading when visibility changes.
          // Let the small "left the board" notice reach the other seat.
          { keepalive: !on },
        );
        if (visit === currentVisit && id === reads.current) receive(r.match);
      } catch {
        // The next heartbeat will retry.
      }
    };
    const beat = () => void watch(!document.hidden);
    beat();
    const timer = setInterval(beat, 8000);
    document.addEventListener("visibilitychange", beat);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
      void watch(false);
    };
  }, [open, p.code, p.token, me, p.sameDevice, m?.id, m?.finished]);

  function show(on: boolean) {
    setOpen(on);
    setEnding(false);
    setError("");
    if (on && location.hash !== "#tide") history.pushState(null, "", "#tide");
    else if (!on && location.hash === "#tide")
      history.replaceState(null, "", location.pathname + location.search);
  }

  if (m === undefined && !loadingFailed && !open) return null;
  const mine = m && !m.finished && !m.pick;
  return (
    <>
      <button
        class={"tide-entry" + (mine ? " yours" : "")}
        onClick={() => show(true)}
      >
        <img class="tide-entry-icon" src={horizon} alt="" />
        <span class="tide-entry-text">
          <b>潮汐棋</b>
          <small>
            {m === undefined
              ? loadingFailed
                ? "重新连接棋桌"
                : "正在找棋桌…"
              : !m
                ? p.sameDevice
                  ? "需要两台设备"
                  : "开一局慢棋"
                : m.finished
                  ? `上一局 ${m.scores[me]} : ${m.scores[other]}`
                  : `${m.turn + 1}/12 · ${mine ? "轮到你" : "等 " + partner}`}
          </small>
        </span>
        {m && !m.finished && (
          <span class="tide-entry-score">
            {m.scores[me]} : {m.scores[other]}
          </span>
        )}
        <svg
          class="tide-entry-chevron"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M7 4L13 10L7 16"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      {open && !m && (
        <Modal
          title="潮汐棋"
          cover={{ src: horizon }}
          close={() => show(false)}
          footer={
            <>
              {error && <p role="alert">{error}</p>}
              {p.sameDevice ? (
                <button class="primary wide" onClick={() => show(false)}>
                  回到大厅
                </button>
              ) : m === undefined ? (
                <button
                  class="primary wide"
                  disabled={!loadingFailed}
                  onClick={() => void load()}
                >
                  {loadingFailed ? "重新连接棋桌" : "正在找棋桌…"}
                </button>
              ) : (
                <button
                  class="primary wide"
                  disabled={starting}
                  onClick={startMatch}
                >
                  {starting ? "正在准备棋盘…" : "开一局慢棋"}
                </button>
              )}
            </>
          }
        >
          <header class="game-summary">
            <p class="intro-meta">慢棋　·　12 回合</p>
            <h2>潮汐棋</h2>
            <p class="intro-tagline">
              {p.sameDevice ? "慢棋需要两台设备" : "看潮水涨落，两人各出一张牌"}
            </p>
            <p class="intro-text">
              {p.sameDevice
                ? "双方要分别选牌。这间房在同屏玩，请回首页新建房间，邀请 TA 用另一台设备加入。"
                : "双方出牌后一起结算。你可以先走一步，等 TA 有空再接着下。"}
            </p>
          </header>
          {!p.sameDevice && (
            <p class="tide-packing">
              开局会带上两个人在半途岛做的牌。提前结束时，没用过的牌会放回背包。
            </p>
          )}
        </Modal>
      )}
      {open && m && (
        <div class="tide-overlay" role="dialog" aria-label="潮汐棋">
          {!m.finished && (
            <TideBoard
              d={m}
              seat={me}
              profiles={p.profiles}
              now={p.now}
              disabled={p.sameDevice || m.finished}
              send={(cmd, payload) => call({ cmd, ...payload })}
              runKey={m.id}
              back={() => show(false)}
              note={
                p.sameDevice
                  ? "慢棋需要两台设备，可以结束旧棋局，收回没用过的牌。"
                  : m.turn === 0 && !m.finished && m.brought > 0
                    ? `这盘带了 ${m.brought} 张岛上做的牌`
                    : null
              }
              extra={
                !p.sameDevice &&
                !m.finished &&
                (m.together || m.deadline > 0) && (
                  <button
                    class={"tide-live" + (m.deadline > 0 ? " on" : "")}
                    aria-pressed={m.deadline > 0}
                    onClick={() =>
                      void call({ cmd: "live", on: !(m.deadline > 0) })
                    }
                  >
                    {m.deadline > 0 ? "实时中" : "实时"}
                  </button>
                )
              }
              footer={
                !m.finished &&
                (ending ? (
                  <div class="tide-end-confirm">
                    <button
                      class="tide-chip danger"
                      onClick={() => void call({ cmd: "abandon" })}
                    >
                      确定结束
                    </button>
                    <button class="tide-chip" onClick={() => setEnding(false)}>
                      继续下
                    </button>
                  </div>
                ) : (
                  <button class="tide-end" onClick={() => setEnding(true)}>
                    结束这局
                  </button>
                ))
              }
            />
          )}
          {m.finished && (
            <div class="tide-result" role="status">
              <div class="tide-medal-card">
                <img class="tide-finish-art" src={horizon} alt="" />
                <div class="tide-result-score">
                  <em>你</em> <strong>{m.scores[me]}</strong>
                  <span class="tide-medal" aria-hidden="true">
                    <svg viewBox="0 0 48 48" fill="#fff5d6">
                      <path d="M21 31L5 31L21 9ZM25 31V13Q38 18 43 31Z" />
                      <path d="M5 34H43L36 40H12Z" fill="#e9c789" />
                    </svg>
                  </span>
                  <strong>{m.scores[other]}</strong>
                  <em>{partner}</em>
                </div>
                <div class="tide-result-title">潮汐棋</div>
                <b>
                  {m.ended
                    ? "这局结束了"
                    : m.winner === -1
                      ? "平分秋色"
                      : m.winner === me
                        ? "你赢了"
                        : "对方获胜"}
                </b>
                {m.ended && m.returned > 0 && (
                  <div class="tide-reward">
                    没用上的 {m.returned} 张岛上牌已放回你的背包
                  </div>
                )}
                {m.reward && (
                  <div class="tide-reward">
                    {m.reward.kind === "decor" ? (
                      <>
                        <span class="tide-reward-art">
                          <DecorArt id={m.reward.decor} />
                        </span>
                        <span>
                          得到
                          {DECOR.find((d) => d.id === m.reward.decor)?.name}
                          ，摆在你的岸上了
                        </span>
                      </>
                    ) : (
                      <>
                        <span class="tide-reward-items">
                          {(Object.keys(m.reward.items) as Item[]).map((k) => (
                            <span>
                              <ItemArt item={k} />
                              <b>{m.reward.items[k]}</b>
                            </span>
                          ))}
                        </span>
                        <span>得到一包种子，已放进背包</span>
                      </>
                    )}
                  </div>
                )}
                <div class="tide-result-actions">
                  <button
                    class="tide-go"
                    disabled={p.sameDevice || starting}
                    onClick={startMatch}
                  >
                    {p.sameDevice ? "需两台设备" : "再来一局"}
                  </button>
                  <button
                    class="tide-chip"
                    aria-label="收起棋盘"
                    onClick={() => show(false)}
                  >
                    回到大厅
                  </button>
                </div>
              </div>
            </div>
          )}
          {error && (
            <p class="tide-toast" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </>
  );
}
