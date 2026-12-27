import { BaseEngine } from "./base";
import type { EngineContext, GameOptions } from "../../shared/games/types";
import type { Seat } from "../../shared/protocol";
import { integer } from "../../shared/text";
import { mulberry32 } from "../../shared/rng";
import {
  dealSpreads,
  type Spread,
} from "../../shared/games/fate-tarot/spreads";
import {
  tarotLight,
  tarotPass,
  tarotRounds,
  type TarotReading,
  type TarotView,
} from "../../shared/games/fate-tarot/rules";

export class FateTarot extends BaseEngine {
  private readonly deck: Spread[];
  private readonly random: () => number;
  private round = 1;
  private asker: Seat;
  private picks: [number | null, number | null] = [null, null];
  private ready: [boolean, boolean] = [false, false];
  private light = tarotLight;
  private removed: number | null = null;
  private hits = 0;
  private streak = 0;
  private best = 0;
  private readonly scores = [0, 0];
  private readonly history: TarotReading[] = [];

  constructor(
    run: string,
    options: GameOptions,
    seed: number,
    at: number,
    ctx: EngineContext,
  ) {
    super("fate-tarot", run, options, seed, at, ctx);
    this.deck = dealSpreads(seed, ctx.seen);
    this.random = mulberry32(seed + 101);
    this.asker = (seed & 1) as Seat;
  }

  view(seat: Seat, _now?: number): TarotView {
    const { question, options, chapter } = this.deck[this.round - 1];
    const reading = this.history[this.round - 1] ?? null;
    return {
      round: this.round,
      chapter,
      asker: this.asker,
      phase: reading ? "reveal" : "choose",
      question,
      options,
      mine: this.picks[seat],
      locked: [this.picks[0] !== null, this.picks[1] !== null],
      light: this.light,
      removed: this.removed,
      hits: this.hits,
      streak: this.streak,
      best: this.best,
      ready: [...this.ready],
      reading,
      history: [...this.history],
    };
  }

  act(seat: Seat, command: string, p: any, _now?: number) {
    if (this.result || p?.round !== this.round) throw Error("STALE");
    const revealed = this.history.length === this.round;
    if (command === "next") {
      if (!revealed || this.ready[seat]) throw Error("INVALID");
      this.ready[seat] = true;
      if (this.ready[0] && this.ready[1]) this.advance();
      return true;
    }
    if (revealed || this.picks[seat] !== null) throw Error("INVALID");
    if (command === "light") {
      const answer = this.picks[this.asker];
      if (seat === this.asker || answer === null) throw Error("NOT_YOUR_TURN");
      if (this.removed !== null || !this.light) throw Error("INVALID");
      const misses = [0, 1, 2].filter((index) => index !== answer);
      this.removed = misses[Math.floor(this.random() * misses.length)];
      this.light--;
      return true;
    }
    if (command !== "pick") throw Error("INVALID");
    const index = integer(p.index, 0, 2);
    if (index === this.removed) throw Error("INVALID");
    const partner = this.picks[1 - seat];
    if (partner !== null) {
      const answer = seat === this.asker ? index : partner;
      const guess = seat === this.asker ? partner : index;
      this.reveal(answer, guess);
    }
    this.picks[seat] = index;
    return true;
  }

  private reveal(answer: number, guess: number) {
    const spread = this.deck[this.round - 1];
    // Only the topic key is remembered between matches, never either
    // player's private answer or a link between their accounts and cards.
    if (!this.ctx.seen.includes(spread.id)) this.ctx.seenQuestion(spread.id);
    const hit = answer === guess;
    if (hit) {
      this.hits++;
      this.scores[1 - this.asker]++;
      this.best = Math.max(this.best, ++this.streak);
    } else this.streak = 0;
    this.history.push({
      round: this.round,
      asker: this.asker,
      question: spread.question,
      options: spread.options,
      answer,
      guess,
      hit,
      assisted: this.removed !== null,
      interpretation: spread.readings[answer],
      followUp: spread.followUp,
    });
  }

  private advance() {
    if (this.round === tarotRounds) {
      const won = this.hits >= tarotPass;
      const hints = tarotLight - this.light;
      this.done(
        "双人星图",
        won ? "心意相通" : "还差 " + (tarotPass - this.hits) + " 星",
        [
          "六次翻牌，点亮 " + this.hits + " 颗星",
          "最长连中 " + this.best + " 次，用了 " + hints + " 次星光",
        ],
        {
          won: Number(won),
          hits: this.hits,
          best: this.best,
          hints,
          score0: this.scores[0],
          score1: this.scores[1],
        },
      );
      return;
    }
    this.round++;
    this.asker = (1 - this.asker) as Seat;
    this.picks = [null, null];
    this.ready = [false, false];
    this.removed = null;
  }
}
