// Server-side list of every mini game's rules.
import type { MiniDef } from "./kit";
import * as board1 from "./games/board1";
import * as board2 from "./games/board2";

export const miniDefs: MiniDef[] = [
  ...Object.values(board1),
  ...Object.values(board2),
] as MiniDef[];
export const miniDef = (id: string) => miniDefs.find((d) => d.id === id);
