import { useState } from "preact/hooks";
import { lazy, Suspense } from "preact/compat";
import { RuleList } from "./rules";
import {
  games,
  gameGroups,
  gameGroup,
  type GameMeta,
} from "../../../shared/catalog";
import { Modal } from "./common";
import { GameIcon } from "../art/ui";
const Trails = lazy(() => import("./Trails"));
export function Catalog({
  pick,
  pair,
  wanted,
  stamps,
  journeys,
  sameDevice,
}: {
  pick: (g: GameMeta) => void;
  pair?: number;
  wanted?: string;
  stamps?: Record<string, number>;
  journeys?: import("../../../shared/quests").Journeys;
  sameDevice?: boolean;
}) {
  const [filter, setFilter] = useState("全部");
  const [query, setQuery] = useState("");
  const [shared, setShared] = useState(false);
  const [showMap, setMap] = useState(false);
  const [fresh, setFresh] = useState(false);
  const list = games.filter(
    (g) =>
      (!shared || g.devices === "both") &&
      (!fresh || !stamps?.[g.id]) &&
      (!query.trim() ||
        [g.name, g.tagline, ...g.tags].join(" ").includes(query.trim())),
  );
  const pool = list.filter(
    (g) =>
      (filter === "全部" || gameGroup(g) === filter) &&
      (!sameDevice || g.devices === "both"),
  );
  const count = games.filter((g) => stamps?.[g.id]).length;
  return (
    <section class="catalog">
      <div class="section-heading">
        <h2 class="wood-sign">挑个游戏，一起玩</h2>
      </div>
      <div class="post-search">
        {stamps && (
          <div class="post-count">
            <b>
              双人邮册 · {count} / {games.length}
            </b>
            <progress max={games.length} value={count} />
            <small title="金章和双人宝石">★ {Object.values(stamps).filter(n=>n===3).length}　◆ {Object.values(journeys||{}).filter(x=>x[2]).length}</small>
          </div>
        )}
        <div class="post-line">
          <input
            type="search"
            placeholder="搜游戏名、玩法或标签"
            aria-label="搜索游戏"
            value={query}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
          <button
            disabled={!pool.length}
            onClick={() => pick(pool[Math.floor(Math.random() * pool.length)])}
          >
            替我挑
          </button>
        </div>
        <div class="post-line">
          <button aria-pressed={shared} onClick={() => setShared(!shared)}>
            一台能玩
          </button>
          {stamps && (
            <button aria-pressed={fresh} onClick={() => setFresh(!fresh)}>
              还没盖章
            </button>
          )}
          <button onClick={() => setMap(true)}>闯关地图</button>
          <small aria-live="polite">
            {
              list.filter((g) => filter === "全部" || gameGroup(g) === filter)
                .length
            }{" "}
            款
          </small>
        </div>
      </div>
      {showMap && (
        <Modal title="双人闯关地图" close={() => setMap(false)}>
          <Suspense fallback={<p>正在展开地图…</p>}>
            <Trails
              marks={stamps || {}}
              visits={journeys || {}}
              sameDevice={sameDevice || shared}
              pick={(g) => {
                setMap(false);
                pick(g);
              }}
            />
          </Suspense>
        </Modal>
      )}
      <div class="filters" aria-label="游戏分类">
        {["全部", ...gameGroups].map((f) => (
          <button
            aria-pressed={filter === f}
            class={f === filter ? "chip active" : "chip"}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      {!list.some((g) => filter === "全部" || gameGroup(g) === filter) && (
        <button
          class="secondary"
          onClick={() => {
            setShared(false);
            setFresh(false);
            setQuery("");
            setFilter("全部");
          }}
        >
          没找到，看看全部
        </button>
      )}
      {gameGroups
        .filter((group) => list.some((g) => gameGroup(g) === group))
        .filter((group) => filter === "全部" || filter === group)
        .map((group) => (
          <section class="catalog-group" aria-label={group + "游戏"}>
            <h3 class="catalog-group-title">{group}</h3>
            <div class="game-grid">
              {list
                .filter((g) => gameGroup(g) === group)
                .map((g) => (
                  <button
                    class={
                      "game-card" +
                      (sameDevice && g.devices !== "both" ? " needs-pair" : "")
                    }
                    onClick={() => pick(g)}
                    aria-label={"了解" + g.name}
                  >
                    <GameIcon id={g.id} />
                    {wanted === g.id && <span class="want-badge">TA 想玩</span>}
                    <span class="game-name">
                      {g.name}
                      {!!stamps?.[g.id] && (
                        <small class="post-mark">
                          {" "}
                          {stamps[g.id] === 3 ? "♥♥" : "♥"}
                        </small>
                      )}
                    </span>
                    <span class="game-tagline">{g.tagline}</span>
                    <span class="device-tag">
                      {g.devices === "both" ? "一台设备也能玩" : "两台设备"}
                    </span>
                    <span class="game-meta">
                      {g.tags.join(" · ")} · {g.duration}
                    </span>
                    <span
                      class={
                        "network-tag " +
                        (g.net === "需稳定网络"
                          ? pair !== undefined && pair <= 250
                            ? ""
                            : "amber"
                          : "")
                      }
                    >
                      <i />
                      {pair !== undefined
                        ? g.net === "需稳定网络" && pair > 250
                          ? "可能会卡"
                          : "网络 ✓"
                        : g.net}
                    </span>
                  </button>
                ))}
            </div>
          </section>
        ))}
    </section>
  );
}
export function GameInfo({
  game,
  close,
  start,
  sameDevice,
}: {
  game: GameMeta;
  close: () => void;
  start: () => void;
  sameDevice?: boolean;
}) {
  // Games marked "pair" only drive one seat per screen; on a shared device
  // the second seat could never move, so they wait for a second device.
  const blocked = sameDevice && game.devices !== "both";
  return (
    <Modal title={game.name} close={close}>
      <div class="intro-art">
        <GameIcon id={game.id} />
        <div>
          <p class="intro-tagline">{game.tagline}</p>
          <p class="intro-meta">
            {game.tags.join(" · ")} · {game.duration}
          </p>
        </div>
      </div>
      {game.intro !== game.tagline && <p class="intro-text">{game.intro}</p>}
      <h3 class="rules-title">怎么玩</h3>
      <RuleList game={game} />
      <p class="muted center">
        {game.devices === "both" ? "一台设备也能玩" : "两台设备"} · 网络：
        {game.net}
      </p>
      {blocked ? (
        <p class="needs-pair-note">
          这款要两台设备各玩各的。等 TA 用自己的手机加入后再一起玩吧。
        </p>
      ) : (
        <button class="go big wide" onClick={start}>
          一起玩这个 ❤
        </button>
      )}
    </Modal>
  );
}
