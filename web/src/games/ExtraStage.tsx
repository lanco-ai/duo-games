import "./table.css";
import { lazy, Suspense } from "preact/compat";
import "./couple.css";
import "./classic-boards.css";
import type { GameProps } from "./common";
const components = {
  "draw-guess": lazy(() => import("./Draw")),
  "mind-meld": lazy(() => import("./Mind")),
  "know-me": lazy(() => import("./Know")),
  gomoku: lazy(() => import("./Gomoku")),
  "red-thread": lazy(() => import("./RedThread")),
  "my-eyes": lazy(() => import("./Eyes")),
  "heart-bounce": lazy(() => import("./Bounce")),
  "puzzle-us": lazy(() => import("./Puzzle")),
  heartbeat: lazy(() => import("./Heartbeat")),
  survival: lazy(() => import("./Survival")),
  "spot-difference": lazy(() => import("./Difference")),
  "coop-kitchen": lazy(() => import("./Kitchen")),
  "couple-ludo": lazy(() => import("./Ludo")),
  "hide-seek": lazy(() => import("./HideSeek")),
  "couple-jump": lazy(() => import("./Jump")),
  "puck-sling": lazy(() => import("./Sling")),
  "love-slots": lazy(() => import("./Slots")),
  "fate-tarot": lazy(() => import("./FateTarot")),
  "animal-tavern": lazy(() => import("./AnimalTavern")),
  "tide-chess": lazy(() => import("./Tide")),
};
const MiniStage = lazy(() => import("./MiniStage"));
export default function ExtraStage(p: GameProps) {
  const Component = p.view.kind.startsWith("m-")
    ? MiniStage
    : components[p.view.kind as keyof typeof components];
  const local = p.local;
  return (
    <Suspense fallback={<p class="stage-loading">两个人的游戏，马上就好…</p>}>
      {p.view.kind === "know-me" && local?.view ? (
        <div class="dual-blind">
          <Component key={p.view.run + "-0"} {...p} local={undefined} />
          <Component
            key={p.view.run + "-1"}
            {...p}
            seat={local.seat}
            view={local.view}
            send={local.send}
            transport={local.transport}
            token={local.token}
            local={undefined}
          />
        </div>
      ) : (
        <Component key={p.view.run} {...p} />
      )}
    </Suspense>
  );
}
