import { BaseEngine } from "./base";
import type { Seat } from "../../shared/protocol";
import type { EngineContext, GameOptions } from "../../shared/games/types";
import {
  commitment,
  commit,
  committedView,
  type Commitment,
} from "../../shared/commit-reveal";
import { normalize, text, integer } from "../../shared/text";
import { shuffled } from "../../shared/rng";
import { questions, type Question } from "../../shared/content/questions";
import { radarStats } from "../../shared/games/radar";
export class MindMeld extends BaseEngine {
  pending = commitment<string>();
  history: [string, string][] = [];
  agrees: [boolean, boolean] = [false, false];
  deadline = 0;
  extended = false;
  beacons = [2, 2];
  clue = 0;
  axis = -1;
  lens=-1;
  chord=[-1,-1];
  duets=0;
  get tuned(){return !this.chord.includes(-1) && this.chord[0]===this.chord[1]}
  get band(){return this.history.length<3?4:this.history.length<6?5:6}

  constructor(
    run: string,
    o: GameOptions,
    seed: number,
    at: number,
    c: EngineContext,
  ) {
    super("mind-meld", run, o, seed, at, c);
    this.deadline = Number(o.seconds) ? at + Number(o.seconds) * 1000 : 0;
  }
  view(seat: Seat) {
    return {
      round: this.history.length,
      chord: this.chord.map((x,i)=>i===seat||!this.chord.includes(-1)?x:-1),
      voted:this.chord.map(n=>n!==-1),tuned:this.tuned,band:this.band,duets:this.duets,
      axis: this.axis,
      lens:this.lens,
      beacons: this.beacons,
      clue: this.clue,
      topic: this.options.topic || "自由联想",
      history: this.history,
      ...committedView(this.pending, seat),
      agrees: this.agrees,
      deadline: this.deadline,
    };
  }
  act(seat: Seat, cmd: string, p: any, now: number) {
    if (this.result) throw new Error("INVALID");
    if(cmd==="chord"){
      if(p?.round!==this.history.length||this.history.length>=10||this.pending.answers.some(x=>x!==null)||this.chord[seat]!==-1||(this.deadline&&now>=this.deadline))throw Error("STALE");
      this.chord[seat]=integer(p.i,0,this.band-1);
      // Matching symbols win another sound probe. A miss gives the partners a concrete pair of prompts.
      if(this.tuned){this.duets++;this.beacons=this.beacons.map(n=>Math.min(n+1,3))}
      return true;
    }
    if (cmd === "axis" || cmd === "beam" || cmd==="lens") {
      if (
        p?.round !== this.history.length ||
        this.history.length >= 10 ||
        this.pending.revealAt ||
        this.pending.answers[seat] !== null ||
        (this.deadline && now > this.deadline + 400)
      )
        throw Error("STALE");
      if (cmd === "axis") {
        if (
          seat !== this.history.length % 2 ||
          this.axis !== -1 ||
          this.pending.answers.some((a) => a !== null)
        )
          throw Error("INVALID");
        this.axis = integer(p.i, 0, 2);
      } else if(cmd==="lens"){
        if(this.axis<0||this.lens!==-1||seat===this.history.length%2||this.pending.answers.some(a=>a!==null))throw Error("INVALID");
        this.lens=integer(p.i,0,2);
      } else {
        const word = this.pending.answers[1 - seat];
        if (!word || !this.beacons[seat] || this.clue) throw Error("INVALID");
        this.beacons[seat]--;
        this.clue = [...normalize(word)].length;
      }
      return true;
    }
    if (cmd === "submit") {
      if (
        this.history.length >= 10 ||
        p?.round !== this.history.length ||
        this.pending.revealAt
      )
        throw new Error("STALE");
      if (this.chord.includes(-1)) throw Error("INVALID");
      const word = text(p.word, 16),
        norm = normalize(word);
      if (
        !(
          /^[\p{Script=Han}]{1,8}$/u.test(norm) || /^[a-z0-9]{1,16}$/.test(norm)
        ) ||
        this.history.flat().some((w) => normalize(w) === norm)
      )
        throw new Error("INVALID");
      if (this.deadline && now > this.deadline + 400)
        throw new Error("INVALID");
      commit(this.pending, seat, word, now);
      this.agrees = [false, false];
      return true;
    }
    if (
      cmd === "finish" &&
      this.history.length === 10 &&
      !this.pending.revealAt
    ) {
      this.complete(false);
      return true;
    }
    if (cmd === "agree") {
      if (
        !this.history.length ||
        p?.round !== this.history.length ||
        this.pending.answers.some((a) => a !== null)
      )
        throw new Error("INVALID");
      this.agrees[seat] = true;
      if (this.agrees.every(Boolean)) this.complete(true);
      return true;
    }
    throw new Error("INVALID");
  }
  radar(success = false) {
    return radarStats(
      this.history.map((pair, i) => ({
        tag: String(this.options.topic || "自由联想"),
        points:
          normalize(pair[0]) === normalize(pair[1]) ||
          (success && i === this.history.length - 1)
            ? 1
            : 0,
        max: 1,
      })),
    );
  }
  complete(success: boolean) {
    this.done(
      success ? "心有灵犀" : "差一点点，但聊得很开心",
      this.history.length + " 轮",
      [
        success
          ? "两个不同的念头，终于走到了一起。"
          : "每一步联想，都是靠近彼此的路。",
      ],
      {
        duets:this.duets,
        rounds: this.history.length,
        success: success ? 1 : 0,
        ...this.radar(success),
      },
    );
    this.ctx.gallery("chain", "我们的灵犀链", {
      history: this.history,
      success,
    });
  }
  tick(now: number) {
    if (this.result) return false;
    if (this.pending.revealAt && now >= this.pending.revealAt) {
      const pair = this.pending.answers as [string, string];
      this.history.push(pair);
      this.clue = 0;
      this.axis = -1;this.lens=-1;this.chord=[-1,-1];
      this.pending = commitment();
      this.agrees = [false, false];
      this.extended = false;
      // Give both players a moment to read the reveal (and decide whether
      // to tap "算我们一样") before the next word's clock starts.
      this.deadline = Number(this.options.seconds)
        ? now + 4000 + Number(this.options.seconds) * 1000
        : 0;
      if (normalize(pair[0]) === normalize(pair[1])) this.complete(true);
      else if (this.history.length >= 10) this.deadline = 0;
      return true;
    }
    if (this.deadline && now > this.deadline + 400 && !this.pending.revealAt) {
      // One late word gets one more full turn of the clock before the run ends.
      if (!this.extended) {
        this.extended = true;
        this.deadline = now + Number(this.options.seconds) * 1000;
        return true;
      }
      // A missing word remains visibly missing, never silently invent an answer.
      this.done(
        "这一轮先歇一歇",
        this.history.length + " 轮",
        ["没有在限时内写完，换个词再来一次吧。"],
        { rounds: this.history.length, success: 0, ...this.radar() },
      );
      return true;
    }
    return false;
  }
  shift(ms: number) {
    super.shift(ms);
    if (this.deadline) this.deadline += ms;
    if (this.pending.revealAt) this.pending.revealAt += ms;
  }
}
export type Answer = number | string | number[];
export function answerValid(q: Question, a: any): a is Answer {
  if (q.type === "choice") return Number.isInteger(a) && a >= 0 && a < 4;
  if (q.type === "slider") return Number.isInteger(a) && a >= 0 && a <= 100;
  if (q.type === "rank")
    return (
      Array.isArray(a) &&
      a.length === 4 &&
      new Set(a).size === 4 &&
      a.every((n) => Number.isInteger(n) && n >= 0 && n < 4)
    );
  return (
    typeof a === "string" &&
    a.trim().length > 0 &&
    [...a].length <= 120 &&
    !/[\u0000-\u001f]/.test(a)
  );
}
export function score(q: Question, a: Answer, b: Answer) {
  if (q.type === "choice") return a === b ? 10 : 0;
  if (q.type === "slider") {
    const d = Math.abs(Number(a) - Number(b));
    return d <= 15 ? 10 : d <= 30 ? 5 : 0;
  }
  if (q.type === "rank")
    return (a as number[]).reduce(
      (sum, x, i) => sum + (x === (b as number[])[i] ? 2.5 : 0),
      0,
    );
  return 0;
}
export class KnowMe extends BaseEngine {
  order: Question[];
  tokens = [2, 2];
  omit=-1;
  charts=[true,true];
  lane=-1;
  get offers(){return this.options.mode==="blind"?[]:this.order.slice(this.idx,this.idx+3)}
  stakes = [false, false];
  stars = 0;
  lastGain = 0;
  get tier() {
    return Math.floor((this.idx * 3) / this.order.length) + 1;
  }
  idx = 0;
  pending: Commitment<Answer> = commitment();
  phase: "answer" | "grade" | "revealed" = "answer";
  points = 0;
  deadline = 0;
  history: {
    question: Question;
    answers: Answer[];
    score: number;
    hero: Seat;
  }[] = [];
  constructor(
    run: string,
    o: GameOptions,
    seed: number,
    at: number,
    c: EngineContext,
  ) {
    super("know-me", run, o, seed, at, c);
    const custom = c.custom
      .filter((x) => x.kind === "question")
      .map(
        (x) =>
          ({
            ...x.data,
            id: x.id,
            cat: "我们的题",
            type: x.data.options?.length ? "choice" : "text",
          }) as Question,
      );
    const pool = [
      ...questions.filter((q) => (o.categories as string[]).includes(q.cat)),
      ...custom,
    ].filter((q) => o.mode !== "blind" || q.type === "choice");
    const unused = pool.filter((q) => !c.seen.includes(q.id));
    this.order = shuffled(o.unused ? unused : pool, seed).slice(
      0,
      Number(o.count),
    );
    if (!this.order.length) throw new Error("INVALID");
    if (o.mode === "blind") this.deadline = at + 5000;
  }
  view(seat: Seat, now = Date.now()) {
    const visible = committedView(this.pending, seat);
    if (this.options.mode === "blind" && now < this.deadline)
      visible.answers = null;
    return {
      idx: this.idx,
      total: this.order.length,
      hero: this.idx % 2,
      tier: this.tier,
      omit:this.omit,chart:this.charts[seat],
      stars: this.stars,
      lastGain: this.lastGain,
      tokens: this.tokens[seat],
      stake: this.stakes[seat],
      bets: this.phase === "revealed" ? this.stakes : null,
      lane:this.lane,
      offers:this.offers.map((q,i)=>({name:q.cat,kind:q.type,bounty:(i+1)*this.tier})),
      question: this.order[this.idx],
      phase: this.phase,
      ...visible,
      mode: this.options.mode,
      deadline: this.deadline,
      points: this.points,
      history: this.history.slice(-3),
    };
  }
  act(seat: Seat, cmd: string, p: any, now: number) {
    if (p?.idx !== this.idx || this.result) throw new Error("STALE");
    if(cmd==="deal"){
      if(this.phase!=="answer"||seat!==this.idx%2||this.lane!==-1||this.pending.answers.some(x=>x!==null)||this.omit!==-1||!this.offers.length)throw Error("INVALID");
      const i=integer(p.i,0,this.offers.length-1);
      const [choice]=this.order.splice(this.idx+i,1);
      this.order.splice(this.idx,0,choice);
      this.lane=i;
      return true;
    }
    if ((cmd === "submit" || cmd === "omit") && this.lane < 0 && this.offers.length) throw Error("INVALID");
    if(cmd==="omit"){
      const q=this.order[this.idx];
      if(this.options.mode==="blind"||q.type!=="choice"||!q.options||q.options.length<3||!this.charts[seat]||this.omit!==-1||this.phase!=="answer"||seat!==this.idx%2||this.pending.answers.some(a=>a!==null))throw Error("INVALID");
      this.omit=integer(p.i,0,q.options.length-1);
      this.charts[seat]=false;
      return true;
    }
    if (cmd === "submit") {
      if (
        this.phase !== "answer" ||
        !answerValid(this.order[this.idx], p.answer) ||
        (this.omit>=0&&(p.answer===this.omit||p.star===true)) ||
        (this.options.mode === "blind" && now >= this.deadline)
      )
        throw new Error("INVALID");
      if (p.star === true && !this.tokens[seat]) throw Error("INVALID");
      commit(this.pending, seat, p.answer, now);
      if (p.star === true) {
        this.stakes[seat] = true;
        this.tokens[seat]--;
      }
      if (this.options.mode === "blind" && this.pending.revealAt)
        this.pending.revealAt = this.deadline;
      return true;
    }
    if (cmd === "grade") {
      if (
        this.phase !== "grade" ||
        seat !== this.idx % 2 ||
        ![0, 5, 10].includes(p.score)
      )
        throw new Error("INVALID");
      this.record(p.score);
      return true;
    }
    if (cmd === "next") {
      if (this.phase !== "revealed") throw new Error("INVALID");
      if (this.idx + 1 === this.order.length) {
        const percent = Math.round(
          (this.points / (this.order.length * 10)) * 100,
        );
        const surprises = this.history
          .filter((x) => x.score < 10)
          .sort(
            (a, b) =>
              a.score - b.score ||
              (b.question.type === "slider"
                ? Math.abs(Number(b.answers[0]) - Number(b.answers[1]))
                : 0) -
                (a.question.type === "slider"
                  ? Math.abs(Number(a.answers[0]) - Number(a.answers[1]))
                  : 0),
          )
          .slice(0, 3);
        this.done(
          "你们的默契指数",
          percent + "%",
          [
            "共同点亮了 " + this.stars + " 颗星",
            ...(surprises.length
              ? surprises.map((x) => x.question.text + " · " + x.score + "/10")
              : ["每一道都猜中了，今天也很懂彼此。"]),
          ],
          {
            stars: this.stars,
            points: this.points,
            total: this.order.length,
            percent,
            ...radarStats(
              this.history.map((h) => ({
                tag: h.question.cat,
                points: h.score,
                max: 10,
              })),
            ),
          },
        );
      } else {
        this.idx++;this.omit=-1;this.lane=-1;
        this.stakes = [false, false];
        this.lastGain = 0;
        this.phase = "answer";
        this.pending = commitment();
        if (this.options.mode === "blind") this.deadline = now + 5000;
      }
      return true;
    }
    throw new Error("INVALID");
  }
  record(points: number) {
    const count = this.stakes.filter(Boolean).length;
    this.lastGain =
      points === 10
        ? this.tier * (1 + count * count)
        : -Math.min(this.stars, count);
    if(this.lane>0)this.lastGain=points===10?this.lastGain+this.lane*this.tier:Math.max(-this.stars,this.lastGain-this.lane);
    this.stars += this.lastGain;
    this.points += points;
    this.history.push({
      question: this.order[this.idx],
      answers: this.pending.answers as Answer[],
      score: points,
      hero: (this.idx % 2) as Seat,
    });
    this.ctx.seenQuestion(this.order[this.idx].id);
    this.phase = "revealed";
  }
  tick(now: number) {
    if (
      this.options.mode === "blind" &&
      this.phase === "answer" &&
      now >= this.deadline
    ) {
      const a = this.pending.answers;
      this.pending.revealAt = this.deadline;
      this.record(
        a[0] === null || a[1] === null
          ? 0
          : score(this.order[this.idx], a[0], a[1]),
      );
      return true;
    }
    if (
      this.phase === "answer" &&
      this.pending.revealAt &&
      now >= this.pending.revealAt
    ) {
      const q = this.order[this.idx];
      if (q.type === "text") this.phase = "grade";
      else this.record(score(q, ...(this.pending.answers as [Answer, Answer])));
      return true;
    }
    return false;
  }
  shift(ms: number) {
    super.shift(ms);
    if (this.pending.revealAt) this.pending.revealAt += ms;
    if (this.deadline) this.deadline += ms;
  }
}
