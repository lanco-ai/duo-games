import { useRef, useState } from "preact/hooks";
import type { Action, RoomView, Seat } from "../../../shared/protocol";
import type { GameMeta } from "../../../shared/catalog";
import { goals } from "../../../shared/postcard";
import { artwork, keepsake } from "./album";
import ResultDetails from "./ResultDetails";
import Expedition from "./Expedition";
import "./finale.css";

type Props = {
  game: GameMeta;
  room: RoomView;
  seat: Seat;
  busy: boolean;
  offline: boolean;
  shared: boolean;
  send: (action: Action) => Promise<boolean>;
  onChat: (text: string) => void;
  onJournal: () => void;
  onSave: (image: string) => void;
};

const paths = {
  again: "M3 10a9 9 0 1 1 1.8 7M3 4v6h6",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  save: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  book: "M12 6Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 2v14",
  more: "m6 9 6 6 6-6",
};
function Glyph({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Medal({ kind }: { kind: "heart" | "cup" | "moon" | "equal" }) {
  return (
    <svg class="album-seal" viewBox="0 0 100 92" aria-hidden="true">
      <defs>
        <linearGradient id="enamel" x2=".3" y2="1">
          <stop stop-color="#fff9c6" />
          <stop offset=".38" stop-color="#f9c65e" />
          <stop offset="1" stop-color="#c6802f" />
        </linearGradient>
      </defs>
      <path
        fill="var(--accent)"
        d="M29 38 8 77l17-3 6 15 19-39 19 39 6-15 17 3-21-39z"
      />
      <path
        d="m19 70 16-29m46 29L65 41"
        fill="none"
        stroke="#fff3bb"
        stroke-width="2"
      />
      <circle
        cx="50"
        cy="39"
        r="36"
        fill="url(#enamel)"
        stroke="#ffedb1"
        stroke-width="2"
      />
      <circle
        cx="50"
        cy="39"
        r="29"
        fill="var(--accent)"
        stroke="#be7825"
        stroke-width="2"
      />
      <circle
        cx="50"
        cy="39"
        r="25"
        fill="none"
        stroke="#ffedb1"
        stroke-dasharray="1.5 4"
      />
      <path
        fill="url(#enamel)"
        stroke="#fff3b6"
        stroke-width="1.2"
        stroke-linejoin="round"
        d={
          kind === "equal"
            ? "M36 30h28v6H36z M36 42h28v6H36z"
            : kind === "heart"
              ? "M50 55 34 39C23 24 43 17 50 30 57 17 77 24 66 39Z"
              : kind === "moon"
                ? "M59 22a18 18 0 1 0 8 25Q42 48 59 22M39 21l3 6 6 3-6 2-3 6-2-6-6-2 6-3z"
                : "M38 23h24v6h8q0 15-12 15l-5 4v5h8v4H39v-4h8v-5l-5-4Q30 44 30 29h8zm0 10h-4q1 6 6 7zm24 0-2 7q5-1 6-7z"
        }
      />
      <path
        fill="#fffbe4"
        d="m17 5 2 7 7 2-7 2-2 7-2-7-7-2 7-2zM84 42l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
      />
    </svg>
  );
}

// Counts like the number of captured hearts or total maze stars aren't ratings.
function Rating({ stars }: { stars: number }) {
  return (
    <span class="album-stars" aria-label={stars + " 星，共 3 星"}>
      {[0, 1, 2].map((i) => (
        <span class={i < stars ? "lit" : "empty"}>{i < stars ? "★" : ""}</span>
      ))}
    </span>
  );
}

export default function Finale({
  game,
  room,
  busy,
  seat,
  offline,
  shared,
  send,
  onChat,
  onJournal,
  onSave,
}: Props) {
  const result = room.result!,
    { primary, stats } = result;
  const art = artwork(game.id, result, seat, shared);
  const photo = useRef<HTMLImageElement>(null);
  const [loaded, ready] = useState(false);
  const [failed, fail] = useState(false);
  const other = (1 - seat) as Seat;
  const names = room.profiles.map((p) => p?.nickname || "搭档");
  const won = stats.winner === 0 || stats.winner === 1;
  const onlyStars = /^★+$/.test(primary.value);
  const many = primary.value.replace(/\s/g, "").length;
  const series = room.series;
  const caption =
    game.name === primary.label ? art.label : game.name + " · " + art.label;
  const highlights = result.highlights.map((line, i) => {
    if (game.id === "m-snake" && i === 0)
      return line.replace(/^比分 /, "蛇身长度 ");
    if (game.id === "m-blockduo" && i === 1) return line + "，按总分判胜";
    if (art.stars && (game.id === "spot-difference" || game.id === "survival"))
      return line.replace(/ · ★+$/, "").replaceAll("{name}", "TA");
    return line.replaceAll("{name}", "TA");
  });
  function memory() {
    if (!photo.current || !loaded) return;
    onSave(keepsake(photo.current, game.name, result, names, art));
  }
  return (
    <main
      class="result-page"
      data-ending={art.outcome}
      data-game={game.id}
      style={{ "--accent": art.color }}
    >
      <div class="album-sky" aria-hidden="true" />
      <article class="result-card">
        <div class="album-postcard">
          <div class="album-art">
            <img
              ref={photo}
              class={loaded ? "painted" : ""}
              alt={game.name + " · " + art.label}
              src={art.src}
              onLoad={() => ready(true)}
              onError={() => fail(true)}
            />

            <span class="album-caption">{caption}</span>
          </div>
          <div class="album-players">
            {names.map((name, i) => (
              <div class={won && stats.winner === i ? "laureate" : ""}>
                <i style={{ background: room.profiles[i]?.color }} />
                <span>{name}</span>
                {!shared && seat === i && <small>我</small>}
              </div>
            ))}
            <Medal
              kind={
                art.missed
                  ? "moon"
                  : art.outcome === "draw"
                    ? "equal"
                    : art.outcome === "win"
                      ? "cup"
                      : "heart"
              }
            />
          </div>
          <div class="album-title" role="status">
            <h2>{primary.label}</h2>
            <h1
              class={many > 10 ? "story-title" : many > 5 ? "line-title" : ""}
            >
              {onlyStars && art.stars !== null ? (
                <Rating stars={art.stars} />
              ) : many > 9 && primary.value.includes(" · ") ? (
                primary.value.split(" · ").map((part, i) => (
                  <>
                    {i > 0 && " · "}
                    <span class="phrase">{part}</span>
                  </>
                ))
              ) : (
                primary.value
              )}
            </h1>
            {!onlyStars && art.stars !== null && <Rating stars={art.stars} />}
          </div>
          <div class="result-highlight">
            {game.id === "talk-cards" && (
              <p>收藏了 {stats.favorites || 0} 张卡片</p>
            )}
            {highlights.map((h, i) => (
              <p key={i}>
                {h}
                {game.id === "know-me" && (
                  <button disabled={offline} onClick={() => onChat(h)}>
                    聊聊这题
                  </button>
                )}
              </p>
            ))}
          </div>
        </div>
        <div class="album-actions">
          <div class="result-buttons">
            <button
              disabled={offline || busy || room.rematch[seat]}
              onClick={() => void send({ type: "rematch" })}
            >
              <Glyph name="again" />
              {room.rematch[seat] ? "等 TA 确认…" : "再来一局"}
            </button>
            <button
              disabled={offline || busy}
              onClick={() => void send({ type: "lobby" })}
            >
              <Glyph name="grid" />
              换个游戏
            </button>
          </div>
          {(offline || room.rematch[other]) && (
            <p class="rematch-note" role="status">
              {offline ? "正在重连，连上后就能继续" : "TA 已经准备好再来一局啦"}
            </p>
          )}
          <div class="result-links">
            <button onClick={memory} disabled={!loaded}>
              <Glyph name="save" />
              {failed ? "图片未加载" : "保存图片 ↗"}
            </button>
            <button
              onClick={onJournal}
              aria-label={
                game.id === "talk-cards" ? "📖 看看写下的回答" : undefined
              }
            >
              <Glyph name="book" />
              {game.id === "talk-cards" ? "看看写下的回答" : "我们的问答本"}
            </button>
          </div>
          <ResultDetails game={game.id} stats={stats} />
          {!!stats.postmark && (
            <div class="album-progress">
              <details>
                <summary>
                  <span class="album-mark">{stats.challenge ? "★" : "✦"}</span>
                  <b>
                    {stats.challenge
                      ? "挑战达成"
                      : stats.newStamp
                        ? "收获新印章"
                        : "本局足迹"}
                  </b>
                  {series && (
                    <span>
                      {series.rounds === 3 || Math.max(...series.wins) >= 2
                        ? "这组结束啦"
                        : "第 " + series.rounds + " / 3 局"}{" "}
                      · 金章 {series.stars}
                    </span>
                  )}
                  <Glyph name="more" />
                </summary>
                <div class="album-record">
                  <p>
                    {stats.challenge ? "已完成" : "挑战目标"}　
                    {goals[game.id]?.[0]}
                  </p>
                  {series && series.wins.some(Boolean) && (
                    <p>
                      本组胜局　{shared ? names[seat] : "你"}{" "}
                      {series.wins[seat]} ∶ {series.wins[other]}{" "}
                      {shared ? names[other] : "TA"}
                    </p>
                  )}
                </div>
              </details>
              <Expedition
                mode="result"
                game={game}
                room={room}
                shared={shared}
                disabled={busy || offline}
                go={(id) =>
                  void send({
                    type: "nextStop",
                    gameId: id,
                    endedAt: result.endedAt!,
                  })
                }
              />
            </div>
          )}
        </div>
      </article>
    </main>
  );
}
