import { BaseEngine } from "./base";
import { shuffled } from "../../shared/rng";
import { integer } from "../../shared/text";
import { hideMaps } from "../../shared/games/hide-seek/maps";
import { hideScenes } from "../../shared/games/hide-seek/scenes";
import { unlockedLevel, unlockNext } from "../../shared/games/progress";
import type { EngineContext, GameOptions } from "../../shared/games/types";
import type { Seat } from "../../shared/protocol";
const LAST_ROUND = 3;
export class HideSeek extends BaseEngine {
  level: number;
  round = 0;
  phase: "hide" | "seek" | "round-end" = "hide";
  found = 0;
  hiding: number | null = null;
  decoys: number[] = [];
  suspicious: number[] = [];
  searches: number[] = [];
  deadline: number;
  moves = 0;
  deadUsed = false;
  deadActive = false;
  hint = "";
  watch = -1;
  patrol=0
  bell=-1
  boots=1
  crossing=""
  stride=0
  alarm = false;
  trace=-1;
  vent = false;
  get range() {
    return this.round < 2 ? 0 : this.round === 2 ? 1 : 2;
  }
  targets() {
    if (!this.range || this.vent || this.hiding === null) return [];
    const here = this.map.spots[this.hiding].room;
    return this.map.rooms.flatMap((_, i) =>
      i !== here &&
      (this.range === 2 || this.map.rooms[here].adjacent.includes(i))
        ? [i]
        : [],
    );
  }
  sound: { room: number; at: number } | null = null;
  scores = [0, 0];
  lastRound: {
    winner: Seat;
    spot: string;
    points: number;
    id: number | null;
  } | null = null;
  history: { winner: Seat; spot: string; points: number }[] = [];
  trail: { id: number; hint: string }[] = [];
  fakeUsed = false;
  toolUsed = false;
  tool: { room: number; text: string; spots: number[] } | null = null;
  constructor(
    run: string,
    o: GameOptions,
    seed: number,
    at: number,
    c: EngineContext,
  ) {
    super("hide-seek", run, o, seed, at, c);
    this.level = Math.max(
      0,
      Math.min(2, unlockedLevel(c, this.id, 3) - 1, Number(o.map || 1) - 1),
    );
    this.deadline = at + 30000;
  }
  get map() {
    return hideMaps[this.level];
  }
  get hider() {
    return ((this.round + 1) % 2) as Seat;
  }
  get seeker() {
    return (1 - this.hider) as Seat;
  }
  view(seat: Seat, now = this.startAt) {
    return {
      level: this.level,
      mapName: this.map.name,
      ...(this.phase==="seek"?{patrol:this.patrol,boots:this.boots,crossing:this.crossing,stride:this.stride}:{}),
      ...(seat===this.hider?{bell:this.bell}:{}),
      ...(seat === this.seeker
        ? { watch: this.watch, alarm: this.alarm,trace:this.trace }
        : { tunnels: this.targets() }),
      round: this.round,
      phase: this.phase,
      hider: this.hider,
      seeker: this.seeker,
      rooms: this.map.rooms,
      spots: this.map.spots,
      suspicious: this.phase === "hide" ? [] : this.suspicious,
      searches: this.searches,
      attempts: 6,
      deadline: this.deadline,
      hint: this.hint,
      scores: this.scores,
      lastRound: this.lastRound,
      sound: this.sound && now - this.sound.at < 2500 ? this.sound : null,
      trail: this.trail,
      tool: this.tool,
      toolUsed: this.toolUsed,
      ...(seat === this.hider
        ? {
            ownHide: this.hiding,
            ownDecoys: this.decoys,
            movesLeft: 2 - this.moves,
            canPlayDead: !this.deadUsed,
            canFake: !this.fakeUsed,
          }
        : {}),
      history: this.history,
    };
  }
  act(seat: Seat, cmd: string, p: any, now: number) {
    if (this.result || p?.round !== this.round) throw Error("STALE");
    if (now >= this.deadline) {
      return this.tick(now);
    }
    if (cmd === "next") {
      if (this.phase !== "round-end") throw Error("INVALID");
      this.next(now);
      return true;
    }
    if (cmd === "watch") {
      if (this.phase !== "hide" || seat !== this.seeker)
        throw Error("NOT_YOUR_TURN");
      this.watch = integer(p?.room, 0, this.map.rooms.length - 1);
      return true;
    }
    if (cmd === "hide") {
      if (this.phase !== "hide" || seat !== this.hider)
        throw Error("NOT_YOUR_TURN");
      const id = integer(p?.id, 0, this.map.spots.length - 1);
      if (
        !Array.isArray(p?.decoys) ||
        p.decoys.length !== 2 ||
        new Set(p.decoys).size !== 2 ||
        p.decoys.includes(id)
      )
        throw Error("INVALID");
      this.decoys = p.decoys.map((id: unknown) =>
        integer(id, 0, this.map.spots.length - 1),
      );
      this.hiding = id;
      this.patrol=Math.max(0,this.watch)
      this.bell=this.map.spots[this.decoys[0]].room
      this.stride=0
      this.crossing=""
      this.boots=1
      // Marks hint at decoys plus three spots drawn at random; the real
      // spot is only marked when the draw happens to land on it, so the
      // seeker can no longer narrow the search to the five marks.
      this.suspicious = shuffled(
        [
          ...this.decoys,
          ...shuffled(
            this.map.spots
              .map((s) => s.id)
              .filter((s) => !this.decoys.includes(s)),
            this.seed + this.round * 17,
          ).slice(0, 3),
        ],
        this.seed + this.round * 101,
      );
      this.alarm = this.watch === this.map.spots[id].room;
      this.phase = "seek";
      this.deadline = now + 60000;
      return true;
    }
    if (this.phase !== "seek") throw Error("INVALID");
    if(cmd==="walk"){
      if(seat!==this.seeker||p.stride!==this.stride)throw Error("INVALID")
      const to=integer(p.room,0,this.map.rooms.length-1)
      if(to===this.patrol||(p.soft&&this.boots<1))throw Error("INVALID")
      const steps=this.map.rooms[this.patrol].adjacent.includes(to)?1:2
      const rings=this.bell===to
      const cost=p.soft?0:steps*(this.round>=2?2:1)+(rings?6:0)
      if(p.soft)this.boots--
      if(rings)this.bell=-1
      this.stride++
      this.patrol=to
      this.crossing=(p.soft?"轻行"+(rings?"拆铃":""):rings?"碰响门铃":"穿过走廊")+" · "+this.map.rooms[to].name+" −"+cost+" 秒"
      this.deadline-=cost*1000
      if(now>=this.deadline)this.endRound(this.hider,100,now)
      return true
    }
    if(cmd==="trace"){
      if(seat!==this.seeker||this.watch<0||this.trace>=0||!this.searches.length)throw Error("INVALID");
      const room=this.map.spots[this.hiding!].room;
      this.trace=room===this.watch?0:this.map.rooms[this.watch].adjacent.includes(room)?1:2;
      this.watch=-1;
      return true;
    }
    if (cmd === "vent") {
      const room = integer(p?.room, 0, 3);
      if (
        seat !== this.hider ||
        this.moves >= 2 ||
        !this.targets().includes(room)
      )
        throw Error("INVALID");
      const target = shuffled(
        this.map.spots.filter(
          (s) => s.room === room && !this.decoys.includes(s.id),
        ),
        this.seed + this.moves + this.round,
      )[0];
      if (!target) throw Error("INVALID");
      this.sound = { room: this.map.spots[this.hiding!].room, at: now };
      this.vent = true;
      this.moves++;
      this.hiding = target.id;
      if (room === this.watch) this.alarm = true;
      return true;
    }
    if (cmd === "move") {
      if (seat !== this.hider || this.moves >= 2) throw Error("NOT_YOUR_TURN");
      const id = integer(p?.id, 0, this.map.spots.length - 1),
        spot = this.map.spots[this.hiding!];
      if (!spot.neighbors.includes(id) || this.decoys.includes(id))
        throw Error("INVALID");
      this.hiding = id;
      if(this.map.spots[id].room===this.watch)this.alarm=true;
      this.moves++;
      // The creak no longer pins the hider: it comes from the room left,
      // the room entered or one other room, so it is a lead, not an answer.
      const to = this.map.spots[id].room,
        other = shuffled(
          [0, 1, 2, 3].filter((r) => r !== spot.room && r !== to),
          this.seed + this.round * 31 + this.moves,
        )[0];
      this.sound = {
        room: shuffled(
          [spot.room, to, other],
          this.seed + this.round * 53 + this.moves * 7,
        )[0],
        at: now,
      };
      return true;
    }
    if (cmd === "fake") {
      // A fake creak looks exactly like a real relocation to the seeker.
      if (seat !== this.hider || this.fakeUsed) throw Error("INVALID");
      this.fakeUsed = true;
      this.sound = { room: integer(p?.room, 0, 3), at: now };
      return true;
    }
    if (cmd === "tool") {
      if (seat !== this.seeker || this.toolUsed) throw Error("INVALID");
      const room = integer(p?.room, 0, 3),
        name = this.map.rooms[room].name,
        here = this.map.spots[this.hiding!].room === room,
        kind = hideScenes[this.level].tool.id;
      this.toolUsed = true;
      if (kind === "lamp") {
        const traps = this.decoys.filter(
          (d) => this.map.spots[d].room === room,
        );
        this.tool = {
          room,
          spots: traps,
          text: traps.length
            ? `${name}亮了：发现 ${traps.length} 个陷阱`
            : `${name}亮了：没有陷阱`,
        };
      } else if (kind === "firefly")
        this.tool = {
          room,
          spots: [],
          text: here
            ? `萤火虫绕着${name}打转…`
            : `萤火虫在${name}转了一圈就飞走了`,
        };
      else {
        const empty = shuffled(
          this.map.spots
            .filter((s) => s.room === room && s.id !== this.hiding)
            .map((s) => s.id),
          this.seed + now,
        ).slice(0, 2);
        this.tool = {
          room,
          spots: empty,
          text: `水晶球显示：${empty.map((id) => this.map.spots[id].name).join("、")}没有人`,
        };
      }
      return true;
    }
    if (cmd === "dead") {
      if (seat !== this.hider || this.deadUsed) throw Error("INVALID");
      this.deadUsed = true;
      this.deadActive = true;
      return true;
    }
    if (cmd !== "search" || seat !== this.seeker) throw Error("NOT_YOUR_TURN");
    const id = integer(p?.id, 0, this.map.spots.length - 1);
    if(p.stride!==undefined&&(p.stride!==this.stride||this.map.spots[id].room!==this.patrol))throw Error("INVALID")
    this.searches.push(id);
    const trailHint = () => this.trail.push({ id, hint: this.hint });
    if (this.deadActive) {
      this.hint = "很安静";
      this.deadActive = false;
    } else if (id === this.hiding) {
      this.found++;
      this.endRound(this.seeker, 110 - this.searches.length * 10, now);
      return true;
    } else if (this.decoys.includes(id)) {
      this.hint = "是个陷阱！多浪费了五秒";
      this.deadline -= 5000;
      this.decoys = this.decoys.filter((d) => d !== id);
    } else {
      const room = this.map.spots[id].room,
        hiddenRoom = this.map.spots[this.hiding!].room;
      this.hint =
        room === hiddenRoom
          ? "好像听到呼吸声"
          : this.map.rooms[room].adjacent.includes(hiddenRoom)
            ? "隔壁有动静"
            : "很安静";
    }
    trailHint();
    if (this.searches.length >= 6 || now >= this.deadline)
      this.endRound(this.hider, 100, now);
    return true;
  }
  endRound(winner: Seat, points: number, now: number) {
    this.scores[winner] += points;
    this.lastRound = {
      winner,
      points,
      id: this.hiding,
      spot:
        this.hiding === null
          ? "没有及时躲好"
          : this.map.rooms[this.map.spots[this.hiding].room].name +
            " · " +
            this.map.spots[this.hiding].name,
    };
    this.history.push(this.lastRound);
    this.phase = "round-end";
    this.deadline = now + 12000;
    this.hint = "本轮结束，交换身份再来";
  }
  next(now: number) {
    // Four rounds, so each player hides twice and seeks twice.
    if (this.round === LAST_ROUND) {
      const winner =
          this.scores[0] === this.scores[1]
            ? -1
            : this.scores[0] > this.scores[1]
              ? 0
              : 1,
        stars =
          Math.max(...this.scores) >= 330
            ? 3
            : Math.max(...this.scores) >= 200
              ? 2
              : Math.max(...this.scores) > 0 ? 1 : 0;
      this.done(
        "房间里的秘密",
        winner === -1 ? "默契平局" : `玩家 ${winner + 1} 获胜`,
        [
          `${this.scores[0]} : ${this.scores[1]}`,
          "每一次小小的动静，都是你留下的线索。",
        ],
        {
          winner,
          found: this.found,
          stars,
          score0: this.scores[0],
          score1: this.scores[1],
          level: this.level + 1,
        },
      );
      if (!stars) return;
      unlockNext(this.ctx, this.id, this.level + 1, 3);
      this.ctx.gallery("hide-seek", this.map.name + " · 捉迷藏回忆", {
        stars,
        lines: this.history.map(
          (h, i) =>
            `第${i + 1}轮：${h.spot}，玩家${h.winner + 1} ${h.points}分`,
        ),
      });
      return;
    }
    this.round++;
    this.phase = "hide";
    this.watch = -1;this.trace=-1;this.bell=-1;
    this.alarm = false;
    this.vent = false;
    this.hiding = null;
    this.decoys = [];
    this.suspicious = [];
    this.searches = [];
    this.moves = 0;
    this.deadUsed = false;
    this.deadActive = false;
    this.hint = "";
    this.sound = null;
    this.trail = [];
    this.fakeUsed = false;
    this.toolUsed = false;
    this.tool = null;
    this.deadline = now + 30000;
  }
  tick(now: number) {
    if (this.result || now < this.deadline) return false;
    if (this.phase === "round-end") this.next(now);
    else
      this.endRound(this.phase === "hide" ? this.seeker : this.hider, this.phase === "hide" ? 0 : 100, now);
    return true;
  }
  shift(ms: number) {
    super.shift(ms);
    this.deadline += ms;
    if (this.sound) this.sound.at += ms;
  }
}
