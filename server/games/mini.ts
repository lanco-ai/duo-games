import { BaseEngine } from "./base";
import { campusDuration } from "../../shared/mini/games/campus";
import { miniDef } from "../../shared/mini/registry";
import type { MiniDef, MiniId } from "../../shared/mini/kit";
import type { Seat } from "../../shared/protocol";
import type { EngineContext, GameOptions } from "../../shared/games/types";

/** Runs any mini game's rules module inside the room. */
export class MiniEngine extends BaseEngine {
  def: MiniDef;
  state: any;
  moves = 0;
  private tally = 0;
  private distinct = new Set<string>();
  private lastTime = 0;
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
    // Both walkers report positions independently. The partner may already
    // have taken the photo while this sample was travelling to the room.
    if (this.id === "m-campus" && cmd === "move" && p?.n !== undefined) {
      if (!Number.isInteger(p.n) || p.n < 0 || p.n > this.state.done.length)
        throw new Error("INVALID");
      if (p.n < this.state.done.length) return false;
    }
    if (
      this.state.round !== undefined &&
      p?.r !== undefined &&
      p.r !== this.state.round
    )
      throw new Error("STALE");
    // Count only actions that the game's own rules have accepted.
    const s = this.state;
    const wasTrapper = this.id === "m-cattrap" && seat !== s.cat;
    const before =
      this.id === "m-tug"
        ? s.rope
        : this.id === "m-stopwatch"
          ? s.start + s.target * 1000
          : this.id === "m-cattrap"
            ? s.score[seat]
            : 0;
    this.def.act(s, seat, cmd, p, now);
    this.lastTime = now;
    if (
      (this.id === "m-connect4" && cmd === "drop") ||
      (this.id === "m-liar" && (cmd === "bid" || cmd === "call")) ||
      (this.id === "m-coins" && cmd === "play" && p.weigh && p.vote === undefined && !s.seals[seat]) ||
      (this.id === "m-tug" && Math.abs(s.rope - before) === 3) ||
      (this.id === "m-stopwatch" && Math.abs(now - before) < 200) ||
      (this.id === "m-cattrap" && wasTrapper && s.score[seat] > before)
    )
      this.tally++;
    if (this.id === "m-madlibs" && s.lastFilled) this.distinct.add(s.lastFilled);
    if (this.id !== "m-slider" || cmd !== "scene") this.moves++;
    this.finish();
    return true;
  }
  tick(now: number) {
    if (this.result || !this.def.tick?.(this.state, now)) return false;
    this.finish();
    return true;
  }
  shift(ms: number) {
    super.shift(ms);
    for (const key of this.def.clock || []) {
      const v = this.state[key];
      if (typeof v === "number" && v > 0) this.state[key] = v + ms;
      else if (Array.isArray(v))
        this.state[key] = v.map((x: unknown) =>
          typeof x === "number" && x > 0 ? x + ms : x,
        );
    }
  }
  finish() {
    const end = this.def.end(this.state);
    if (end) {
      // Persist numeric results only. Private hands, layouts and typed answers
      // stay in this run, never in the shared journey record.
      const s = this.state,
        a = end.stats,
        w = a.winner;
      switch (this.id) {
        case "m-liar":
        case "m-connect4":
          a.primaryMoves = this.tally;
          break;
        case "m-snake":
          a.berries = Math.min(...s.berries);
          break;
        case "m-24":
          a.solved = s.score[0] + s.score[1] - s.combos;
          break;
        case "m-reversi":
          a.corners = Math.max(
            ...[0, 1].map(
              (n) => [0, 7, 56, 63].filter((i) => s.board[i] === n).length,
            ),
          );
          break;
        case "m-treasure":
          a.shots = s.shots[w]?.length ?? 99;
          break;
        case "m-auction":
          a.lots = Math.min(s.won[0].length, s.won[1].length);
          break;
        case "m-bulls":
          a.guesses = s.guesses[w]?.length ?? 99;
          break;
        case "m-candy":
          a.shared = s.both;
          break;
        case "m-samewave":
          a.streak = s.best;
          break;
        case "m-predict":
          a.correct = Math.min(...s.correct);
          break;
        case "m-memory":
          a.flips = s.turns * 2;
          break;
        case "m-sweeper":
          a.hitMine = Number(s.rescue === 2 || s.boom >= 0);
          a.flagged = s.flags.filter((i: number) => s.mines.includes(i)).length;
          break;
        case "m-hanoi":
          a.minimum = 2 ** s.n - 1;
          break;
        case "m-onestroke":
          a.fresh = Number(s.restart);
          break;
        case "m-compliment":
          a.received = Math.min(...s.hearts);
          break;
        case "m-wordchain":
          a.words = s.chain.length - 1;
          a.mistakes = s.mistakes;
          break;
        case "m-story":
          a.shortest = Math.min(
            ...s.lines.map((l: string) => [...l.trim()].length),
          );
          break;
        case "m-madlibs":
          a.unique = this.distinct.size;
          break;
        case "m-stopwatch":
          a.precise = this.tally;
          break;
        case "m-tug":
          a.perfect = this.tally;
          break;
        case "m-schulte":
          a.trailing = Math.min(...s.score);
          break;
        case "m-pat7":
          a.passed = s.n - 1;
          break;
        case "m-dateveto":
          a.spent = s.spent;
          a.pins = s.hearts.filter((x: boolean) => !x).length;
          break;
        case "m-mazeduo":
          a.bumps = s.bumps;
          break;
        case "m-nonogram":
          a.clean = Number(s.erased===0);
          break;
        case "m-bomb":
          a.strikes = s.strikes;
          break;
        case "m-pixeltrace":
          a.checks = s.errors + Number(s.done);
          break;
        case "m-hotpotato":
          a.words = s.said.length;
          break;
        case "m-cattrap":
          a.traps = this.tally;
          break;
        case "m-coins":
          a.weighs = this.tally;
          break;
        case "m-arrows":
          a.collisions = s.hits;
          break;
        case "m-melon":
          a.combo = Math.min(...s.best);
          break;
        case "m-stack":
          a.layers = s.slabs.length - 1;
          break;
        case "m-tiles":
          a.clean = Number(
            w >= 0 &&
              s.undo[w] &&
              !s.tray[w].length &&
              s.gone[w].every(Boolean),
          );
          break;
        case "m-campus":
          // Timeout can occur long after the last input, even on a delayed tick.
          a.elapsed = s.over
            ? campusDuration(s) / 1000
            : Math.max(0, (this.lastTime - s.start) / 1000);
          break;
      }
      if (end.stats.moves !== undefined) end.stats.ruleMoves = end.stats.moves;
      if (this.id === "m-schulte")
        end.stats.slips = this.state.slips[0] + this.state.slips[1];
      end.stats.moves = this.moves;
      this.done(end.label, end.value, end.highlights, end.stats);
    }
  }
}
