import { Furniture, RoomInterior } from "./Dollhouse";
import "./duet-aids.css";
import { useEffect, useRef, useState } from "preact/hooks";
import { useGame, nickname, type GameProps } from "./common";
import { Critter } from "../art/ui";
import { hideScenes } from "../../../shared/games/hide-seek/scenes";
import { sfx } from "./sfx";
import "./hide-seek.css";
import "./night42.css";
const hintTone = (hint: string) =>
  hint.includes("呼吸")
    ? "hot"
    : hint.includes("隔壁")
      ? "warm"
      : hint.includes("陷阱")
        ? "trap"
        : "cold";
function HideView(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    scene = hideScenes[d.level],
    [focus, setFocus] = useState(-1),
    [chosen, setChosen] = useState<number | null>(null),
    [decoys, setDecoys] = useState<number[]>([]),
    [placing, setPlacing] = useState(false),
    [noting, note] = useState(false),
    [marks, setMarks] = useState<number[]>([]),
    [aim, setAim] = useState<"" | "fake" | "tool">(""),
    [light, setLight] = useState({ x: 50, y: 50 }),
    house = useRef<HTMLDivElement>(null),
    lastSound = useRef(0);
  useEffect(() => {
    setChosen(null);
    setFocus(-1);
    note(false);
    setMarks([]);
    setDecoys([]);
    setPlacing(false);
    setAim("");
  }, [p.view.run, d.round]);
  useEffect(() => setFocus(-1), [d.phase]);
  useEffect(() => {
    if (d.sound && d.sound.at !== lastSound.current) {
      lastSound.current = d.sound.at;
      sfx.spooky();
    }
  }, [d.sound?.at]);
  useEffect(() => {
    if (d.phase === "round-end" && d.lastRound?.points)
      d.lastRound?.winner === p.seat ? sfx.win() : sfx.sad();
  }, [d.phase, d.round]);
  const hiding = p.seat === d.hider,
    seeking = d.phase === "seek" && !hiding,
    hider = d.hider as 0 | 1,
    act = (c: string, payload: any = {}) =>
      send(c, { round: d.round, ...payload }),
    left = Math.max(0, Math.ceil((d.deadline - p.now) / 1000)),
    total = d.phase === "hide" ? 30 : d.phase === "seek" ? 60 : 12,
    traps = d.phase === "hide" ? decoys : d.ownDecoys || [],
    revealed: number[] =
      d.tool && hideScenes[d.level].tool.id === "lamp" ? d.tool.spots : [],
    cleared: number[] =
      d.tool && hideScenes[d.level].tool.id === "crystal" ? d.tool.spots : [],
    me = d.ownHide ?? chosen;
  const positions = scene.spots.map((_, id) => {
    const first = d.spots.findIndex((s: any) => s.room === d.spots[id].room);
    const col = id - first,
      six = d.spots[first + 5]?.room === d.spots[id].room;
    return {
      x:
        col < 3
          ? 17 + 33 * col
          : six
            ? 17 + 33 * (col - 3)
            : 30 + 40 * (col - 3),
      y: col < 3 ? 34 : 76,
    };
  });
  const click = (id: number) => {
    if (seeking && noting) {
      setMarks((list) =>
        list.includes(id) ? list.filter((n) => n !== id) : [...list, id],
      );
      return;
    }
    if (d.phase === "hide" && hiding) {
      sfx.step();
      if (chosen === null) {
        setChosen(id);
        setDecoys((old) => old.filter((x) => x !== id));
      } else if (id === chosen) setChosen(null);
      else
        setDecoys((old) =>
          old.includes(id)
            ? old.filter((x) => x !== id)
            : old.length < 2
              ? [...old, id]
              : old,
        );
      return;
    }
    if (d.phase === "seek") {
      if (hiding && placing) {
        void act("move", { id });
        setPlacing(false);
      } else if (!hiding) {
        sfx.stop();
        setMarks((list) => list.filter((n) => n !== id));
        void act("search", { id });
      }
    }
  };
  const pickRoom = (room: number) => {
    if (d.phase === "hide" && !hiding && !p.disabled)
      void act("watch", { room });
    if (aim === "fake") void act("fake", { room });
    if (aim === "tool") {
      sfx.key();
      void act("tool", { room });
    }
    setAim("");
  };
  const trailAt = (id: number) =>
    [...d.trail].reverse().find((t: any) => t.id === id);
  const moveTo = (e: PointerEvent) => {
    const r = house.current?.getBoundingClientRect();
    if (r)
      setLight({
        x: ((e.clientX - r.left) / r.width) * 100,
        y: ((e.clientY - r.top) / r.height) * 100,
      });
  };
  return (
    <section
      class={"couple-new-stage hide-stage theme-" + scene.theme}
      data-testid="hide-stage"
      data-hider={d.hider}
      data-phase={d.phase}
      data-round={d.round}
    >
      <header class="hide-top">
        <div class="hide-score">
          <Critter
            avatar={p.room.profiles[0]?.avatar}
            color={p.room.profiles[0]?.color || "#FF6B6B"}
            mood="joy"
            shadow={false}
            size={30}
          />
          <b>{d.scores[0]}</b>
          <span>:</span>
          <b>{d.scores[1]}</b>
          <Critter
            avatar={p.room.profiles[1]?.avatar}
            color={p.room.profiles[1]?.color || "#4D9DFF"}
            mood="joy"
            shadow={false}
            size={30}
          />
        </div>
        <div class="hide-title">
          <b>{d.mapName}</b>
          <span>
            {[0, 1, 2, 3].map((r) => (
              <i class={r < d.round ? "done" : r === d.round ? "now" : ""} />
            ))}
            第 {d.round + 1}/4 轮
          </span>
        </div>
        <div
          class={
            "hide-clock" +
            (left <= 10 && d.phase !== "round-end" ? " urgent" : "")
          }
          style={{ "--p": Math.min(1, left / total) }}
        >
          {left}s
        </div>
      </header>
      <div class={"hide-role " + (hiding ? "hider" : "seeker")}>
        <span>{hiding ? "🙈 你是躲藏者" : "🔦 你是寻找者"}</span>
        <small>
          {d.phase === "hide"
            ? hiding
              ? "先选藏身点，再选两个干扰"
              : "猜 TA 藏哪，先放一个秘密感应器"
            : d.phase === "seek"
              ? "还可搜查 " + (6 - d.searches.length) + " 次"
              : "本轮已结束"}
        </small>
      </div>
      {d.phase !== "round-end" && (
        <div class="sensor-strip">
          <div class="scope">
            <svg viewBox="0 0 50 50">
              <circle cx="25" cy="25" r="22" />
              <circle cx="25" cy="25" r="13" />
              <path d="M25 0v50M0 25h50" />
              <path fill="#67f7bc77" d="M25 25L16 5Q36 -2 46 21Z" />
              <circle
                cx="34"
                cy="14"
                r="3"
                fill={d.alarm ? "#ffcc45" : "#83f7dc"}
              />
            </svg>
          </div>
          {!hiding ? (
            <div>
              {d.phase === "hide" ? (
                <>
                  <small>点房间监听 · 点房名放大</small>
                  <nav>
                    {d.rooms.map((r: any, i: number) => (
                      <button
                        aria-pressed={d.watch === i}
                        disabled={p.disabled}
                        onClick={() => act("watch", { room: i })}
                      >
                        {r.name}
                      </button>
                    ))}
                  </nav>
                </>
              ) : (
                <b>
                  {d.trace>=0?"拆机时 · "+["就在监听室","在隔壁","不在近邻"][d.trace]:d.watch < 0
                    ? "本轮未设感应器"
                    : d.rooms[d.watch].name +
                      (d.alarm ? " · 曾有人藏入" : " · 尚未触发")}
                </b>
              )}
            </div>
          ) : (
            <div>
              {d.phase === "seek" && d.tunnels?.length > 0 && d.movesLeft ? (
                <>
                  <small>密道 · 消耗一次换位，原房间会响</small>
                  <nav>
                    {d.tunnels.map((i: number) => (
                      <button
                        disabled={p.disabled}
                        onClick={() => act("vent", { room: i })}
                      >
                        {d.rooms[i].name}
                      </button>
                    ))}
                  </nav>
                </>
              ) : (
                <b>
                  {
                    [
                      "初探 · 避开监听",
                      "换岗 · 双重干扰",
                      "密道 · 可去邻室",
                      "终局 · 全屋通行",
                    ][d.round]
                  }
                </b>
              )}
            </div>
          )}
        </div>
      )}
      <div class="roofline" aria-hidden="true">
        <svg viewBox="0 0 320 40">
          <rect width="320" height="40" fill="#1e3053"/>
          <circle cx="283" cy="21" r="16" fill="#ffe28d"/>
          {[0,1,2,3].map(j=><g transform={"translate("+(20+j*68)+" 4)"}>
            <path d="M0 33V15L26 0L52 15V33" fill={d.watch===j?"#795043":"#345571"} />
            <path d="M-5 16L26 -1L57 16" fill="none" stroke="#f0be89" stroke-width="3"/>
            {[7,24,40].map(x=><rect x={x} y="19" width="7" height="9" fill={d.watch===j?"#ffe774":"#89a5ad"}/>)}
          </g>)}
        </svg>
      </div>
      {seeking && (
        <div class="ct-tools">
          {d.watch>=0&&<button class="detach-sensor" disabled={p.disabled||!d.searches.length} onClick={()=>act("trace")}>拆机测距</button>}
          <button
            disabled={p.disabled || !!aim}
            aria-pressed={noting}
            onClick={() => note(!noting)}
          >
            {noting ? "回到搜查" : "标记嫌疑点"}
          </button>
          <button disabled={!marks.length} onClick={() => setMarks([])}>
            清除 {marks.length} 处
          </button>
        </div>
      )}
      {seeking && noting && (
        <small>只在本机标记，不扣搜查次数。切回搜查后再行动。</small>
      )}
      <div
        ref={house}
        class={
          "hide-apartment hide-house dollhouse" +
          (focus >= 0 ? " focused" : "") +
          (seeking ? " seeking" : "") +
          (aim ? " aiming" : "") +
          (d.phase === "hide" && !hiding ? " deploying" : "")
        }
        style={{ aspectRatio: focus >= 0 ? "1.24" : "0.95" }}
        onPointerMove={seeking ? moveTo : undefined}
        onPointerDown={seeking ? moveTo : undefined}
      >
        <div class="house-backdrop" aria-hidden="true">
          {scene.theme === "cabin" && (
            <>
              <i class="roof" />
              <i class="rain" />
              <span class="tree t1">🌲</span>
              <span class="tree t2">🌲</span>
            </>
          )}
          {scene.theme === "haunted" && (
            <>
              <span class="moon">🌕</span>
              <span class="bat b1">🦇</span>
              <span class="bat b2">🦇</span>
              <i class="fog" />
              <span class="hall">👻</span>
            </>
          )}
          {scene.theme === "apartment" && <i class="window-glow" />}
        </div>
        {d.rooms.map((room: any, i: number) => {
          const r = scene.rooms[i],
            sound = d.sound?.room === i,
            tool = d.tool?.room === i;
          return (
            <section
              hidden={focus >= 0 && focus !== i && !aim}
              class={
                "house-room" +
                (!hiding && d.watch === i ? " watched" : "") +
                (sound ? " creak" : "") +
                (tool ? " tooled" : "") +
                (aim ? " pickable" : "")
              }
              style={{
                left: focus === i && !aim ? "1%" : i % 2 === 0 ? "1%" : "51%",
                top: focus === i && !aim ? "1%" : i < 2 ? "1%" : "51%",
                width: focus === i && !aim ? "98%" : "48%",
                height: focus === i && !aim ? "98%" : "48%",
                "--floor": r.floor,
                "--wall": r.wall,
              }}
              onClick={
                aim || (d.phase === "hide" && !hiding)
                  ? () => pickRoom(i)
                  : undefined
              }
            >
              <svg
                class="room-plan"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <RoomInterior index={i} night={scene.theme === "haunted"} />
                {placing &&
                  d.spots[d.ownHide]?.room === i &&
                  d.spots[d.ownHide].neighbors.map((k: number) => (
                    <line
                      x1={positions[d.ownHide].x}
                      y1={positions[d.ownHide].y}
                      x2={positions[k].x}
                      y2={positions[k].y}
                      stroke="#116455"
                      stroke-width="2"
                      stroke-dasharray="3 2"
                    />
                  ))}
              </svg>
              <button
                class="room-name"
                type="button"
                aria-expanded={focus === i && !aim}
                aria-label={focus === i ? "返回全屋" : "放大" + room.name}
                onClick={(e) => {
                  e.stopPropagation();
                  if (aim) pickRoom(i);
                  else setFocus(focus === i ? -1 : i);
                }}
              >
                {focus === i && !aim ? "‹ 全屋" : room.name + " ⤢"}
              </button>
              {!hiding && d.watch === i && (
                <span aria-hidden="true" class="room-sensor" />
              )}
              {sound && <em class="creak-text">吱呀……</em>}
              {d.spots
                .filter((s: any) => s.room === i)
                .map((s: any) => {
                  const at = scene.spots[s.id],
                    found = trailAt(s.id),
                    reveal =
                      d.phase === "round-end" && d.lastRound?.id === s.id,
                    mine = me === s.id && (hiding || reveal);
                  return (
                    <button
                      class={
                        "house-spot" +
                        (chosen === s.id || d.ownHide === s.id
                          ? " chosen"
                          : "") +
                        (traps.includes(s.id) ? " trap" : "") +
                        (d.suspicious.includes(s.id) ? " sus" : "") +
                        (seeking && marks.includes(s.id) ? " ct-flagged" : "") +
                        (found ? " searched " + hintTone(found.hint) : "") +
                        (cleared.includes(s.id) ? " cleared" : "") +
                        (reveal ? " reveal" : "") +
                        (placing &&
                        d.spots[d.ownHide]?.neighbors.includes(s.id) &&
                        !d.ownDecoys.includes(s.id)
                          ? " hop"
                          : "")
                      }
                      style={{
                        left: positions[s.id].x + "%",
                        top: positions[s.id].y + "%",
                      }}
                      aria-label={
                        (d.phase === "hide"
                          ? "布置"
                          : seeking && noting
                            ? "标记"
                            : "搜查") +
                        s.name +
                        " " +
                        s.id
                      }
                      disabled={
                        p.disabled ||
                        !!aim ||
                        d.phase === "round-end" ||
                        (d.phase === "hide" && !hiding) ||
                        (d.phase === "seek" &&
                          hiding &&
                          (!placing ||
                            !d.spots[d.ownHide]?.neighbors.includes(s.id) ||
                            d.ownDecoys.includes(s.id)))
                      }
                      onClick={() => click(s.id)}
                    >
                      {seeking && marks.includes(s.id) && (
                        <span aria-hidden="true" class="ct-pin">
                          ⚑
                        </span>
                      )}
                      <span class="spot-icon">
                        <Furniture name={s.name} icon={at.icon} />
                      </span>
                      <small>{s.name}</small>
                      {(mine || reveal) && (
                        <span class="spot-critter">
                          <Critter
                            avatar={p.room.profiles[hider]?.avatar}
                            color={p.room.profiles[hider]?.color || "#FF6B6B"}
                            mood={
                              reveal
                                ? d.lastRound.winner === hider
                                  ? "joy"
                                  : "wow"
                                : "joy"
                            }
                            shadow={false}
                            size={34}
                          />
                        </span>
                      )}
                      {(traps.includes(s.id) || revealed.includes(s.id)) && (
                        <span class="spot-badge">🪤</span>
                      )}
                      {seeking && d.suspicious.includes(s.id) && !found && (
                        <span class="spot-badge glint">❔</span>
                      )}
                      {found && <span class="spot-badge">👣</span>}
                      {cleared.includes(s.id) && !found && (
                        <span class="spot-badge">✖</span>
                      )}
                    </button>
                  );
                })}
            </section>
          );
        })}
        {seeking && (
          <div
            class="flashlight"
            aria-hidden="true"
            style={{
              "--x": light.x + "%",
              "--y": light.y + "%",
              "--dark": scene.dark,
            }}
          />
        )}
        {d.phase === "round-end" && d.lastRound && (
          <div class="hide-reveal" role="status">
            <b>{d.lastRound.id === null ? "没来得及藏好" : d.lastRound.winner === d.seeker ? "找到你啦！" : "没找到～"}</b>
            <span>
              {d.lastRound.id === null ? "本轮双方不得分" : nickname(p, d.lastRound.winner) + " +" + d.lastRound.points + " 分"}
            </span>
          </div>
        )}
      </div>
      {d.hint && d.phase === "seek" && (
        <p class={"hide-hint " + hintTone(d.hint)} aria-live="polite">
          {d.hint}
        </p>
      )}
      {d.tool && d.phase === "seek" && (
        <p class="hide-hint tool">
          {scene.tool.icon} {d.tool.text}
        </p>
      )}
      {aim && (
        <p class="hide-aim">
          {aim === "fake" ? "点一个房间，让那里发出吱呀声" : scene.tool.tip}
          <button class="chip" onClick={() => setAim("")}>
            取消
          </button>
        </p>
      )}
      {d.phase === "hide" && hiding && (
        <div class="hide-panel">
          <div class="hide-steps">
            <span class={chosen !== null ? "ok" : ""}>
              ① 藏身点 {chosen !== null ? "✓" : ""}
            </span>
            <span class={decoys.length === 2 ? "ok" : ""}>
              ② 陷阱 🪤 {decoys.length}/2
            </span>
          </div>
          <p>
            已选 {chosen === null ? "0" : "1"} 个藏身点、{decoys.length}/2
            个干扰
          </p>
          <div class="ct-tools">
            <button
              disabled={p.disabled || (chosen === null && !decoys.length)}
              onClick={() =>
                decoys.length ? setDecoys(decoys.slice(0, -1)) : setChosen(null)
              }
            >
              撤回布置
            </button>
            <button
              class="primary"
              disabled={chosen === null || decoys.length !== 2 || p.disabled}
              onClick={() => void act("hide", { id: chosen, decoys })}
            >
              藏好了
            </button>
          </div>
        </div>
      )}
      {d.phase === "hide" && !hiding && (
        <div class="hide-panel waiting">
          <small>感应器只记下有人藏入，不会追踪离开。</small>
          <p>
            {nickname(p, d.hider)} 在偷偷找地方，还有 {left} 秒
          </p>
        </div>
      )}
      {d.phase === "seek" && hiding && (
        <div class="hide-panel">
          <div class="game-actions">
            <button
              disabled={!d.movesLeft || p.disabled}
              onClick={() => setPlacing(!placing)}
            >
              换位 · 剩余 {d.movesLeft} 次
            </button>
            <button
              disabled={!d.canPlayDead || p.disabled}
              onClick={() => void act("dead")}
            >
              装死 · 一次
            </button>
            <button
              disabled={!d.canFake || p.disabled}
              onClick={() => setAim(aim === "fake" ? "" : "fake")}
            >
              声东击西 · 一次
            </button>
          </div>
          {placing && <p>选择同一房间内相邻的藏身点</p>}
          <p class="muted">
            TA 已经搜了 {d.searches.length}/6
            次。换位会让某个房间发出吱呀声（不一定是你待过的），声东击西可以在别的房间假装有动静。
          </p>
        </div>
      )}
      {seeking && (
        <div class="hide-panel">
          <div
            class="search-left"
            aria-label={"剩余搜查次数 " + (6 - d.searches.length)}
          >
            {Array.from({ length: 6 }, (_, i) => (
              <i class={i < d.searches.length ? "used" : ""}>🔦</i>
            ))}
          </div>
          <button
            class="tool-button"
            disabled={d.toolUsed || p.disabled}
            onClick={() => {
              note(false);
              setAim(aim === "tool" ? "" : "tool");
            }}
          >
            {scene.tool.icon} {scene.tool.name}
            {d.toolUsed ? " · 已用" : " · 一次"}
          </button>
          <p class="muted">
            ❔ 是可疑的地方，其中有真有假，还有 TA 布下的陷阱。
          </p>
        </div>
      )}
      {d.trail.length > 0 && d.phase !== "hide" && (
        <ol class="hide-trail">
          {d.trail.map((t: any) => (
            <li class={hintTone(t.hint)}>
              <span>
                {scene.spots[t.id].icon} {d.spots[t.id].name}
              </span>
              <b>{t.hint}</b>
            </li>
          ))}
        </ol>
      )}
      {d.phase === "round-end" && (
        <div class="hide-panel">
          <p>
            {d.lastRound.id === null ? "超时未藏好，请交换身份" : "藏在：" + d.lastRound.spot + " · 玩家" + (d.lastRound.winner + 1) + "获得" + d.lastRound.points + "分"}
          </p>
          <button class="primary" onClick={() => void act("next")}>
            {d.round === 3 ? "查看结算" : "交换身份，下一轮"}
          </button>
        </div>
      )}
    </section>
  );
}
export default function HideSeek(p: GameProps) {
  const local = p.local,
    d = p.view.data,
    [viewer, setViewer] = useState<number | null>(null),
    [target, setTarget] = useState(0);
  useEffect(() => {
    if (local) {
      setTarget(d.phase === "hide" ? d.hider : d.seeker);
      setViewer(null);
    }
  }, [p.view.run, d.round, d.phase]);
  if (!local) return <HideView {...p} />;
  if (viewer === null)
    return (
      <section class="couple-new-stage hide-handoff">
        <span class="peek" aria-hidden="true">
          🙈
        </span>
        <h2>请交给玩家 {target + 1}</h2>
        <p>遮挡屏幕，准备好再打开自己的视图</p>
        <button class="primary" onClick={() => setViewer(target)}>
          准备好了，打开我的视图
        </button>
      </section>
    );
  const own = viewer === p.seat;
  const props = own
    ? p
    : {
        ...p,
        seat: local.seat,
        view: local.view!,
        send: local.send,
        transport: local.transport,
        token: local.token,
      };
  if (!props.view) return <p>正在同步…</p>;
  return (
    <>
      <HideView {...props} local={undefined} />
      <button
        class="hide-pass"
        onClick={() => {
          setTarget(1 - viewer);
          setViewer(null);
        }}
      >
        遮挡屏幕，交给玩家 {2 - viewer}
      </button>
    </>
  );
}
