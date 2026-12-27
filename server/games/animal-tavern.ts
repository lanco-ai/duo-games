import { BaseEngine } from "./base";
import type { EngineContext, GameOptions } from "../../shared/games/types";
import type { Seat } from "../../shared/protocol";
import { integer } from "../../shared/text";
import { mulberry32, shuffled } from "../../shared/rng";
import {
  judgePour,
  possiblePours,
  tavernAnimals,
  tavernCapacity,
  tavernRounds,
  type TavernPlay,
  type TavernView,
} from "../../shared/games/animal-tavern/rules";

export class AnimalTavern extends BaseEngine {
  private readonly random: () => number;
  private readonly levels: number[];
  private phase: TavernView["phase"] = "role";
  private round = 1;
  private opener: Seat;
  private turn: Seat;
  private level: number;
  private roles: TavernView["roles"] = [null, null];
  private spent: [boolean, boolean] = [false, false];
  private scores: [number, number] = [0, 0];
  private caught = [0, 0];
  private bluff = [0, 0];
  private pending: { actual: number; claim: number } | null = null;
  private clue: string | null = null;
  private log: TavernPlay[] = [];
  private winner: Seat | null = null;
  private ready: [boolean, boolean] = [false, false];
  private history: Seat[] = [];

  constructor(
    run: string,
    options: GameOptions,
    seed: number,
    at: number,
    ctx: EngineContext,
  ) {
    super("animal-tavern", run, options, seed, at, ctx);
    this.random = mulberry32(seed + 17);
    // The opener alternates. Each player opens once at each fill level.
    const a = shuffled([3, 4, 5], seed);
    const b = shuffled([3, 4, 5], seed + 1);
    this.levels = a.flatMap((n, i) => [n, b[i]]);
    this.level = this.levels[0];
    this.turn = this.opener = (seed & 1) as Seat;
  }

  view(seat: Seat, _now?: number): TavernView {
    const roles: TavernView["roles"] = [...this.roles];
    if (this.phase === "role") roles[1 - seat] = null;
    return {
      phase: this.phase,
      round: this.round,
      step: this.log.length,
      turn: this.turn,
      roles,
      locked: [this.roles[0] !== null, this.roles[1] !== null],
      spent: [...this.spent],
      scores: [...this.scores],
      level: this.level,
      capacity: tavernCapacity,
      claim: this.pending?.claim ?? null,
      actual: this.turn !== seat ? (this.pending?.actual ?? null) : null,
      clue: this.turn === seat ? this.clue : null,
      log: [...this.log],
      winner: this.winner,
      ready: [...this.ready],
      history: [...this.history],
    };
  }

  act(seat: Seat, command: string, p: any, _now?: number) {
    if (this.result || p?.round !== this.round || p.step !== this.log.length)
      throw Error("STALE");
    switch (this.phase) {
      case "role":
        if (command !== "role" || this.roles[seat] !== null)
          throw Error("INVALID");
        this.roles[seat] = integer(p.index, 0, tavernAnimals.length - 1);
        if (this.roles[1 - seat] !== null) this.phase = "pour";
        break;
      case "pour": {
        if (seat !== this.turn) throw Error("NOT_YOUR_TURN");
        if (command !== "pour") throw Error("INVALID");
        const actual = integer(p.actual, 1, 4);
        const claim = integer(p.claim, 1, 4);
        if (!possiblePours(claim).includes(actual)) throw Error("INVALID");
        this.pending = { actual, claim };
        this.turn = (1 - seat) as Seat;
        this.phase = "judge";
        break;
      }
      case "judge":
        if (seat !== this.turn) throw Error("NOT_YOUR_TURN");
        if (command === "skill") {
          if (this.spent[seat]) throw Error("INVALID");
          this.clue = this.detect(this.roles[seat]!);
          this.spent[seat] = true;
        } else if (command === "judge" && typeof p.challenge === "boolean") {
          this.judge(p.challenge);
        } else throw Error("INVALID");
        break;
      case "reveal":
        if (command !== "next" || this.ready[seat]) throw Error("INVALID");
        this.ready[seat] = true;
        if (this.ready[0] && this.ready[1]) this.advance();
        break;
    }
    return true;
  }

  private detect(role: number) {
    const { actual, claim } = this.pending!;
    // At a claim of 1 or 4 there are only two adjacent options. Comparing
    // either against 2 (bear) or offering both (otter) could waste the
    // player's only skill without teaching them anything.
    if (possiblePours(claim).length === 2) return "实倒 " + actual + " 格";
    switch (role) {
      case 0:
        return actual > claim ? "对方少报了 1 格" : "对方没有少报";
      case 1:
        return actual % 2 ? "实倒是奇数" : "实倒是偶数";
      case 2:
        return actual <= 2 ? "实倒 1 或 2 格" : "实倒 3 或 4 格";
      default: {
        const other = possiblePours(claim).filter((n) => n !== actual);
        const decoy = other[Math.floor(this.random() * other.length)];
        return (
          "实倒 " +
          Math.min(actual, decoy) +
          " 或 " +
          Math.max(actual, decoy) +
          " 格"
        );
      }
    }
  }

  private judge(challenge: boolean) {
    const seat = (1 - this.turn) as Seat;
    const { actual, claim } = this.pending!;
    this.level += actual;
    const winner = judgePour(seat, this.level, challenge);
    this.log.push({
      seat,
      actual,
      claim,
      challenge,
      total: this.level,
      winner,
    });
    this.pending = null;
    this.clue = null;
    // A safe accept puts the cup in the receiver's hands. Every such
    // transfer consumes at least one of at most five empty spaces.
    if (winner === null) {
      this.phase = "pour";
      return;
    }
    this.scores[winner]++;
    if (challenge && winner === this.turn) this.caught[winner]++;
    if (!challenge && winner === seat && actual !== claim) this.bluff[winner]++;
    this.history.push(winner);
    this.winner = winner;
    this.phase = "reveal";
  }

  private advance() {
    if (this.round === tavernRounds) {
      const [a, b] = this.scores;
      this.done(
        "六杯对决",
        a + " 比 " + b,
        [
          "成功叫板 " + (this.caught[0] + this.caught[1]) + " 次",
          "虚报得手 " + (this.bluff[0] + this.bluff[1]) + " 次",
        ],
        {
          winner: a === b ? -1 : a > b ? 0 : 1,
          score0: a,
          score1: b,
          caught0: this.caught[0],
          caught1: this.caught[1],
          bluff0: this.bluff[0],
          bluff1: this.bluff[1],
        },
      );
      return;
    }
    this.round++;
    this.ready = [false, false];
    this.winner = null;
    this.level = this.levels[this.round - 1];
    this.log = [];
    this.opener = (1 - this.opener) as Seat;
    this.turn = this.opener;
    this.phase = "pour";
  }
}
