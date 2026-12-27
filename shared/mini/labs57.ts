import type { MiniDef } from "./kit";
import * as craft from "./lab/craft";
import * as arcade from "./lab/arcade";
import * as expedition from "./lab/expedition";
import * as atelier from "./lab/atelier";

const rules = new Map<string, MiniDef>(
  [
    craft.lights,
    craft.stack,
    craft.slider,
    craft.sudoku,
    ...Object.values(arcade),
    ...Object.values(expedition),
    atelier.coins,
    atelier.nonogram,
    atelier.pixeltrace,
    atelier.forge,
  ].map((d) => [d.id, d as MiniDef]),
);
export const labs57 = (d: MiniDef): MiniDef => rules.get(d.id) ?? d;
