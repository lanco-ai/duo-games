import { BaseEngine } from "./base";
import type { Seat } from "../../shared/protocol";
import type { EngineContext, GameOptions } from "../../shared/games/types";
import {
  CARD_NAMES,
  SECONDS,
  TURNS,
  newGame,
  resolve,
  flooded,
  validPlay,
  winner,
  type Play,
  type TideState,
} from "../../shared/games/tide/rules";

// 揭晓后留给两人看结算动画的时间，再开始下一回合的倒计时
const REVEAL_MS = 3000;

export class TideChess extends BaseEngine {
  state: TideState;
  docks:[number,number]=[-1,-1];
  previous:[number,number]=[-1,-1];
  freight:[number,number]=[0,0];
  picks: [Play | null, Play | null] = [null, null];
  deadline: number;
  constructor(
    run: string,
    o: GameOptions,
    seed: number,
    at: number,
    c: EngineContext,
  ) {
    super("tide-chess", run, o, seed, at, c);
    this.state = { ...newGame(seed), helm: [true, true], shells: [true, true] };
    this.deadline = at + SECONDS * 1000;
  }
  view(seat: Seat) {
    const s = this.state,
      other = (1 - seat) as Seat;
    return {
      turn: s.turn,
      dock:this.docks[seat],previous:this.previous,freight:this.freight,
      tides: s.tides,
      helm: s.helm,
      shells: s.shells,
      board: s.board,
      hand: s.hands[seat],
      deck: s.decks[seat].length,
      otherHand: s.hands[other].length,
      scores: s.scores,
      picked: [!!this.picks[0], !!this.picks[1]],
      pick: this.picks[seat],
      last: s.history.at(-1) ?? null,
      deadline: this.deadline,
    };
  }
  act(seat: Seat, cmd: string, p: any, now: number) {
    if (this.result || p?.turn !== this.state.turn) throw new Error("STALE");
    if (now > this.deadline + 400) throw new Error("STALE");
    if (cmd === "play") {
      const play: Play = {
        card: p.card,
        at: p.at,
        to: p.to,
        ...(p.trim !== undefined ? { trim: p.trim } : {}),
        ...(p.shell !== undefined ? { shell: p.shell } : {}),
      };
      if (!validPlay(this.state, seat, play)) throw new Error("INVALID");
      const dock=p.dock===undefined?(this.previous[seat]+1)%3:p.dock;
      if(!Number.isInteger(dock)||dock<0||dock>=3||(this.state.turn>=4&&this.previous[seat]===dock))throw Error("INVALID");
      this.docks[seat]=dock;
      this.picks[seat] = play;
      if (this.picks[0] && this.picks[1]) this.advance(now);
      return true;
    }
    if (cmd === "retract") {
      if (!this.picks[seat]) throw new Error("INVALID");
      this.picks[seat] = null;
      this.docks[seat]=-1;
      return true;
    }
    throw new Error("INVALID");
  }
  advance(now: number) {
    this.state = resolve(this.state, this.picks);
    // Real-time convoy bids remain private until both cards have resolved.
    const log=this.state.history.at(-1)!;
    const load=[0,0];
    log.board.forEach((p,i)=>{
      if(!p||p.kind==="stone"||Math.floor(i%6/2)!==this.docks[p.owner])return;
      if((p.kind==="coral")===flooded(log.board,i,log.tide))load[p.owner]++;
    });
    this.freight=[0,0];
    for(const q of [0,1] as const){
      const conflict=this.docks[0]===this.docks[1];
      if(!load[q]||(conflict&&load[q]<=load[1-q]))continue;
      const bonus=log.turn>=8?Math.min(load[q],3)+1:2;
      this.freight[q]=bonus;
      this.state.scores[q]+=bonus;
      log.gained[q]+=bonus;
    }
    this.previous=this.docks;
    this.docks=[-1,-1];
    this.picks = [null, null];
    this.deadline = now + REVEAL_MS + SECONDS * 1000;
    if (this.state.turn < TURNS) return;
    const s = this.state,
      w = winner(s);
    const count = (seat: Seat, card: string) =>
      s.history.filter((h) => h.plays[seat]?.card === card).length;
    this.done(
      w < 0 ? "平分秋色" : "潮水退去",
      `${s.scores[0]} : ${s.scores[1]}`,
      [
        w < 0
          ? "一样多的光，一样深的海。"
          : s.scores[0] !== s.scores[1]
            ? `玩家 ${w + 1} 赢了 ${Math.abs(s.scores[0] - s.scores[1])} 分`
            : `同分，玩家 ${w + 1} 最后一回合拿得更多`,
        `打得最多的牌：${
          CARD_NAMES[
            (["lamp", "coral", "stone", "boat", "net", "wave"] as const).reduce(
              (a, b) =>
                count(0, b) + count(1, b) > count(0, a) + count(1, a) ? b : a,
            )
          ]
        }`,
      ],
      {
        variety: new Set(
          s.history.flatMap((h) => h.plays.map((p) => p?.card).filter(Boolean)),
        ).size,
        winner: w,
        score0: s.scores[0],
        score1: s.scores[1],
      },
    );
  }
  tick(now: number) {
    if (this.result || now <= this.deadline + 400) return false;
    this.advance(now);
    return true;
  }
  shift(ms: number) {
    super.shift(ms);
    this.deadline += ms;
  }
}
