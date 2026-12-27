import { labs57 } from "./labs57";
import { stories57 } from "./stories57";
import { tables57 } from "./tables57";
// Server-side list of every mini game's rules.
import type { MiniDef } from "./kit";
import * as board1 from "./games/board1";
import * as board2 from "./games/board2";
import * as minds from "./games/minds";
import * as coop from "./games/coop";
import * as board3 from "./games/board3";
import * as cards from "./games/cards";
import * as chat from "./games/chat";
import * as action from "./games/action";
import * as coop2 from "./games/coop2";
import * as finale from "./games/finale";
import * as trend from "./games/trend";
import * as arena from "./games/arena";
import * as campus from "./games/campus";

const definitions: MiniDef[] = [
  ...Object.values(board1),
  ...Object.values(board2),
  ...Object.values(minds),
  ...Object.values(coop).filter((x) => typeof x === "object"),
  ...Object.values(board3),
  ...Object.values(cards),
  ...Object.values(chat),
  ...Object.values(action).filter((x) => !!x && typeof x === "object" && "init" in x),
  ...Object.values(coop2).filter((x) => typeof x === "object"),
  ...Object.values(finale),
  ...Object.values(trend),
  ...Object.values(arena).filter((x) => !!x && typeof x === "object" && "init" in x),
  ...Object.values(campus).filter((x) => !!x && typeof x === "object" && "init" in x),
] as MiniDef[];
export const miniDefs = definitions.map(labs57).map(tables57).map(stories57);
export const miniDef = (id: string) => miniDefs.find((d) => d.id === id);
