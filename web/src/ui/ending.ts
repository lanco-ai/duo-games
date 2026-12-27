import type { GameResult, Seat } from "../../../shared/protocol";

export type Ending = "win" | "loss" | "draw" | "complete" | "aborted";

function reached(value: number, target = 1): Ending {
  if (!Number.isFinite(value)) return "complete";
  return value >= target ? "win" : "loss";
}

/** Interpret the engine result for one player, independently of album awards. */
export function ending(id: string, result: GameResult, seat: Seat): Ending {
  if (result.aborted) return "aborted";
  const s = result.stats;
  // Scores can tie despite a tiebreak, or represent cards left in hand.
  if (s.winner === 0 || s.winner === 1)
    return s.winner === seat ? "win" : "loss";
  if (s.winner === -1) {
    // In cooperative Ludo the engine finishes only after both arrive.
    return id === "couple-ludo" ? "win" : "draw";
  }

  if (s.won === 0 || s.won === 1) return reached(s.won);
  if (s.endless === 1) return "complete";

  switch (id) {
    case "mind-meld":
      return reached(s.success);
    case "spot-difference":
      return reached(s.clear);
    case "coop-kitchen":
      // Before the endless flag, only the fixed engine title distinguished
      // endless kitchen and climbing runs from the corresponding levels.
      if (s.endless === undefined && result.primary.label === "厨房打烊")
        return "complete";
      return reached(s.stars);
    case "couple-jump":
      // The legacy fourth level stopped immediately at platform 14. Only
      // endless runs could reach it and then lose all remaining lives.
      if (
        s.endless === undefined &&
        s.level === 4 &&
        s.steps >= 14 &&
        s.stars === 0
      )
        return "complete";
      return reached(s.stars);
    case "survival":
      return reached(s.stars);
    case "m-arrows":
    case "m-pipes":
    case "m-pixeltrace":
      return reached(s.done);
    case "m-mazeduo":
      return reached(s.out);
    case "m-meld":
      return reached(s.met);
    case "m-bomb":
      return reached(s.defused, 3);
    case "m-campus":
      return reached(s.photos, 6);
    case "m-simon":
      return reached(s.length, 20);
    case "red-thread":
      if (s.endless === undefined && result.primary.label === "一起攀登的高度")
        return "complete";
      return "win";
    // These engines only emit a normal result after the last objective.
    case "my-eyes":
    case "puzzle-us":
    case "m-packing":
      return "win";
    default:
      // Conversation, creative and high-score games have no pass condition.
      return "complete";
  }
}
