import "./strategy.css";
import type { ComponentChildren } from "preact";
import type { MiniView, Block } from "../../../shared/mini/kit";
import type { Seat } from "../../../shared/protocol";
import { StrategyCards } from "./StrategyCards";
import { RouteTables } from "./RouteTables";
import { ExpeditionBoards } from "./ExpeditionBoards";
import type { Expedition } from "../../../shared/mini/expedition";

export type Game = {
  id: string;
  v: MiniView;
  seat: Seat;
  off: boolean;
  me: string;
  ta: string;
  act: (cmd: string, p?: any) => Promise<void>;
  children?: ComponentChildren;
};
export type Grid = Extract<Block, { b: "grid" }>;
export function StrategyTables(props: Game) {
  const { id, v } = props;
  const grids = v.blocks.filter((b): b is Grid => b.b === "grid");
  const name = id.slice(2);
  const expedition = (v as MiniView & { expedition?: Expedition }).expedition;
  if (expedition)
    return (
      <ExpeditionBoards
        key={id + "-" + v.turn}
        {...props}
        grids={grids}
        scene={expedition}
      />
    );
  const cards = [
    "treasure",
    "blackjack",
    "oldmaid",
    "gofish",
    "yacht",
    "shutbox",
    "sevens",
    "crazy8",
  ].includes(name);
  if (cards)
    return (
      <StrategyCards
        key={id + "-" + v.turn + "-" + v.round}
        {...props}
        grids={grids}
      />
    );
  return <RouteTables {...props} grid={grids[0]} />;
}
