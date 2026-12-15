import { BaseEngine } from "./base";
import { miniDef } from "../../shared/mini/registry";
import type { MiniDef, MiniId } from "../../shared/mini/kit";
import type { Seat } from "../../shared/protocol";
import type { EngineContext, GameOptions } from "../../shared/games/types";

/** Runs any mini game's rules module inside the room. */
export class MiniEngine extends BaseEngine {
  def: MiniDef;
  state: any;
  moves = 0;
  constructor(
    id: MiniId,
    run: string,
    o: GameOptions,
    seed: number,
    at: number,
    c: EngineContext,
  ) {
    super(id, run, o, seed, at, c);
    const def = miniDef(id);
    if (!def) throw new Error("UNKNOWN_GAME");
    this.def = def;
    this.state = def.init(seed);
  }
  view(seat: Seat) {
    return { mini: this.def.view(this.state, seat), moves: this.moves };
  }
  act(seat: Seat, cmd: string, p: any, now: number) {
    if (this.result) throw new Error("STALE");
    if (
      this.state.round !== undefined &&
      p?.r !== undefined &&
      p.r !== this.state.round
    )
      throw new Error("STALE");
    this.def.act(this.state, seat, cmd, p, now);
    this.moves++;
    this.finish();
    return true;
  }
  tick(now: number) {
    if (this.result || !this.def.tick?.(this.state, now)) return false;
    this.finish();
    return true;
  }
  finish() {
    const end = this.def.end(this.state);
    if (end) {
      end.stats.moves = this.moves;
      this.done(end.label, end.value, end.highlights, end.stats);
    }
  }
}
