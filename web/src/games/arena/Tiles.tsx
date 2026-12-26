import { useState } from "preact/hooks";
import type { ArenaProps } from "./util";

// 叠了个叠: layered tiles drawn as a little pile; covered ones are shaded.
const SPAN = 10; // the board is 10 units across; a tile is 2 units wide

export default function Tiles({ d, send, off }: ArenaProps) {
  const [busy, setBusy] = useState(false);
  const go = async (cmd: string, payload: any = {}) => {
    if (busy || off) return;
    setBusy(true);
    try {
      await send(cmd, payload);
    } finally {
      setBusy(false);
    }
  };
  const tiles: any[] = d.tiles;
  const [watch, setWatch] = useState(false);
  const matches = (k: number) => d.tray.filter((v: number) => v === k).length;
  const finish = tiles.filter((t) => t.free && matches(t.k) === 2).length;
  return (
    <div class="arena arena-tiles">
      <div class="tile-pile">
        {tiles.map((t, i) =>
          t.gone ? null : (
            <button
              key={i}
              class={
                "tile" +
                (t.free
                  ? watch && matches(t.k) === 2
                    ? " ready"
                    : ""
                  : " under")
              }
              style={{
                left: `${(t.x / (SPAN + 1)) * 100}%`,
                top: `${((t.y - t.z * 0.3 + 0.9) / (SPAN + 1)) * 100}%`,
                zIndex: t.z * 10 + 1,
              }}
              disabled={!t.free || busy || off}
              aria-label={t.free ? d.kinds[t.k] : "被压住了"}
              onClick={() => void go("pick", { i })}
            >
              {d.kinds[t.k]}
            </button>
          ),
        )}
      </div>
      <div class="tile-tray" aria-label="槽">
        {Array.from({ length: d.size }, (_, n) => (
          <span class={n < d.tray.length ? "full" : ""}>
            {n < d.tray.length ? d.kinds[d.tray[n]] : ""}
          </span>
        ))}
      </div>
      <div class="stack-metre">
        <b>空槽 {d.size - d.tray.length}</b>
        <button
          class="tile-hint"
          aria-pressed={watch}
          onClick={() => setWatch(!watch)}
        >
          {watch ? "隐藏提示" : "标出可消"} · {finish}
        </button>
      </div>
      <div class="mini-buttons">
        <button
          disabled={
            !d.mix || busy || off || tiles.filter((t) => !t.gone).length < 2
          }
          onClick={() => go("mix")}
        >
          {d.mix ? "洗牌 ×1" : "已洗牌"}
        </button>
        <button
          disabled={!d.undo || busy || off}
          onClick={() => void go("undo")}
        >
          撤回 ×1
        </button>
      </div>
    </div>
  );
}
