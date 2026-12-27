import type { MiniDef } from "./kit";
import * as market from "./table-market";
import * as hands from "./table-hands";
import * as lines from "./table-lines";
import * as routes from "./table-routes";
const replacement = new Map<string, MiniDef>(
  [
    ...Object.values(market),
    ...Object.values(hands),
    ...Object.values(lines),
    ...Object.values(routes),
  ].map((d) => [d.id, d as MiniDef]),
);
export function tables57(d: MiniDef): MiniDef {
  return replacement.get(d.id) ?? d;
}
