import { describe, expect, it } from "vitest";
import { cattrap, coins, fadettt, hotpotato, morris, numbomb, pipes, pixeltrace, spot } from "../../shared/mini/games/finale";

describe("mini games, batch 9", () => {
  it("every pixel picture is a 5x5 drawing", () => {
    for (let seed = 0; seed < 40; seed++) {
      const s = pixeltrace.init(seed);
      expect(s.paint).toHaveLength(25);
    }
  });
  it("pixel trace: only the drawer paints, only the guide checks", () => {
    const s = pixeltrace.init(3);
    expect(() => pixeltrace.act(s, 0, "paint", { i: 0 }, 0)).toThrow();
    expect(() => pixeltrace.act(s, 1, "check", {}, 0)).toThrow();
    pixeltrace.act(s, 0, "check", {}, 0);
    expect(s.checks).toBe(1);
    expect(pixeltrace.view(s, 1).blocks.some((b) => b.b === "grid" && b.title?.startsWith("要画的"))).toBe(false);
    for (const c of ["0101011111111110111000100", "0101001010000001000101110", "0010001110111110111001010", "0010001110111110101001110", "0010001110101010010000100", "0010001110111110010000100", "0111011000100001100001110", "0010001010100010101000100"])
      expect(c).toHaveLength(25);
    const t = pixeltrace.init(4);
    t.paint = [..."0".repeat(25)].map(() => false);
    const target = pixeltrace.view(t, 0).blocks[0];
    if (target.b !== "grid") throw new Error();
    target.cells.forEach((c, i) => c.k && pixeltrace.act(t, 1, "paint", { i }, 0));
    pixeltrace.act(t, 0, "check", {}, 0);
    expect(t.round).toBe(2);
    expect(pixeltrace.end(t)).toBeNull();
    for(const guide of [1,0] as const){
      const ref=pixeltrace.view(t,guide).blocks[0];
      if(ref.b!=="grid")throw Error();
      const painter=guide===1?0:1;
      expect(pixeltrace.view(t,painter).blocks.some(b=>b.b==="grid"&&b.cmd==="none")).toBe(false);
      ref.cells.forEach((c,i)=>{
        if(c.k)pixeltrace.act(t,painter,"paint",{i:guide===1?i+4-2*(i%5):i%5*5+4-Math.floor(i/5)},0)
      });
      pixeltrace.act(t,guide,"check",{},0);
    }
    expect(pixeltrace.end(t)?.stats.done).toBe(1);
  });
  it("hot potato goes off in the holder's hands and refuses repeats", () => {
    const s = hotpotato.init(1);
    s.turn = 0;
    hotpotato.act(s, 0, "say", { text: "苹果" }, 0);
    expect(() => hotpotato.act(s, 1, "say", { text: "苹果" }, 1000)).toThrow();
    hotpotato.act(s, 1, "say", { text: "香蕉" }, 1000);
    expect(hotpotato.tick!(s, (s.fuse as number) - 1)).toBe(false);
    expect(hotpotato.tick!(s, s.fuse as number)).toBe(true);
    expect(hotpotato.end(s)?.stats.winner).toBe(1);
  });
  it("morris: a mill removes a piece, and the loser is left with two", () => {
    const s = morris.init(0);
    s.turn = 0;
    const tap = (seat: 0 | 1, p: number) => morris.act(s, seat, "tap", { i: [0, 3, 6, 8, 10, 12, 16, 17, 18, 21, 22, 23, 25, 26, 27, 30, 31, 32, 36, 38, 40, 42, 45, 48][p] }, 0);
    tap(0, 0);
    tap(1, 9);
    tap(0, 1);
    tap(1, 10);
    tap(0, 2); // mill 0-1-2
    expect(s.removing).toBe(true);
    expect(() => tap(0, 0)).toThrow();
    tap(0, 9);
    expect(s.b[9]).toBeNull();
    expect(s.turn).toBe(1);
    expect(() => morris.act(s, 1, "tap", { i: 1 }, 0)).toThrow(); // not a point
  });
  it("morris: a player who cannot move loses", () => {
    const s = morris.init(0);
    s.hand = [0, 0];
    s.b = Array(24).fill(null);
    for (const p of [0, 1, 2, 23]) s.b[p] = 1;
    for (const p of [9, 4, 14, 22, 16]) s.b[p] = 0;
    s.turn = 0;
    morris.act(s, 0, "tap", { i: 31 }, 0); // select point 16
    morris.act(s, 0, "tap", { i: 38 }, 0); // 16 -> 19
    expect(morris.end(s)?.stats.winner).toBe(0);
  });
  it("cat trap: the cat escapes at the edge and roles swap", () => {
    const s = cattrap.init(2);
    s.wall = Array(81).fill(false);
    s.pos = 10; // row 1, col 1
    const blocker = s.turn,
      cat = s.cat;
    cattrap.act(s, blocker, "tap", { i: 40 }, 0);
    cattrap.act(s, cat, "tap", { i: 1 }, 0);
    expect(s.score[cat]).toBe(1);
    expect(s.round).toBe(2);
    expect(s.cat).toBe(blocker);
  });
  it("cat trap: a cat with no way out loses the round", () => {
    const s = cattrap.init(2);
    s.wall = Array(81).fill(false);
    s.pos = 40;
    for (const j of [31, 49, 39]) s.wall[j] = true;
    const blocker = s.turn;
    cattrap.act(s, blocker, "tap", { i: 41 }, 0);
    expect(s.score[blocker]).toBe(1);
  });
  it("number bomb narrows the range and the bomb loses the round", () => {
    const s = numbomb.init(5);
    s.bomb = 40;
    s.turn = 0;
    numbomb.act(s, 0, "say", { text: "50" }, 0);
    expect(s.hi).toBe(50);
    expect(() => numbomb.act(s, 1, "say", { text: "60" }, 0)).toThrow();
    numbomb.act(s, 1, "say", { text: "30" }, 0);
    expect(s.lo).toBe(30);
    numbomb.act(s, 0, "say", { text: "40" }, 0);
    expect(s.score).toEqual([0, 1]);
    expect(s.round).toBe(2);
  });
  it("vanishing tic-tac-toe drops the oldest mark", () => {
    const s = fadettt.init(0);
    s.turn = 0;
    for (const [seat, i] of [[0, 0], [1, 3], [0, 1], [1, 4], [0, 8], [1, 6]] as [0 | 1, number][]) fadettt.act(s, seat, "tap", { i }, 0);
    expect(() => fadettt.act(s, 0, "tap", { i: 0 }, 0)).toThrow(); // still on the board
    fadettt.act(s, 0, "tap", { i: 2 }, 0); // 0 vanishes, 1-2-8 is not a line
    expect(s.marks[0]).toEqual([1, 8, 2]);
    expect(fadettt.end(s)).toBeNull();
    fadettt.act(s, 1, "tap", { i: 5 }, 0); // 3 vanishes, 4-6-5... no line
    fadettt.act(s, 0, "tap", { i: 0 }, 0); // 1 vanishes: 8 2 0
    expect(fadettt.end(s)).toBeNull();
    fadettt.act(s, 1, "tap", { i: 3 }, 0); // 4 vanishes: 6 5 3
    expect(fadettt.end(s)).toBeNull();
  });
  it("coins: the scale tells heavier sides, and three puzzles end the game", () => {
    const s = coins.init(7);
    s.fake = 4;
    for (const i of [0, 1, 2]) coins.act(s, 0, "pan", { i }, 0);
    for (const i of [3, 4, 5]) (coins.act(s, 1, "pan", { i }, 0), coins.act(s, 1, "pan", { i }, 0));
    coins.act(s, 0, "weigh", {}, 0);
    expect(s.log[0]).toContain("右边重");
    coins.act(s, 1, "pan", { i: 0 }, 0); // 0 now on the right: uneven
    expect(() => coins.act(s, 0, "weigh", {}, 0)).toThrow();
    coins.act(s, 1, "guess", { v: 4 }, 0);
    expect(s.solved).toBe(1);
    coins.act(s, 1, "guess", { v: 0 }, 0);
    coins.act(s, 1, "guess", { v: 0 }, 0);
    expect(coins.end(s)).not.toBeNull();
  });
  it("coins: the helper always finds the fake within two weighings", () => {
    for (let seed = 0; seed < 30; seed++) {
      const s = coins.init(seed);
      for (let k = 0; k < 40 && s.round === 1; k++) {
        const [cmd, p] = coins.bot(s, 0)!;
        coins.act(s, 0, cmd, p, 0);
      }
      expect(s.solved).toBe(1);
    }
  });
  it("spot the same: exactly one shared picture, wrong taps lock you out", () => {
    for (let seed = 0; seed < 30; seed++) {
      const s = spot.init(seed);
      expect(s.top.filter((t) => s.bottom.includes(t))).toEqual([s.same]);
    }
    const s = spot.init(1);
    const wrong = s.bottom.findIndex((t) => t !== s.same);
    spot.act(s, 0, "tap", { i: wrong }, 0);
    expect(() => spot.act(s, 0, "tap", { i: 0 }, 0)).toThrow();
    spot.act(s, 1, "tap", { i: s.bottom.indexOf(s.same) }, 0);
    expect(s.score).toEqual([0, 1]);
    expect(s.locked).toEqual([false, false]);
  });
  it("pipes start unsolved and the solution path connects", () => {
    for (let seed = 0; seed < 30; seed++) {
      const s = pipes.init(seed);
      expect(pipes.end(s)).toBeNull();
      for(let stage=1;stage<=3;stage++){
        expect(s.round).toBe(stage);
        const shape=s.tile.map((t,i)=>s.sol[i]??t);
        const before={...s,tile:shape};
        const wet=pipes.view(before,0).blocks.find(b=>b.b==="grid")!;
        expect(wet.cells.some((c,i)=>i%5===4&&c.hl&&(shape[i]&2)!==0)).toBe(true);
        for(let n=0;n<40&&s.round===stage&&!pipes.end(s);n++){
          const seat=s.ready[0]?1:0;
          const [cmd,p]=pipes.bot(s,seat)!;
          pipes.act(s,seat,cmd,p,0);
        }
      }
      expect(pipes.end(s)?.stats.done).toBe(1);
    }
  });
});
