import { unlockedLevel, unlockNext } from "../../shared/games/progress";
import { BaseEngine } from "./base";
import { mulberry32 } from "../../shared/rng";
import {
  jumpLevels,
  jumpLanding,
  platformX,
  type JumpPlatform,
} from "../../shared/games/couple-jump/levels";
import type { GameOptions, EngineContext } from "../../shared/games/types";
import type { Seat } from "../../shared/protocol";
// On ice you slide off unless someone starts charging in time. The clock
// starts at landing, and the client spends 650 ms of that on the flight
// animation, so the window covers the flight plus about two seconds.
const ICE_MS = 2650;
export class CoupleJump extends BaseEngine {
  rand: () => number;
  step = 0;
  points = 0;
  trail: "wide" | "gold" | null = null;
  planks = 2;
  nets=1;
  sail=-1
  gems=0
  lifts=0
  get gust(){return this.level===0?0:((this.seed+this.step+this.level)%2?1:-1)}
  get ring(){const n=(this.seed+this.step*5+this.level)%3;return this.gust===0?n:this.gust===1?1+n%2:n%2}
  get wind(){return this.sail===-1?1:[1.24,1,.82][this.sail]}
  get through(){return this.sail!==-1&&this.sail+this.gust===this.ring}

  net=false;
  saveLanding(){
    if(!this.net){this.lives--;return}
    this.net=false;this.last.saved=true;
  }
  medals = 0;
  navigator() {
    return (1 - (this.step % 2)) as Seat;
  }
  bestChain = 0;
  combo = 0;
  lives = 3;
  level: number;
  endless: boolean;
  started: [number | null, number | null] = [null, null];
  charges: [number | null, number | null] = [null, null];
  releasedAt: [number | null, number | null] = [null, null];
  platforms: JumpPlatform[] = [];
  last: any = null;
  stoodAt: number;
  attempt = 0;
  inputN = [-1, -1];
  constructor(
    run: string,
    o: GameOptions,
    seed: number,
    at: number,
    c: EngineContext,
  ) {
    super("couple-jump", run, o, seed, at, c);
    this.rand = mulberry32(seed);
    this.endless = o.level === "endless" && unlockedLevel(c, this.id, 5) >= 5;
    this.level = this.endless
      ? 3
      : Math.max(
          0,
          Math.min(unlockedLevel(c, this.id, 4) - 1, Number(o.level || 1) - 1),
        );
    this.stoodAt = at;
    this.nextTarget();
  }
  nextTarget() {
    this.sail=-1; this.trail = null;this.net=false;
    const l = jumpLevels[this.level];
    this.platforms = [0, 1].map((i) => ({
      x:
        l.min +
        Math.floor(this.rand() * l.range) +
        (this.options.mode === "sync" ? i * 35 : 0),
      y: i ? 190 : 235,
      width: l.width,
      amplitude: l.moving,
      phase: this.rand() * 6.28,
      heart: l.heart && this.step % 4 === 3,
    }));
  }
  view(_seat?: Seat, now = this.startAt) {
    return {
      startAt: this.startAt,
      sail:this.sail,ring:this.ring,gust:this.gust,wind:this.wind,through:this.through,gems:this.gems,lifts:this.lifts,
      step: this.step,
      points: this.points,
      trail: this.trail,
      planks: this.planks,nets:this.nets,net:this.net,
      medals: this.medals,
      navigator: this.navigator(),
      combo: this.combo,
      lives: this.lives,
      level: this.level,
      levelName: jumpLevels[this.level].name,
      total: this.endless ? null : jumpLevels[this.level].jumps,
      mode: this.options.mode,
      platforms: this.platforms.map((p) => ({
        ...p,
        baseX: p.x,
        x: p.x + Math.sin((now - this.startAt) / 1300 + p.phase) * p.amplitude,
      })),
      inputN: [...this.inputN],
      charging: this.started.map((x) => x !== null),
      released: this.charges.map((x) => x !== null),
      last: this.last,
      attempt: this.attempt,
      iceDeadline: jumpLevels[this.level].ice
        ? this.started.every((x) => x === null)
          ? this.stoodAt + ICE_MS
          : null
        : null,
    };
  }
  act(seat: Seat, cmd: string, p: any, now: number) {
    if (this.result) throw Error("INVALID");
    if(cmd==="sail"){
      if(seat!==this.navigator()||p?.attempt!==this.attempt||this.started.some(x=>x!==null)||this.charges.some(x=>x!==null)||![0,1,2].includes(p.sail))throw Error("INVALID")
      this.sail=p.sail
      return true
    }
    if (cmd === "trail") {
      if (seat !== this.navigator()) throw Error("NOT_YOUR_TURN");
      if (
        p?.attempt !== this.attempt ||
        this.trail !== null || this.net ||
        this.started.some((t) => t !== null) ||
        this.charges.some((t) => t !== null)
      )
        throw Error("STALE");
      if(p.choice==="net"){
        if(this.nets<=0)throw Error("INVALID");
        this.net=true;this.nets--;return true;
      }
      if (
        (p.choice !== "wide" && p.choice !== "gold") ||
        (p.choice === "wide" && !this.planks)
      )
        throw Error("INVALID");
      const wide = p.choice === "wide";
      this.trail = p.choice;
      if (wide) this.planks--;
      this.platforms = this.platforms.map((platform) => {
        const width = wide
          ? platform.width + 24
          : Math.floor(platform.width * 0.72);
        const amplitude = wide ? platform.amplitude * 0.6 : platform.amplitude;
        const x = wide
          ? Math.max(118, platform.x - 15)
          : Math.min(400 - width / 2 - amplitude, platform.x + 36);
        return { ...platform, width, x, amplitude };
      });
      return true;
    }
    if (this.options.mode === "relay" && seat !== this.step % 2)
      throw Error("NOT_YOUR_TURN");
    if (cmd === "press") {
      if (this.started[seat] !== null || this.charges[seat] !== null)
        throw Error("INVALID");
      if (
        p?.n !== undefined &&
        (!Number.isSafeInteger(p.n) || p.n <= this.inputN[seat])
      )
        throw Error("STALE");
      this.inputN[seat] = p?.n ?? this.inputN[seat] + 1;
      this.started[seat] = now;
      return true;
    }
    if (
      cmd !== "release" ||
      this.started[seat] === null ||
      (p?.n !== undefined && p.n !== this.inputN[seat])
    )
      throw Error("INVALID");
    // The phone measured the hold itself; network delay must not change the
    // jump. Trust it only within 150 ms of what the server saw, so a client
    // can't claim a hold it never made.
    const seen = now - this.started[seat]!,
      held = Number(p?.heldMs),
      charge = Number.isFinite(held)
        ? Math.min(seen + 150, Math.max(seen - 150, held))
        : seen;
    this.charges[seat] = Math.min(2200, Math.max(0, charge));
    this.started[seat] = null;
    this.releasedAt[seat] = now;
    if (this.options.mode === "relay" || this.charges.every((x) => x !== null))
      this.resolve(now);
    return true;
  }
  resolve(now: number) {
    const sync = this.options.mode === "sync",
      seats = sync ? [0, 1] : [this.step % 2],
      elapsed = (lane: number) => (this.releasedAt[sync ? lane : seats[0]] ?? now) - this.startAt;
    const landings = seats.map((s) =>
      jumpLanding(this.charges[s]!*this.wind, this.platforms[sync ? s : 0], elapsed(s)),
    );
    const together =
        !sync || Math.abs(this.releasedAt[0]! - this.releasedAt[1]!) <= 300,
      landed = together && landings.every((x) => x.landed),
      center = landings.every((x) => x.center),
      perfect = sync && landed && center;
    this.last = {
      landed,sail:this.sail,gust:this.gust,ring:this.ring,gem:false,lift:false,
      trail: this.trail,
      center: landed && center,
      perfect,
      landings,
      seats,
      platforms: this.platforms.map((p, i) => ({
        ...p,
        x: platformX(p, elapsed(i)),
      })),
      at: now,
      attempt: this.attempt,
    };
    this.attempt++;
    this.started = [null, null];
    this.charges = [null, null];
    this.releasedAt = [null, null];
    this.stoodAt = now;
    if (!landed) {
      this.saveLanding();
      this.combo = 0;
      if (this.lives === 0) this.finish(false);
      return;
    }
    if(this.through){
      this.gems++
      this.last.gem=true
      this.points+=2
      const max=this.endless?Infinity:jumpLevels[this.level].jumps
      if(this.gems%3===0&&this.step+2<=max){
        this.lifts++;this.last.lift=true;this.step++
      }
    }
    this.step++;
    this.combo = center ? this.combo + 1 : 0;
    if(this.combo===3)this.nets=1;
    this.bestChain = Math.max(this.combo, this.bestChain);
    this.points += perfect ? 4 : center ? 2 : 1;
    if (this.trail === "gold") {
      this.points += 3;
      this.medals++;
      this.planks = Math.min(3, this.planks + 1);
      if (this.medals % 3 === 0) this.lives = Math.min(3, this.lives + 1);
    }
    // Relay jumps are never "perfect" (that needs both players), so a
    // centred relay landing collects the heart instead.
    if ((sync ? perfect : center) && this.platforms[0].heart)
      this.lives = Math.min(3, this.lives + 1);
    if (!this.endless && this.step >= jumpLevels[this.level].jumps)
      this.finish(true);
    else this.nextTarget();
  }
  finish(won: boolean) {
    const stars = won ? this.lives : 0;
    this.done(
      won ? "旅程通关" : "旅程暂时结束",
      `${stars ? "★".repeat(stars) : this.points + " 分"}`,
      [
        `${jumpLevels[this.level].name} · 一起跳过 ${this.step} 个平台`,
        `穿过 ${this.gems} 道金环 · 气流带飞 ${this.lifts} 次`,
        "收集 " + this.medals + " 枚金章，剩余 " + this.planks + " 块加宽板。",
      ],
      {
        endless: Number(this.endless),
        chain: this.bestChain,gems:this.gems,lifts:this.lifts,
        medals: this.medals,
        score: this.points,
        steps: this.step,
        stars,
        level: this.level + 1,
        unlocked: won ? Math.min(5, this.level + 2) : this.level + 1,
      },
    );
    if (won) unlockNext(this.ctx, this.id, this.level + 1, 5);
    if (won)
      this.ctx.gallery("journey", "牵手跳过" + jumpLevels[this.level].name, {
        steps: this.step,
        stars,
        score: this.points,
      });
  }
  tick(now: number) {
    if (this.result) return false;
    const pending = this.releasedAt.filter((x): x is number => x !== null);
    if (
      (pending.length === 1 && now - pending[0] > 300) ||
      (jumpLevels[this.level].ice &&
        this.started.every((x) => x === null) &&
        now - this.stoodAt >= ICE_MS)
    ) {
      this.last = { landed: false, at: now };
      this.attempt++;
      this.saveLanding();
      this.combo = 0;
      this.started = [null, null];
      this.charges = [null, null];
      this.releasedAt = [null, null];
      this.stoodAt = now;
      if (!this.lives) this.finish(false);
      return true;
    }
    return false;
  }
  pause() {
    // A physical hold cannot survive a page replacement. Fence delayed releases too.
    this.started = [null, null];
    this.charges = [null, null];
    this.releasedAt = [null, null];
    this.inputN = this.inputN.map((n) => n + 1);
    this.attempt++;
  }
  shift(ms: number) {
    super.shift(ms);
    this.stoodAt += ms;
    this.started = this.started.map((x) =>
      x === null ? null : x + ms,
    ) as typeof this.started;
    this.releasedAt = this.releasedAt.map((x) =>
      x === null ? null : x + ms,
    ) as typeof this.releasedAt;
    if (this.last?.at) this.last.at += ms;
  }
}
