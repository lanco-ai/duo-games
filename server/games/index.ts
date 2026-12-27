import type {
  ExtraId,
  GameOptions,
  EngineContext,
  Engine,
} from "../../shared/games/types";
import { MindMeld, KnowMe } from "./conversation";
import { Gomoku } from "./gomoku";
import { DrawGuess } from "./draw";
import { MyEyes } from "./maze";
import { Puzzle } from "./puzzle";
import { Heartbeat } from "./heartbeat";
import { RedThread, HeartBounce } from "./action";
import {
  Survival,
  SpotDifference,
  CoupleLudo,
  CoupleJump,
} from "./couple-puzzles";
import { CoopKitchen, HideSeek } from "./couple-action";
import { PuckSling } from "./puck-sling";
import { LoveSlots } from "./slots";
import { FateTarot } from "./fate-tarot";
import { AnimalTavern } from "./animal-tavern";
import { TideChess } from "./tide";
import { MiniEngine } from "./mini";
import { isMini } from "../../shared/mini/meta";
export function createGame(
  id: ExtraId,
  run: string,
  options: GameOptions,
  seed: number,
  at: number,
  ctx: EngineContext,
): Engine {
  if (isMini(id)) return new MiniEngine(id, run, options, seed, at, ctx);
  const constructor = {
    "mind-meld": MindMeld,
    "know-me": KnowMe,
    gomoku: Gomoku,
    "draw-guess": DrawGuess,
    "my-eyes": MyEyes,
    "puzzle-us": Puzzle,
    heartbeat: Heartbeat,
    "red-thread": RedThread,
    "heart-bounce": HeartBounce,
    survival: Survival,
    "spot-difference": SpotDifference,
    "coop-kitchen": CoopKitchen,
    "couple-ludo": CoupleLudo,
    "hide-seek": HideSeek,
    "couple-jump": CoupleJump,
    "puck-sling": PuckSling,
    "love-slots": LoveSlots,
    "tide-chess": TideChess,
    "fate-tarot": FateTarot,
    "animal-tavern": AnimalTavern,
  }[id as Exclude<ExtraId, `m-${string}`>];
  return new constructor(run, options, seed, at, ctx);
}
