import { useState } from "preact/hooks";
import type { ArenaProps } from "./util";
import { FarmGem } from "./FarmGem";
import "./harbor.css";

export default function Tiles({ d, send, off }: ArenaProps) {
  const [busy, setBusy] = useState(false);
  const go = async (cmd: string, payload: any = {}) => {
    if (busy || off) return;
    setBusy(true);
    try {
      if (await send(cmd, payload)) setHook(false);
    } finally {
      setBusy(false);
    }
  };
  const [hook, setHook] = useState(false);
  const tiles: {
    k: number;
    gone: boolean;
    free: boolean;
    hook: boolean;
    x: number;
    y: number;
    z: number;
  }[] = d.tiles;
  const matches = (k: number) => d.tray.filter((v: number) => v === k).length;
  const rival: number[] = [...new Set<number>(d.rival)];
  const options = [...new Set(tiles.filter((t) => t.hook).map((t) => t.k))];
  return (
    <div class="arena arena-tiles farm" data-harvest={d.stage}>
      <div class="farm-bill">
        <strong>
          {["", "田埂", "果棚", "夜市"][d.stage]} · {d.stage}/3
        </strong>
        <span>
          抢单 <FarmGem kind={d.order} />
        </span>
        <span>
          我 {d.orders[0]} ∶ {d.orders[1]} TA
        </span>
      </div>
      <div class="farm-rival">
        <strong>TA 的篮子</strong>
        {!rival.length && <span>等 TA 拿牌</span>}
        {rival.map((k) => {
          const i = tiles.findIndex((t) => t.k === k && !t.gone);
          return (
            <button
              aria-label={"借图取" + d.kinds[k]}
              disabled={busy || off || hook || !d.copy || i < 0}
              onClick={() => go("copy", { i })}
            >
              <FarmGem kind={k} />
            </button>
          );
        })}
        <small>{d.copy ? "点图借取 ×1" : "已借取"}</small>
      </div>
      <div class="tile-pile">
        {tiles.map((t, i) =>
          t.gone ? null : (
            <button
              key={i}
              class={
                "tile " +
                (!t.free
                  ? "under"
                  : matches(t.k) === 2
                    ? "ready"
                    : t.k === d.order
                      ? "order"
                      : "")
              }
              style={{
                left: ((t.x + 0.5) / 11) * 100 + "%",
                top: ((t.y - t.z * 0.22 + 0.62) / 11) * 100 + "%",
                zIndex: t.z * 10 + 1,
              }}
              disabled={!t.free || busy || off || hook}
              aria-label={t.free ? d.kinds[t.k] : "被压住了"}
              onClick={() => void go("pick", { i })}
            >
              <FarmGem kind={t.k} />
              {t.free && matches(t.k) > 0 && <b>{matches(t.k)}/3</b>}
            </button>
          ),
        )}
        {hook && (
          <div class="farm-hooks">
            <b>钩出一张同款</b>
            <span>优先拿最底层的牌</span>
            <div>
              {options.map((k) => (
                <button
                  disabled={busy || off}
                  aria-label={"钩取" + d.kinds[k]}
                  onClick={() =>
                    go("hook", {
                      i: tiles.findIndex((t) => t.hook && t.k === k),
                    })
                  }
                >
                  <FarmGem kind={k} />
                </button>
              ))}
            </div>
            <button onClick={() => setHook(false)}>返回牌堆</button>
          </div>
        )}
      </div>
      <div class="tile-tray" aria-label="槽">
        {Array.from({ length: d.size }, (_, i) => (
          <span key={i} class={i < d.tray.length ? "full" : ""}>
            {i < d.tray.length ? <FarmGem kind={d.tray[i]} /> : null}
          </span>
        ))}
      </div>
      <div class="farm-tools">
        <button
          disabled={!d.undo || busy || off || hook}
          onClick={() => go("undo")}
        >
          撤回 ×1
        </button>
        <button
          aria-pressed={hook}
          disabled={!options.length || busy || off}
          onClick={() => setHook(!hook)}
        >
          {hook
            ? "取消"
            : (d.stage === 3 ? "单张可钩" : "成对可钩") + " ×" + d.hooks}
        </button>
        <button
          disabled={
            !d.mix ||
            busy ||
            off ||
            hook ||
            tiles.filter((t) => !t.gone).length < 2
          }
          onClick={() => go("mix")}
        >
          {d.mix ? "洗牌 ×1" : "已洗牌"}
        </button>
      </div>
    </div>
  );
}
