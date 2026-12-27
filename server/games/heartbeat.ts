import { BaseEngine } from "./base";
import type { Seat } from "../../shared/protocol";
import type { GameOptions, EngineContext } from "../../shared/games/types";
import {
  chart,
  grade,
  accuracy,
  type TrackId,
  type RhythmDifficulty,
} from "../../shared/games/heartbeat/chart";
import { integer } from "../../shared/text";
/**
 * A shared beat counts as "together" only when both players hit it at
 * least Great (within 90 ms of the beat) and, when both reported their
 * timing, their taps landed within 60 ms of each other. Before, two
 * Good hits up to 270 ms apart still counted as in sync.
 */
export function together(
  a: number,
  b: number,
  da: number | null,
  db: number | null,
) {
  if (a < 2 || b < 2) return false;
  return da === null || db === null || Math.abs(da - db) <= 60;
}
export class Heartbeat extends BaseEngine {
  song: ReturnType<typeof chart>;
  grades: [Map<number, number>, Map<number, number>] = [new Map(), new Map()];
  synced = new Set<number>();
  deltas: [Map<number, number>, Map<number, number>] = [new Map(), new Map()];
  relays = new Set<string>();
  stars = new Set<number>();
  encore = [-1, -1];
  bonus = 0;
  chorus=[0,0,0];
  targets=[0,0,0];
  festival=0;
  constructor(
    run: string,
    o: GameOptions,
    seed: number,
    at: number,
    c: EngineContext,
  ) {
    super("heartbeat", run, o, seed, at, c);
    this.song = chart(
      o.track as TrackId,
      o.difficulty as RhythmDifficulty | undefined,
    );
    this.targets=this.targets.map((_,chapter)=>{
      const count=this.song.notes.filter(n=>n.sync&&Math.min(2,Math.floor(3*n.ms/this.song.duration))===chapter).length
      return Math.min(count,Math.max(2,Math.ceil(count*(chapter+1)/4)))
    })
  }
  view(seat: Seat) {
    return {
      track: this.options.track,
      difficulty: this.song.difficulty,
      relays: [...this.relays],
      stars: [...this.stars],
      encore: this.encore,
      chorus:this.chorus,festival:this.festival,targets:this.targets,
      bonus: this.bonus,
      startAt: this.startAt,
      duration: this.song.duration,
      own: [...this.grades[seat]],
      counts: this.grades.map((x) => x.size),
      scores: this.grades.map((x) =>
        [...x.values()].reduce((a, b) => a + b, 0),
      ),
      synced: [...this.synced],
    };
  }
  act(seat: Seat, cmd: string, p: any, now: number) {
    if (cmd === "encore") {
      if (this.result || this.encore[seat] !== -1) throw Error("INVALID");
      const next = this.song.notes.find(
        (n) => n.crossing && this.startAt + n.ms > now + 300,
      );
      if (!next || p?.id !== next.id) throw Error("STALE");
      this.encore[seat] = next.id;
      return true;
    }
    if (
      cmd !== "results" ||
      this.result ||
      !Array.isArray(p?.entries) ||
      p.entries.length > 32
    )
      throw new Error("INVALID");
    const entries = p.entries.map((pair: any) => {
      if (!Array.isArray(pair) || pair.length < 2 || pair.length > 3)
        throw new Error("INVALID");
      const id = integer(pair[0], 0, this.song.notes.length - 1),
        g = integer(pair[1], 0, 3),
        delta = pair.length === 3 ? integer(pair[2], -135, 135) : null,
        note = this.song.notes[id];
      if (
        !note.seats.includes(seat) ||
        now < this.startAt + note.ms + (g > 0 ? note.duration || 0 : 0) - 400
      )
        throw new Error("INVALID");
      const verified = delta === null ? g : Math.min(g, grade(delta));
      return [id, verified, delta] as [number, number, number | null];
    });
    let changed = false;
    for (const [id, g, delta] of entries) {
      if (this.grades[seat].has(id)) continue;
      this.grades[seat].set(id, g);
      if (delta !== null) this.deltas[seat].set(id, delta);
      changed = true;
      const relay = this.song.notes[id].relay;
      if (relay && !this.relays.has(relay)) {
        const pair = this.song.notes.filter((n) => n.relay === relay);
        if (
          pair.every(
            (n) => (this.grades[n.seats[0] as Seat].get(n.id) || 0) > 0,
          )
        ) {
          this.relays.add(relay);
          this.ctx.emit("relay", { relay });
        }
      }
      if (
        this.song.notes[id].sync &&
        !this.synced.has(id) &&
        together(
          g,
          this.grades[(1 - seat) as Seat].get(id) || 0,
          delta,
          this.deltas[(1 - seat) as Seat].get(id) ?? null,
        )
      ) {
        this.synced.add(id);
        const chapter=Math.min(2,Math.floor(3*this.song.notes[id].ms/this.song.duration));
        this.chorus[chapter]++;
        if(this.chorus[chapter]===this.targets[chapter])this.festival+=10*(1+chapter);
        const gate = this.song.notes[id].crossing;
        if (gate) {
          this.stars.add(gate);
          const n = this.encore.filter((i) => i === id).length;
          this.bonus += n === 2 ? 30 : n * 10;
        }
        this.ctx.emit("sync", { note: id });
      }
    }
    return changed;
  }
  tick(now: number) {
    if (this.result || now < this.startAt + this.song.duration + 5000)
      return false;
    const syncCount = this.song.notes.filter((n) => n.sync).length,
      percent = Math.round((this.synced.size / Math.max(1, syncCount)) * 100),
      scores = this.grades.map((x) =>
        [...x.values()].reduce((a, b) => a + b, 0),
      );
    const burst = this.song.notes.filter((n) => n.burst);
    const burstSync = Math.round(
      (burst.filter((n) => this.synced.has(n.id)).length /
        Math.max(1, burst.length)) *
        100,
    );
    const total =
      scores[0] +
      scores[1] +
      this.synced.size * 3 +
      this.stars.size * 10 +
      this.bonus +
      this.relays.size * 4 + this.festival;
    this.done(
      "我们的心跳同步率",
      percent + "%",
      [
        `总分 ${total} · 花灯 +${this.festival} · 安可 +${this.bonus} · 交叉星 ${this.stars.size}/4 · 合拍 ${this.synced.size}/${syncCount} · 接力 ${this.relays.size} · 副歌连打 ${burstSync}%`,
        `玩家 1 准确率 ${accuracy([...this.grades[0].values()], this.song.notes.filter((n) => n.seats.includes(0)).length)}% · 玩家 2 准确率 ${accuracy([...this.grades[1].values()], this.song.notes.filter((n) => n.seats.includes(1)).length)}%`,
      ],
      {
        score: total,
        stars: this.stars.size,
        sync: percent,
        burstSync,
        relays: this.relays.size,
        accuracy0: accuracy(
          [...this.grades[0].values()],
          this.song.notes.filter((n) => n.seats.includes(0)).length,
        ),
        accuracy1: accuracy(
          [...this.grades[1].values()],
          this.song.notes.filter((n) => n.seats.includes(1)).length,
        ),
      },
    );
    return true;
  }
  shift(ms: number) {
    super.shift(ms);
  }
}
