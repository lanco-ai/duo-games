import {
  recipes,
  type Recipe,
  type FoodKind,
} from "../../../shared/games/coop-kitchen/levels";

type Food = { kind: FoodKind; stage: string };
type Plate = { kind: "plate"; foods: Food[]; dirty: boolean };
type Item = Food | Plate | null;
const ingredient = (food: Food) => food.kind + ":" + food.stage;

// Choose a single compatible plate. Pieces on different plates cannot
// count towards one delivery, even if the ingredients would add up.
export function prepGuide(
  kind: Recipe,
  plates: (Plate | null)[],
  held: Item,
  boards: (Food | null)[],
  handoffs: Item[],
  barSide?: "left" | "right",
) {
  const needed: readonly string[] = recipes[kind].foods;
  const compatible = (plate: Plate | null) =>
    !!plate &&
    !plate.dirty &&
    plate.foods.every((food) => needed.includes(ingredient(food)));
  const best = plates
    .map((plate, i) => ({ plate, id: "plate" + i }))
    .filter((x) => compatible(x.plate))
    .sort(
      (a, b) =>
        b.plate!.foods.length - a.plate!.foods.length ||
        (barSide === "right"
          ? Number(b.id === "plate1") - Number(a.id === "plate1")
          : 0),
    )[0];
  const plate = held?.kind === "plate" && compatible(held) ? held : best?.plate;
  const done = plate?.foods.length ?? 0;
  const missing = needed.filter(
    (f) => !plate?.foods.some((x) => ingredient(x) === f),
  );
  const step = (task: string, ...stations: string[]) => ({
    task,
    stations,
    done,
  });
  const passTask = () => step("交给吧台另一侧", "handoff0", "handoff1");
  const unavailable = () => (barSide ? passTask() : step("点匹配的订单"));
  if (held?.kind === "plate") {
    if (held.dirty) return step("先洗盘子", "sink");
    if (!missing.length && compatible(held))
      return barSide === "left" ? passTask() : step("端去出餐", "serve");
    return step("把盘子放回台面", "plate0", "plate1");
  }
  if (held) {
    if (held.stage === "burned") return step("清掉焦糊食材", "trash");
    if (!missing.some((x) => x.startsWith(held.kind + ":")))
      return unavailable();
    if (held.stage === "raw" && held.kind !== "bread")
      return step("放到砧板上切菜", "board0", "board1");
    if (held.kind === "meat" && held.stage === "chopped")
      return kind === "hotpot"
        ? step("用汤锅煮肉", "pot")
        : barSide === "left"
          ? passTask()
          : step("下锅煎肉", "pan0", "pan1");
    if (missing.includes(ingredient(held)) && best)
      return barSide && best.id !== (barSide === "left" ? "plate0" : "plate1")
        ? passTask()
        : step("放到标记的餐盘", best.id);
    return unavailable();
  }
  const pickup = handoffs.findIndex(
    (x) =>
      x?.kind === "plate" && compatible(x) && x.foods.length === needed.length,
  );
  if (pickup >= 0) return step("取交接盘去出餐", "handoff" + pickup);
  if (!missing.length && best)
    return step(barSide === "left" ? "取盘交给队友" : "取盘去出餐", best.id);
  if (!best && plates.some((x) => x?.dirty))
    return step(
      "取脏盘去清洗",
      ...plates.flatMap((x, i) => (x?.dirty ? ["plate" + i] : [])),
    );
  const sources = missing.map((x) => x.split(":")[0]);
  const prep = boards.flatMap((x, i) =>
    x && sources.includes(x.kind) ? ["board" + i] : [],
  );
  const pass = handoffs.flatMap((x, i) =>
    x && sources.includes(x.kind) ? ["handoff" + i] : [],
  );
  if (missing.includes("meat:boiled")) prep.push("pot");
  if (missing.includes("meat:cooked")) prep.push("pan0", "pan1");
  return step("取料 · 点订单切换", ...prep, ...pass, ...sources);
}
