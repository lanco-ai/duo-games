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
  return (
    <div class="arena arena-tiles">
      <div class="tile-pile">
        {tiles.map((t, i) =>
          t.gone ? null : (
            <button
              key={i}
              class={"tile" + (t.free ? "" : " under")}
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
          <span class={n < d.tray.length ? "full" : ""}>{n < d.tray.length ? d.kinds[d.tray[n]] : ""}</span>
        ))}
      </div>
      <div class="mini-buttons">
        <button disabled={!d.undo || busy || off} onClick={() => void go("undo")}>
          撤回一张（只有一次）
        </button>
      </div>
    </div>
  );
}
