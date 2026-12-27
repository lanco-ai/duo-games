import { BaseEngine } from "./base";
import { shuffled } from "../../shared/rng";
import {
  differenceLevels,
  type SceneObject,
} from "../../shared/games/spot-difference/levels";
import { unlockedLevel, unlockNext } from "../../shared/games/progress";
import type { EngineContext, GameOptions } from "../../shared/games/types";
import type { Seat } from "../../shared/protocol";
export const spotSignals = [
  "左上角",
  "右上角",
  "左下角",
  "右下角",
  "中间",
  "桌子上",
  "墙上",
  "地上",
  "有几个",
  "颜色不一样",
  "方向反了",
  "变大了",
  "不见了",
  "多了条纹",
  "右边",
  "下面",
];
export class SpotDifference extends BaseEngine {
  level: number;
  selected: number[];
  modified: SceneObject[];
  found: number[] = [];
  deadline: number;
  lastFinder: Seat | null = null;
  misses = 0;
  lastMiss: { x: number; y: number; at: number } | null = null;
  signal: { text: string; at: number; seat: Seat } | null = null;
  hint: { x: number; y: number; at: number } | null = null;
  hintUsed = false;
  crosshair: { x: number; y: number; by: Seat; until: number } | null = null;
  links = 0;
  cushion=false;
  probe:{by:Seat;x:number;y:number;until:number;seq:number}|null=null;
  seq=0;
  verdict="";
  get span() {
    return [12, 10, 8, 7, 6][this.level];
  }
  constructor(
    run: string,
    o: GameOptions,
    seed: number,
    at: number,
    c: EngineContext,
  ) {
    super("spot-difference", run, o, seed, at, c);
    this.level = Math.max(
      0,
      Math.min(4, unlockedLevel(c, this.id, 5) - 1, Number(o.scene || 0)),
    );
    const scene = differenceLevels[this.level];
    this.selected = shuffled(
      scene.objects.map((x) => x.id),
      seed,
    ).slice(0, scene.count);
    this.modified = scene.objects.flatMap((object) => {
      const obj = { ...object };
      if (!this.selected.includes(obj.id)) return [obj];
      switch ((obj.id + seed) % 6) {
        case 0:
          obj.color = "#284ddf";
          break;
        case 1:
          return [];
        case 2:
          obj.count = 3;
          break;
        case 3:
          obj.direction = -1;
          break;
        case 4:
          obj.size *= 1.5;
          break;
        case 5:
          obj.pattern = "striped";
      }
      return [obj];
    });
    this.deadline = at + scene.seconds * 1000;
  }
  get scene() {
    return differenceLevels[this.level];
  }
  view(seat: Seat, now = this.startAt) {
    const easy = this.level === 0 || this.options.mode === "easy";
    return {
      level: this.level,
      sceneId: this.level,
      scene: this.scene.name,
      background: this.scene.background,
      mode: easy ? "easy" : "split",
      side: seat === 0 ? "原图" : "修改图",
      objects: seat === 0 ? this.scene.objects : this.modified,
      ...(easy ? { images: [this.scene.objects, this.modified] } : {}),
      found: this.found.map((id) => {
        const o = this.scene.objects.find((o) => o.id === id)!;
        return { id, x: o.x, y: o.y };
      }),
      total: this.scene.count,
      deadline: this.deadline,
      misses: this.misses,
      lastMiss:
        this.lastMiss && now - this.lastMiss.at < 1000 ? this.lastMiss : null,
      signal: this.signal && now - this.signal.at < 2000 ? this.signal : null,
      hint: this.hint && now - this.hint.at < 4000 ? this.hint : null,
      hintUsed: this.hintUsed,
      probe:this.probe, verdict:this.verdict,
      crosshair: this.crosshair,
      span: this.span,
      links: this.links,cushion:this.cushion,
    };
  }
  act(seat: Seat, cmd: string, p: any, now: number) {
    if (this.result || now >= this.deadline) throw Error("INVALID");
    if(cmd==="release"||cmd==="verify"){
      const q=this.probe;
      if(!q||q.seq!==p?.seq||q.until<=now)throw Error("STALE")
      if(cmd==="release"){
        if(seat!==q.by)throw Error("INVALID")
        this.probe=null;this.verdict="";return true
      }
      if(seat===q.by||!Number.isInteger(p.kind)||p.kind<0||p.kind>=6)throw Error("INVALID")
      const obj=this.scene.objects.find(o=>this.selected.includes(o.id)&&Math.hypot(o.x-q.x,o.y-q.y)<=7)
      this.probe=null;
      if(!obj||this.found.includes(obj.id)||(obj.id+this.seed)%6!==p.kind){
        this.verdict=this.cushion?"判错 · 联手盾生效":"判错 · 扣 3 秒"
        if(this.cushion)this.cushion=false;else this.deadline-=3000
        this.misses++;this.lastMiss={x:q.x,y:q.y,at:now}
        if(now>=this.deadline)this.end(now)
        return true
      }
      this.verdict=["颜色变了","少了物件","多了物件","朝向翻转","物件放大","出现条纹"][p.kind]+" · 归档成功"
      return this.score(q.by,q,now)
    }
    if (cmd === "signal") {
      if (!spotSignals.includes(p?.text)) throw Error("INVALID");
      if (this.signal && now - this.signal.at < 700)
        throw Error("RATE_LIMITED");
      this.signal = { text: p.text, at: now, seat };
      return true;
    }
    if (cmd === "hint") {
      // One shared magnifier per round: costs ten seconds, shows a rough area.
      if (this.hintUsed) throw Error("INVALID");
      const left = this.scene.objects.find(
        (o) => this.selected.includes(o.id) && !this.found.includes(o.id),
      );
      if (!left) throw Error("INVALID");
      this.hintUsed = true;
      this.deadline -= 10000;
      const jitter = ((this.seed + left.id * 7) % 9) - 4;
      this.hint = { x: left.x + jitter, y: left.y - jitter, at: now };
      if (now >= this.deadline) this.end(now);
      return true;
    }
    if (
      (cmd !== "inspect" && cmd !== "tap" && cmd !== "pin") ||
      !Number.isFinite(p?.x) ||
      !Number.isFinite(p?.y) ||
      p.x < 0 ||
      p.x > 100 ||
      p.y < 0 ||
      p.y > 100
    )
      throw Error("INVALID");
    if (cmd === "pin") {
      if (this.crosshair && now < this.crosshair.until) throw Error("INVALID");
      this.crosshair = {
        x: p.x,
        y: p.y,
        by: seat,
        until: now + this.span * 1000,
      };
      return true;
    }
    if(this.probe&&this.probe.until>now)throw Error("INVALID")
    if(cmd==="inspect"){
      if(this.scene.objects.some(o=>this.found.includes(o.id)&&Math.hypot(o.x-p.x,o.y-p.y)<=7))return false
      this.probe={by:seat,x:p.x,y:p.y,until:now+this.span*1000,seq:++this.seq}
      this.verdict=""
      return true
    }
    return this.score(seat,p,now)
  }
  private score(seat:Seat,p:{x:number;y:number},now:number){
    const hit = this.scene.objects.find(
      (o) =>
        this.selected.includes(o.id) && Math.hypot(o.x - p.x, o.y - p.y) <= 7,
    );
    if (hit) {
      if (this.found.includes(hit.id)) return false;
      if (this.lastFinder !== null && this.lastFinder !== seat)
        this.deadline += 2000;
      const c = this.crosshair;
      if (
        c &&
        now < c.until &&
        c.by !== seat &&
        Math.hypot(hit.x - c.x, hit.y - c.y) <= 9
      ) {
        this.deadline += 3000;
        this.links++;this.cushion=true;
        this.crosshair = null;
      }
      this.lastFinder = seat;
      this.found.push(hit.id);
      if (this.found.length === this.scene.count) this.end(now);
    } else {
      if(this.cushion)this.cushion=false;else this.deadline -= 3000;
      this.misses++;
      this.lastMiss = { x: p.x, y: p.y, at: now };
      if (now >= this.deadline) this.end(now);
    }
    return true;
  }
  end(now: number) {
    const won = this.found.length === this.scene.count,
      remaining = Math.max(
        0,
        (this.deadline - now) / (this.scene.seconds * 1000),
      ),
      stars = won ? (remaining >= 0.5 ? 3 : remaining >= 0.25 ? 2 : 1) : 0;
    this.done(
      won ? "找到了全部不同" : "时间到",
      `${this.found.length} / ${this.scene.count}`,
      [
        this.scene.name + " · " + "★".repeat(stars),
        "你说的每一个细节，我都有认真听。",
      ],
      {
        links: this.links,
        found: this.found.length,
        clear: Number(won),
        hint: Number(this.hintUsed),
        misses: this.misses,
        stars,
        level: this.level + 1,
      },
    );
    if (won) unlockNext(this.ctx, this.id, this.level + 1, 5);
    this.ctx.gallery("difference", this.scene.name + " · 答案揭晓", {
      images: [this.scene.objects, this.modified],
      background: this.scene.background,
      found: this.selected.map((id) =>
        this.scene.objects.find((o) => o.id === id),
      ),
      stars,
    });
  }
  tick(now: number) {
    if(!this.result&&this.probe&&now>=this.probe.until&&now<this.deadline){this.probe=null;this.verdict="取证超时 · 请重新点图";return true}
    if (this.result || now < this.deadline) return false;
    this.end(now);
    return true;
  }
  shift(ms: number) {
    if(this.probe)this.probe.until+=ms
    if (this.crosshair) this.crosshair.until += ms;
    super.shift(ms);
    this.deadline += ms;
    if (this.lastMiss) this.lastMiss.at += ms;
    if (this.signal) this.signal.at += ms;
    if (this.hint) this.hint.at += ms;
  }
}
