import { describe, it, expect, vi } from "vitest";
import { miniDefs } from "../../shared/mini/registry";
import { defaults } from "../../shared/games/types";
import { DrawGuess, inks } from "../../server/games/draw";
import { KnowMe, MindMeld } from "../../server/games/conversation";
import { Survival } from "../../server/games/survival";
import { Heartbeat } from "../../server/games/heartbeat";
import { SpotDifference } from "../../server/games/difference";
import { CoopKitchen } from "../../server/games/kitchen";
import { HideSeek } from "../../server/games/hide-seek";
import { MyEyes, makeMaze } from "../../server/games/maze";
import { CoupleJump } from "../../server/games/jump";
import { createLevel } from "../../shared/games/red-thread/levels";
import * as rope from "../../shared/games/red-thread/sim";
const ctx = () => ({
  seen: [],
  custom: [],
  pair: 0,
  imageRatio: 1,
  emit: vi.fn(),
  gallery: vi.fn(),
  seenQuestion: vi.fn(),
});
const def = (id: string) => miniDefs.find((d) => d.id === "m-" + id)!;
describe("nineteen story games", () => {
  it("keeps forecasts hidden, rejects stale hands and depletes hands only when both lock", () => {
    const d = def("morra"),
      s: any = d.init(77);
    d.act(s, 0, "duel", { hand: 2, value: 5, r: 0 }, 1);
    expect((d.view(s, 1) as any).scene57.locked).toBeNull();
    expect(s.left[0]).toContain(2);
    d.act(s, 1, "duel", { hand: 3, value: 5, r: 0 }, 1);
    expect(s.score).toEqual([3, 3]);
    expect(() => d.act(s, 0, "duel", { hand: 2, value: 5, r: 1 }, 2)).toThrow();
    expect(() => d.act(s, 0, "duel", { hand: 0, value: 0, r: 0 }, 2)).toThrow();
  });
  it("exhausts every reachable bridge prefix, including alternate head and tail plays", () => {
    const d = def("wordchain"),
      seen = new Set<string>(),
      dealt = [new Set<string>(), new Set<string>(), new Set<string>()];
    function visit(s: any) {
      if (s.gate || s.stage === 3) return;
      const left = s.track[0][0],
        right = s.track.at(-1).at(-1);
      const todo: string[] = s.deck.filter(
        (_: string, i: number) => !s.used.includes(i),
      );
      const key = [left, right, todo.sort().join()].join("|");
      if (seen.has(key)) return;
      seen.add(key);
      let children = 0;
      for (const word of todo)
        for (const side of [0, 1]) {
          if (side ? word[0] !== right : word.at(-1) !== left) continue;
          const next = structuredClone(s);
          d.act(
            next,
            s.turn,
            "bridge",
            { r: s.round, i: s.deck.indexOf(word), side },
            10,
          );
          if (next.used.length !== s.used.length + 1)
            throw Error("a legal extension was rejected");
          visit(next);
          children++;
        }
      if (!children) throw Error("stranded bridge: " + key);
    }
    for (let seed = 1; seed <= 1600; seed++) {
      const s: any = d.init(seed);
      while (!d.end(s)) {
        if (!s.used.length) {
          dealt[s.stage].add(s.track[0] + "|" + [...s.deck].sort().join());
          visit(s);
        }
        const [cmd, p] = d.bot(s, s.turn)!;
        d.act(s, s.turn, cmd, p, 1);
      }
    }
    expect(dealt.map((x) => x.size)).toEqual([7, 31, 39]);
  });
  it("hides archive answers, checks the channel limit, and rejects reuse", () => {
    const d = def("taboo"),
      s: any = d.init(19),
      v: any = d.view(s, 1);
    expect(v.taboo.word).toBeUndefined();
    expect(() =>
      d.act(s, 0, "clue", { r: 0, text: "嗯嗯嗯嗯嗯嗯嗯", band: 0 }, 1),
    ).toThrow();
    d.act(s, 0, "clue", { r: 0, text: "嗯", band: 0 }, 2);
    const wrong = v.scene57.options.find(
      (x: string) => x !== (d.view(s, 0) as any).taboo.word,
    );
    d.act(s, 1, "guess", { r: 0, text: wrong }, 3);
    expect(() =>
      d.act(s, 0, "clue", { r: 0, text: "嗯嗯", band: 0 }, 4),
    ).toThrow();
  });
  it("includes the chosen channel bonus in both the recap and the shared score", () => {
    for (const band of [0, 1, 2]) {
      const d = def("taboo"), s: any = d.init(19);
      const text = (d.view(s, 0) as any).taboo.word;
      d.act(s, 0, "clue", { r: 0, text: "嗯", band }, 1);
      d.act(s, 1, "guess", { r: 0, text }, 2);
      expect(s.score).toEqual([5 - band, 5 - band]);
      expect(s.log[0]).toContain("猜中 +" + (5 - band));
    }
  });
  it("blocks vetoes against a protected destination and never overspends", () => {
    const d = def("dateveto");
    for (let seed = 0; seed < 120; seed++) {
      const s: any = d.init(seed);
      const [i, keep] = s.deck;
      d.act(s, 0, "strike", { r: 0, i, keep }, 1);
      expect(() =>
        d.act(s, 1, "strike", { r: 1, i: keep, keep: -1 }, 2),
      ).toThrow();
      while (!d.end(s)) {
        const [c, p] = d.bot(s, s.turn)!;
        d.act(s, s.turn, c, p, 3);
      }
      expect(s.spent + s.budget).toBe(7);
      expect(s.budget).toBeGreaterThanOrEqual(0);
    }
  });
  it("keeps the flower selection private until the other seat replies", () => {
    const d = def("compliment"),
      s: any = d.init(2);
    const i = s.order[0];
    d.act(s, 0, "letter", { r: 0, i, text: "有你真好" }, 1);
    expect((d.view(s, 1) as any).scene57).not.toHaveProperty("hidden");
    d.act(s, 1, "reply", { r: 0, i, text: "谢谢你" }, 2);
    expect(s.album[0].hit).toBe(true);
  });
  it("permits cross-seat undo, refuses overlap and can finish every tiling", () => {
    const d = def("packing"),
      s: any = d.init(31);
    const [cmd, p] = d.bot(s, 0)!;
    d.act(s, 0, cmd, p, 0);
    expect(() => d.act(s, 1, cmd, { ...p, r: 1 }, 1)).toThrow();
    d.act(s, 1, "unpack", { r: 1 }, 1);
    expect(s.board.every((i: number) => i < 0)).toBe(true);
    for (const q of [0, 1] as const)
      expect((d.view(s, q) as any).scene57.joy).toBe(29);
    for (let i = 0; i < 30 && !d.end(s); i++) {
      const [c, args] = d.bot(s, s.turn)!;
      d.act(s, s.turn, c, args, i);
    }
    expect(s.stage).toBe(3);
    expect(d.end(s)?.stats.joy).toBe(29);
  });
  it("keeps old answers unavailable across both seats and releases a rejected word", () => {
    const d = def("hotpotato"), s: any = d.init(10);
    d.act(s, 0, "ignite", { r: 0 }, 100);
    const pass = (text: string) =>
      d.act(s, s.turn, "pass", { r: s.round, line: 1, text }, s.round * 100 + 100);
    for (const t of ["西瓜", "橙子", "葡萄", "柠檬", "草莓"]) pass(t);
    for (const q of [0, 1] as const)
      expect((d.view(s, q) as any).scene57.said).toContain("西瓜");
    expect(() => pass("西瓜")).toThrow();
    d.act(s, s.turn, "reject", { r: s.round }, 700);
    for (const q of [0, 1] as const)
      expect((d.view(s, q) as any).scene57.said).not.toContain("草莓");
    pass("草莓");
  });
  it("starts the fuse on demand and applies the short wire to both turns", () => {
    const d = def("hotpotato"),
      s: any = d.init(10);
    d.act(s, 0, "ignite", { r: 0 }, 100);
    d.act(s, 0, "pass", { r: 1, line: 2, text: "短袖" }, 200);
    expect(s.fuse).toBe(10200);
    d.act(s, 1, "pass", { r: 2, line: 0, text: "青菜" }, 300);
    expect(s.fuse).toBe(12300);
    d.tick!(s, 12300);
    expect(s.life).toEqual([1, 2]);
    expect(d.tick!(s, 99999)).toBe(false);
  });
  it("requires both camera axes, then prevents changing a completed exposure", () => {
    const d = def("campus"),
      s: any = d.init(6);
    s.start = 1;
    for (const q of [0, 1] as const) {
      const data = (d.view(s, q).blocks[0] as any).data;
      expect(data.lock).toBe(false);
      d.act(s, q, "frame", { n: 0, i: data.focus[q] }, 100);
    }
    expect((d.view(s, 1).blocks[0] as any).data.lock).toBe(true);
    expect(() => d.act(s, 0, "frame", { n: 0, i: 2 }, 100)).toThrow();
  });
  it("reserves a drawing starter for the guesser and preserves it on clear", () => {
    const g = new DrawGuess("r", defaults["draw-guess"], 23, 0, ctx());
    expect(() => g.act(0, "motif", { round: 0, i: 1 }, 1)).toThrow();
    g.act(1, "motif", { round: 0, i: 2 }, 1);
    g.act(0, "choose", { round: 0, index: 0 }, 3);
    g.act(0, "clear", { round: 0 }, 4);
    expect(g.strokes.map((x) => x.id)).toEqual(["starter"]);
    expect(() => g.act(0, "undo", { round: 0 }, 5)).toThrow();
  });
  it("only awards the palette bonus for a stroke drawn by the artist", () => {
    for (const ink of [0, 4]) {
      const g = new DrawGuess("r", defaults["draw-guess"], 23, 0, ctx());
      g.act(1, "palette", { round: 0, i: 4 }, 1);
      g.act(1, "motif", { round: 0, i: 1 }, 2);
      g.act(0, "choose", { round: 0, index: 0 }, 3);
      const points = [100, 100, 500, 600];
      const offset = g.strokes[0].points.length;
      g.stream(
        0,
        "ink",
        { round: 0, op: "points", id: "starter", points, offset },
        4,
      );
      expect(g.strokes[0].points).toHaveLength(offset);
      g.stream(
        0,
        "ink",
        { round: 0, op: "start", id: "stroke", color: inks[ink], size: 10 },
        5,
      );
      g.stream(
        0,
        "ink",
        { round: 0, op: "points", id: "stroke", points, offset: 0 },
        6,
      );
      g.endRound(7, true);
      expect(g.paletteBonus).toBe(ink === 4 ? 1 : 0);
    }
  });
  it("keeps shell votes private then grants matching charges only once", () => {
    const g = new MindMeld("r", {}, 8, 0, ctx());
    expect(() => g.act(0, "submit", { round: 0, word: "海" }, 0)).toThrow();
    g.act(0, "chord", { round: 0, i: 1 }, 1);
    expect(g.view(1).chord).toEqual([-1, -1]);
    g.act(1, "chord", { round: 0, i: 1 }, 2);
    expect(g.beacons).toEqual([3, 3]);
    expect(() => g.act(0, "chord", { round: 0, i: 1 }, 3)).toThrow();
  });
  it("allows only the host to reorder the next question once", () => {
    const g = new KnowMe("r", defaults["know-me"], 4, 0, ctx());
    expect(() => g.act(0, "submit", { idx: 0, answer: 1 }, 0)).toThrow();
    expect(() => g.act(0, "omit", { idx: 0, i: 1 }, 0)).toThrow();
    const x = g.order[2];
    expect(() => g.act(1, "deal", { idx: 0, i: 2 }, 1)).toThrow();
    g.act(0, "deal", { idx: 0, i: 2 }, 1);
    expect(g.order[0]).toBe(x);
    expect(() => g.act(0, "deal", { idx: 0, i: 0 }, 2)).toThrow();
  });
  it("does not expose the partner's supplies, links protection without losing a life", () => {
    const g = new Survival("r", defaults.survival, 4, 0, ctx());
    expect(() => g.act(0, "submit", { idx: 0, choice: 1 }, 0)).toThrow();
    g.act(0, "supply", { idx: 0, i: 0 }, 1);
    expect(g.view(1).signal).toEqual([-1, -1]);
    expect(g.view(1).reserves).toEqual([2, 2, 2]);
    g.act(1, "supply", { idx: 0, i: 0 }, 2);
    g.answers = ["一", "二"];
    g.score(-10, 3);
    expect([g.lives, g.kitUsed]).toEqual([3, 1]);
  });
  it("scores the shared drum once for a chapter of synchronized hits", () => {
    const g = new Heartbeat("r", defaults.heartbeat, 4, 0, ctx());
    const notes = g.song.notes.filter((n) => n.sync).slice(0, g.targets[0]);
    for (const n of notes)
      for (const i of [0, 1, 1] as const)
        g.act(i, "results", { entries: [[n.id, 2, 0]] }, n.ms);
    expect(g.festival).toBe(10);
  });
  it("requires a partner to classify an exact location, handles expiry and stale verdicts", () => {
    const g = new SpotDifference("r", {}, 88, 0, ctx());
    const id = g.selected[0],
      o = g.scene.objects.find((x) => x.id === id)!;
    expect(() => g.act(0, "tap", o, 1)).toThrow();
    g.act(0, "inspect", o, 1);
    const v = { seq: 1, kind: (id + 88) % 6 };
    expect(() => g.act(0, "verify", v, 2)).toThrow();
    g.tick(13000);
    expect(g.probe).toBeNull();
    g.act(0, "inspect", o, 14000);
    expect(() => g.act(1, "verify", v, 14001)).toThrow();
    g.act(1, "verify", { ...v, seq: 2 }, 14002);
    expect(g.found).toEqual([id]);
  });
  it("uses distinct doors, protects hidden bell locations and consumes one quiet crossing", () => {
    const g = new HideSeek("r", {}, 42, 0, ctx());
    const bell = g.map.spots.find((x) => x.room === 1)!.id;
    g.act(0, "watch", { round: 0, room: 0 }, 1);
    g.act(1, "hide", { round: 0, id: 0, decoys: [bell, 1] }, 2);
    expect(g.view(0)).not.toHaveProperty("bell");
    expect(() => g.act(0, "search", { id: bell, round: 0 }, 2)).toThrow();
    expect(() =>
      g.act(0, "search", { id: bell, round: 0, stride: 0 }, 2),
    ).toThrow();
    const time = g.deadline;
    g.act(0, "walk", { round: 0, stride: 0, room: 1, soft: true }, 3);
    expect([g.bell, g.boots, g.deadline]).toEqual([-1, 0, time]);
    expect(() =>
      g.act(0, "walk", { round: 0, stride: 1, room: 2, soft: true }, 4),
    ).toThrow();
  });
  it("ships ingredients to the partner only and ignores expired loads", () => {
    const g = new CoopKitchen("r", {}, 4, 0, ctx());
    const id = g.orders[0].id;
    g.act(0, "load", { id, seq: 0, kind: "tomato" }, 1);
    expect(() =>
      g.act(0, "prepare", { id, seq: 1, stage: "chopped" }, 2),
    ).toThrow();
    g.tick(13000);
    expect(g.cargo).toBeNull();
    g.act(0, "load", { id, seq: 1, kind: "tomato" }, 13001);
    g.act(1, "prepare", { id, seq: 2, stage: "chopped" }, 13002);
    expect(g.plates[0]?.foods[0].stage).toBe("chopped");
    expect(g.loaded).toBe(1);
  });
  it("awards a shortcut for three accurate wind-assisted flights", () => {
    const g = new CoupleJump("r", { mode: "relay" }, 7, 0, ctx());
    for (let i = 0; i < 3; i++) {
      const s = (i % 2) as 0 | 1,
        now = i * 3000 + 10;
      g.act(g.navigator(), "sail", { attempt: i, sail: g.ring - g.gust }, now);
      g.act(s, "press", {}, now + 2);
      expect(() =>
        g.act(g.navigator(), "sail", { attempt: i, sail: 2 }, now + 3),
      ).toThrow();
      g.act(
        s,
        "release",
        {},
        now + 2 + Math.round((4 * g.platforms[0].x) / g.wind),
      );
    }
    expect([g.step, g.gems, g.lifts]).toEqual([4, 3, 1]);
  });
  it("places ferry endpoints on safe cells and keeps remote destinations private", () => {
    for (let r = 0; r < 6; r++)
      for (let seed = 0; seed < 100; seed++) {
        const m = makeMaze(r, seed);
        for (const f of m.ferries)
          for (const i of [f.from, f.to])
            if (
              m.grid[i] ||
              [m.door, m.key, m.exit, ...m.traps, ...m.hearts].includes(i)
            )
              throw Error("unsafe ferry");
      }
    const g = new MyEyes("r", {}, 8, 0, ctx());
    expect(g.view(0, 0).ferry).toBeNull();
    expect(g.view(0, 0).peek).toBeNull();
    for (const s of [0, 1] as const)
      g.act(s, "tune", { round: 0, sails: 0, marker: g.tide }, 1);
    expect(g.open).toBe(true);
  });
  it("stores the full lift in integer rollback state and never launches a solo climber", () => {
    const l = createLevel("1", 37),
      state = rope.init(l);
    for (let i = 0; i < 40; i++) rope.step(state, [rope.LIFT_INPUT, 0], l);
    expect(rope.read(state).lifts).toBe(0);
    const replay = state.slice();
    for (const s of [state, replay])
      for (let i = 0; i < 40; i++)
        rope.step(s, [rope.LIFT_INPUT, rope.LIFT_INPUT], l);
    expect(rope.hash(state)).toBe(rope.hash(replay));
    expect(rope.read(state).lifts).toBe(1);
    expect(rope.read(state).height).toBeGreaterThan(3);
  });
});
