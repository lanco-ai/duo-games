import { isExtra } from "./games/types";
import {
  validSettings,
  type Action,
  type ErrCode,
  type RoomView,
  type Seat,
} from "./protocol";
// Games whose clock keeps running: they pause while a player is away.
const FOREGROUND = new Set([
  "red-thread",
  "heart-bounce",
  "puck-sling",
  "m-quickdraw",
  "m-stopwatch",
  "m-tug",
  "m-whack",
  "m-pat7",
  "m-hotpotato",
  "m-snake",
  "m-melon",
  "m-campus",
]);
export function requiresForeground(gameId: string | undefined) {
  return !!gameId && FOREGROUND.has(gameId);
}

export function readyBlockReason(room: RoomView) {
  if (!room.online.every(Boolean)) return "PARTNER_OFFLINE";
  if (requiresForeground(room.proposal?.gameId) && room.away.some(Boolean))
    return "FOREGROUND_REQUIRED";
}

export function transition(
  room: RoomView,
  seat: Seat,
  a: Action,
  now: number,
): { room: RoomView; error?: ErrCode; changed?: boolean; start?: boolean } {
  const r = structuredClone(room),
    fail = (error: ErrCode) => ({ room, error });
  const reset = () => {
    r.phase = r.profiles[1] ? "lobby" : "waiting";
    delete r.series;
    r.proposal = null;
    r.ready = [false, false];
    r.rematch = [false, false];
    r.startAt = null;
    r.pauseDeadline = null;
    r.result = null;
  };
  switch (a.type) {
    case "nextStop":
      // A proposal is tied to one result. Two players choosing simultaneously
      // must never replace the first invitation or skip the other player's consent.
      if (r.phase !== "result" || !r.result?.endedAt || r.result.endedAt !== a.endedAt ||
          r.result.aborted || !r.result.stats.postmark) return fail("STALE");
      if (a.gameId !== "talk-cards" && !isExtra(a.gameId)) return fail("UNAVAILABLE");
      reset();
      r.phase = "proposed";
      r.proposal = { gameId: a.gameId, by: seat };
      break;
    case "propose":
      if (a.gameId !== "talk-cards" && !isExtra(a.gameId))
        return fail("UNAVAILABLE");
      if (!["waiting", "lobby", "proposed"].includes(r.phase))
        return fail("INVALID");
      if (
        r.phase === "proposed" &&
        r.proposal?.gameId === a.gameId &&
        r.proposal.by !== seat
      ) {
        r.phase = "intro";
        r.ready = [false, false];
      } else {
        r.phase = "proposed";
        r.proposal = { gameId: a.gameId, by: seat };
      }
      break;
    case "accept":
      if (r.phase !== "proposed") return { room };
      if (!r.profiles[1] || r.proposal?.by === seat) return fail("INVALID");
      r.phase = "intro";
      r.ready = [false, false];
      break;
    case "decline":
      if (r.phase !== "proposed") return { room };
      reset();
      break;
    case "cancel":
      if (r.phase !== "intro") return { room };
      reset();
      break;
    case "settings":
      if (
        r.phase !== "intro" ||
        r.proposal?.by !== seat ||
        !validSettings(a.settings)
      )
        return fail("INVALID");
      r.settings = a.settings;
      r.ready = [false, false];
      break;
    case "ready":
      if (r.phase !== "intro") return { room };
      if (r.ready[seat]) return { room };
      const blocked = readyBlockReason(r);
      if (blocked) return fail(blocked);
      r.ready[seat] = true;
      if (r.ready.every(Boolean)) {
        r.phase = "countdown";
        r.startAt = now + 3500;
        return { room: r, changed: true, start: true };
      }
      break;
    case "rematch":
      if (r.phase !== "result") return { room };
      r.rematch[seat] = true;
      if (r.rematch.every(Boolean)) {
        if (
          r.series &&
          (r.series.rounds >= 3 || Math.max(...r.series.wins) >= 2)
        )
          delete r.series;
        r.phase = "intro";
        r.ready = [false, false];
        r.rematch = [false, false];
        r.result = null;
      }
      break;
    case "lobby":
      if (!["result", "paused"].includes(r.phase)) return fail("INVALID");
      reset();
      break;
    default:
      return fail("INVALID");
  }
  return { room: r, changed: true };
}
