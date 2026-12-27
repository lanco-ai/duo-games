import { useState, useEffect, useRef } from "preact/hooks";
import { lazy, Suspense } from "preact/compat";
import { RuleList, warmUpRules } from "./rules";
import {
  games,
  gameGroups,
  gameGroup,
  type GameMeta,
} from "../../../shared/catalog";
import { Modal } from "./common";
import { Icon } from "./icons";
import { cover, gamePoster, featured } from "./covers";
const Trails = lazy(() => import("./Trails"));
export function Catalog({
  pick,
  chat,
  pair,
  wanted,
  stamps,
  journeys,
  sameDevice,
}: {
  pick: (g: GameMeta) => void;
  chat?: () => void;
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
  const search = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    warmUpRules();
    const element = search.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      setPinned(entry.boundingClientRect.bottom <= 3),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  function backToSearch() {
    search.current?.scrollIntoView({ block: "start" });
  }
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
  const showcase =
    filter === "全部" && !shared && !fresh && !query.trim() && !sameDevice;
  const count = games.filter((g) => stamps?.[g.id]).length;
  return (
    <section class="catalog">
      <div class="section-heading">
        <h2 class="paper-title">挑个游戏，一起玩</h2>
      </div>
      <div class="post-search" ref={search}>
        {stamps && (
          <div class="post-count">
            <b>
              双人邮册 · {count} / {games.length}
            </b>
            <progress max={games.length} value={count} />
            <small title="金章和双人宝石">
              ★ {Object.values(stamps).filter((n) => n === 3).length}　◆{" "}
              {Object.values(journeys || {}).filter((x) => x[2]).length}
            </small>
          </div>
        )}
        <div class="post-line">
          <label class="search-box">
            <Icon name="search" size={19} />
            <input
              type="search"
              placeholder="搜游戏名、玩法或标签"
              aria-label="搜索游戏"
              value={query}
              onInput={(e) => setQuery(e.currentTarget.value)}
            />
          </label>
          <button
            class="shuffle"
            disabled={!pool.length}
            onClick={() => pick(pool[Math.floor(Math.random() * pool.length)])}
          >
            <Icon name="shuffle" size={18} />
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
      <div class={"filters" + (pinned ? " pinned" : "")} aria-label="游戏分类">
        {pinned && (
          <button
            class="to-search"
            aria-label="回到游戏搜索"
            onClick={backToSearch}
          >
            <Icon name="search" size={19} />
          </button>
        )}
        {["全部", ...gameGroups].map((f) => (
          <button
            aria-pressed={filter === f}
            class={f === filter ? "chip active" : "chip"}
            onClick={() => {
              setFilter(f);
              if (pinned) backToSearch();
            }}
          >
            {f}
          </button>
        ))}
        {pinned && chat && (
          <button class="to-chat" aria-label="打开房间聊天" onClick={chat}>
            <Icon name="chat" size={19} />
          </button>
        )}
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
      {[...(showcase ? ["新上桌"] : []), ...gameGroups].map((group) => {
        const shelf = list.filter((g) =>
          showcase && featured.includes(g.id)
            ? group === "新上桌"
            : gameGroup(g) === group && (filter === "全部" || filter === group),
        );
        if (!shelf.length) return null;
        return (
          <section
            key={group}
            class="catalog-group"
            aria-label={group + "游戏"}
          >
            <h3 class="catalog-group-title">{group}</h3>
            <div class="game-grid">
              {shelf.map((g) => (
                <button
                  key={g.id}
                  class={
                    "game-card" +
                    (sameDevice && g.devices !== "both" ? " needs-pair" : "")
                  }
                  onClick={() => pick(g)}
                  aria-label={"了解" + g.name}
                >
                  <span class="game-print">
                    {/* WebKit can start a request as soon as src is assigned.
                        Set loading first so off-screen covers stay deferred. */}
                    <img
                      loading="lazy"
                      decoding="async"
                      alt=""
                      width={340}
                      height={224}
                      src={cover(g.id)}
                    />
                    {wanted === g.id ? (
                      <span class="want-badge">TA 想玩</span>
                    ) : (
                      !!stamps?.[g.id] && (
                        <span
                          class="post-mark"
                          aria-label={stamps[g.id] === 3 ? "金章" : "已玩过"}
                        >
                          <Icon
                            name={stamps[g.id] === 3 ? "star" : "check"}
                            size={16}
                          />
                        </span>
                      )
                    )}
                  </span>
                  <span class="game-name">{g.name}</span>
                  <span class="game-tagline">{g.tagline}</span>
                  <span class="game-meta">
                    <span class="device-tag">
                      {g.devices === "both" ? "一台设备也能玩" : "两台设备"}
                    </span>
                    {g.net === "需稳定网络" &&
                    pair !== undefined &&
                    pair > 250 ? (
                      <span class="network-tag">可能会卡</span>
                    ) : (
                      <span>{g.duration}</span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </section>
  );
}

export function GameSummary({
  game,
  round,
}: {
  game: GameMeta;
  round?: number;
}) {
  return (
    <header class="game-summary">
      <p class="intro-meta">
        {round ? "第 " + round + " 局" : game.tags.join(" · ")}　·　
        {game.duration}　·　
        {game.devices === "both" ? "一台也能玩" : "两台设备"}
      </p>
      <h2>{game.name}</h2>
      <p class="intro-tagline">{game.tagline}</p>
      {game.intro &&
        game.intro !== game.tagline &&
        !(round && game.id === "puzzle-us") && (
          <p class="intro-text">{game.intro}</p>
        )}
    </header>
  );
}

export function GameInfo({
  game,
  close,
  start,
  resume,
  sameDevice,
}: {
  game: GameMeta;
  close: () => void;
  start: () => void;
  resume?: () => void;
  sameDevice?: boolean;
}) {
  // Games marked "pair" only drive one seat per screen; on a shared device
  // the second seat could never move, so they wait for a second device.
  const blocked = sameDevice && game.devices !== "both";
  return (
    <Modal
      title={game.name}
      close={close}
      cover={gamePoster(game.id)}
      footer={
        blocked ? (
          <p class="needs-pair-note">
            这间房在同屏玩。想玩这款，请回首页选它，新建房间邀请 TA
            用另一台设备加入。
          </p>
        ) : resume ? (
          <div class="resume-actions">
            <button class="go" onClick={resume}>
              回原房间玩
            </button>
            <button class="secondary" onClick={start}>
              新建房间
            </button>
          </div>
        ) : (
          <button class="go big wide" onClick={start}>
            一起玩这个 ❤
          </button>
        )
      }
    >
      <GameSummary game={game} />
      <h3 class="rules-title">
        怎么玩{" "}
        <small>
          <Icon name="wifi" size={16} />
          {game.net}
        </small>
      </h3>
      <RuleList game={game} />
    </Modal>
  );
}
