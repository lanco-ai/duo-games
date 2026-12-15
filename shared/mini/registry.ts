// Server-side list of every mini game's rules.
import type { MiniDef } from "./kit";
import * as board1 from "./games/board1";
import * as board2 from "./games/board2";
import * as minds from "./games/minds";
import * as coop from "./games/coop";

export const miniDefs: MiniDef[] = [
  ...Object.values(board1),
  ...Object.values(board2),
  ...Object.values(minds),
  ...Object.values(coop).filter((x) => typeof x === "object"),
] as MiniDef[];
export const miniDef = (id: string) => miniDefs.find((d) => d.id === id);
