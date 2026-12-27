import { describe, it, expect, vi } from "vitest";
import { miniDefs } from "../../shared/mini/registry";
import { miniMeta } from "../../shared/mini/meta";
import rules from "../../shared/mini/rules-text.json";
import { games } from "../../shared/catalog";
import { MiniEngine } from "../../server/games/mini";
import { isExtra, validOptions } from "../../shared/games/types";
import type { Block, MiniDef } from "../../shared/mini/kit";
import type { Seat } from "../../shared/protocol";

const ctx = () => ({
  custom: [],
  seen: [],
  pair: 0,
  imageRatio: 1,
  emit: vi.fn(),
  seenQuestion: vi.fn(),
  gallery: vi.fn(),
});

/** Does the screen offer the move the bot is about to make? */
function offered(blocks: Block[], cmd: string, p: any) {
  return blocks.some((b) => {
    if (b.b === "grid") return b.cmd === cmd && b.cells[p?.i]?.on === 1;
    if (b.b === "choices")
      return b.cmd === cmd && b.items.some((it) => it.v === p?.v && it.on !== false);
    if (b.b === "buttons")
      return b.items.some((it) => it.cmd === cmd && it.on !== false);
    if (b.b === "input") return b.cmd === cmd;
    if (b.b === "arena") return b.cmds.includes(cmd);
    return false;
  });
}

function play(def: MiniDef, seed: number) {
  const s = def.init(seed);
  let steps = 0,
    clock = 0;
  // One clock for moves and ticks, so server times only move forward.
  for (; steps < 4000 && !def.end(s); steps++) {
    clock += 1000;
    let moved = false;
    for (const seat of [0, 1] as Seat[]) {
      if (def.end(s)) break;
      const view = def.view(s, seat);
      expect(() => JSON.stringify(view)).not.toThrow();
      // Every square the screen lets you tap must be a legal move.
      for (const b of view.blocks)
        if (b.b === "grid")
          b.cells.forEach((c, i) => {
            if (c.on)
              expect(
                () => def.act(structuredClone(s), seat, b.cmd, { i, r: s.round }, clock),
                `${def.id} seed ${seed}: offered cell ${i}`,
              ).not.toThrow();
          });
      const move = def.bot(s, seat);
      if (!move) continue;
      expect(offered(view.blocks, move[0], move[1]), `${def.id} offers ${move[0]}`).toBe(true);
      def.act(s, seat, move[0], { ...move[1], r: s.round }, clock);
      moved = true;
    }
    if (!moved) {
      clock += 60_000;
      def.tick?.(s, clock);
    }
  }
  return { s, steps };
}

describe("mini games", () => {
  it("every catalog entry has rules and every rules module is listed", () => {
    expect(new Set(miniDefs.map((d) => d.id)).size).toBe(miniDefs.length);
    expect(miniMeta.map((m) => m.id).sort()).toEqual(miniDefs.map((d) => d.id).sort());
    expect(new Set(games.map((g) => g.name)).size).toBe(games.length);
    const miniRules: Record<string, string[]> = rules;
    expect(Object.keys(miniRules).sort()).toEqual(miniMeta.map((m) => m.id.slice(2)).sort());
    for (const m of miniMeta) {
      expect(isExtra(m.id)).toBe(true);
      expect(validOptions(m.id, {})).toBe(true);
      expect(validOptions(m.id, { x: 1 })).toBe(false);
      expect(miniRules[m.id.slice(2)]?.length).toBeGreaterThanOrEqual(2);
    }
  });
  for (const def of miniDefs)
    it(`${def.id} can be played to the end, and the screen only offers legal moves`, () => {
      for (let seed = 1; seed <= 12; seed++) {
        const { s } = play(def, seed * 7919);
        const end = def.end(s);
        expect(end, `${def.id} seed ${seed} finished`).not.toBeNull();
        expect(end!.value.length).toBeGreaterThan(0);
      }
    });
  it("the room engine records the result when a mini game ends", () => {
    const g = new MiniEngine("m-connect4", "r", {}, 5, 0, ctx());
    for (let i = 0; i < 200 && !g.result; i++) {
      const seat = g.state.turn as Seat;
      expect(() => g.act((1 - seat) as Seat, "drop", { i: 1 - seat }, i)).toThrow();
      g.act(seat, "drop", { i: seat }, i);
    }
    expect(g.result?.primary.value).toMatch(/玩家 [12] 获胜/);
    expect(() => g.act(0, "drop", { i: 0 }, 999)).toThrow();
  });
});
