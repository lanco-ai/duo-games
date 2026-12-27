import { test, expect, type Page, type BrowserContext } from "@playwright/test";
import { gameGroups, games } from "../../shared/catalog";
async function instrument(context: BrowserContext) {
  await context.addInitScript(() => {
    const w = window as any,
      Original = WebSocket;
    w.observed = { room: null, game: null, acks: {}, events: [] };
    const parts = new Map();
    w.WebSocket = class extends Original {
      constructor(...args: any[]) {
        super(args[0], args[1]);
        w.gameSocket = this;
        this.addEventListener("message", (e) => {
          let m = JSON.parse(String(e.data));
          if (m.t === "part") {
            let p = parts.get(m.id);
            if (!p) {
              p = [];
              parts.set(m.id, p);
            }
            p[m.index] = m.text;
            if (p.filter(Boolean).length !== m.total) return;
            m = JSON.parse(p.join(""));
          }
          if (m.t === "welcome") {
            w.observed.room = m.room;
            w.observed.game = m.game;
          }
          if (m.t === "room") w.observed.room = m.room;
          if (m.t === "game") w.observed.game = m.view;
          if (m.t === "ack") w.observed.acks[m.aid] = m;
          if (m.t === "extra") {
            w.observed.events.push(m.event);
            if (w.observed.events.length > 100) w.observed.events.shift();
          }
        });
      }
    };
    try {
      localStorage.setItem("duo.inputOffset", "0");
    } catch {}
  });
}
async function act(page: Page, a: any) {
  const aid = await page.evaluate((a) => {
    const w = window as any,
      aid = crypto.randomUUID();
    w.gameSocket.send(
      JSON.stringify({ t: "act", aid, seq: w.observed.room.seq, a }),
    );
    return aid;
  }, a);
  await page.waitForFunction((id) => (window as any).observed.acks[id], aid);
  const ack = await page.evaluate(
    (id) => (window as any).observed.acks[id],
    aid,
  );
  expect(
    ack.ok,
    JSON.stringify({
      ack,
      a,
      state: await page.evaluate(() => ({
        phase: (window as any).observed.room?.phase,
        game: (window as any).observed.game?.kind,
        round: (window as any).observed.game?.data.round,
        lastMove: (window as any).observed.game?.data.lastMove,
      })),
    }),
  ).toBe(true);
}
const data = (p: Page) => p.evaluate(() => (window as any).observed.game?.data);
async function game(p: Page, command: string, payload: any = {}) {
  const run = await p.evaluate(() => (window as any).observed.game.run);
  await act(p, { type: "game", run, command, payload });
}
async function start(
  one: Page,
  two: Page,
  id: string,
  name: string,
  options?: any,
) {
  await one.getByRole("button", { name: "了解" + name, exact: true }).click();
  await one.getByRole("button", { name: "一起玩这个 ❤", exact: true }).click();
  await two.getByRole("button", { name: "好呀", exact: true }).click();
  await expect(
    one.getByRole("button", { name: "我准备好了", exact: true }),
  ).toBeVisible();
  if (options) {
    const settings = await one.evaluate(
      () => (window as any).observed.room.settings,
    );
    await act(one, {
      type: "settings",
      settings: { ...settings, games: { ...settings.games, [id]: options } },
    });
  }
  if (id === "puzzle-us") {
    const encoded = await one.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 160;
      const x = c.getContext("2d")!;
      x.fillStyle = "#dd8899";
      x.fillRect(0, 0, 256, 160);
      x.fillStyle = "#8abfa2";
      x.fillRect(100, 40, 120, 80);
      return c.toDataURL("image/png").split(",")[1];
    });
    await one.getByLabel("上传拼图照片").setInputFiles({
      name: "our-test-photo.png",
      mimeType: "image/png",
      buffer: Buffer.from(encoded, "base64"),
    });
    await expect(one.locator(".upload-photo")).toContainText("已选择合照");
  }
  if (id === "heartbeat") {
    for (const page of [one, two]) {
      await page.getByRole("button", { name: /已校准 · 再校准一次/ }).click();
      for (let i = 0; i < 8; i++) {
        await expect(page.locator(".calibration-pad")).toHaveClass(
          "calibration-pad pulse-" + ((i + 1) % 2),
          { timeout: 3000 },
        );
        await page.locator(".calibration-pad").click();
      }
      expect(
        Math.abs(
          Number(
            await page.evaluate(() => localStorage.getItem("duo.inputOffset")),
          ),
        ),
      ).toBeLessThanOrEqual(200);
    }
  }
  await one.getByRole("button", { name: "我准备好了", exact: true }).click();
  await two.getByRole("button", { name: "我准备好了", exact: true }).click();
  await one.waitForFunction(
    () => (window as any).observed.room.phase === "playing",
  );
  await two.waitForFunction(
    () => (window as any).observed.room.phase === "playing",
  );
  // The instrumented socket observes messages before the client's artificial
  // delay. Wait for the rendered countdown to disappear after both start.
  await expect(one.locator(".game-overlay")).toBeHidden({ timeout: 20000 });
  await expect(two.locator(".game-overlay")).toBeHidden({ timeout: 20000 });
}
async function result(one: Page, two: Page) {
  await expect(one.locator(".result-page")).toBeVisible({ timeout: 100000 });
  await expect(two.locator(".result-page")).toBeVisible();
  await one.getByRole("button", { name: "再来一局", exact: true }).click();
  await two.getByRole("button", { name: "再来一局", exact: true }).click();
  await expect(
    one.getByRole("button", { name: "我准备好了", exact: true }),
  ).toBeVisible();
  await one.getByRole("button", { name: "关闭", exact: true }).click();
  await expect(one.locator(".catalog")).toBeVisible();
  await expect(one.locator(".catalog-group-title")).toHaveText([
    "新上桌",
    ...gameGroups,
  ]);
  await expect(one.locator(".catalog .game-card")).toHaveCount(games.length);
}
function route(m: any) {
  const queue = [m.pos],
    prev = new Map([[m.pos, -1]]);
  for (let i = 0; i < queue.length; i++)
    for (const delta of [-m.w, 1, m.w, -1]) {
      const n = queue[i] + delta;
      if (
        n >= 0 &&
        n < m.grid.length &&
        !m.grid[n] &&
        !m.traps.includes(n) &&
        !prev.has(n)
      ) {
        prev.set(n, queue[i]);
        queue.push(n);
      }
    }
  const path: number[] = [];
  for (let n = m.exit; n !== -1; n = prev.get(n) ?? -1) path.unshift(n);
  return path;
}
test("mind-meld — two seats complete and rematch with 200ms delay", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=200&jitter=40&debug=1");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "mind-meld", "心有灵犀", {
      seconds: 0,
      topic: "饮食",
    });
    for (const page of [one, two])
      await page.locator(".shell-options button").first().click();
    await one.getByLabel("你的联想词").fill("咖啡");
    await one.getByRole("button", { name: "写好了，一起揭晓" }).click();
    await expect(two.getByLabel("你的联想词")).toBeEnabled();
    expect(await two.locator(".mind-stage").textContent()).not.toContain(
      "咖啡",
    );
    await two.getByLabel("你的联想词").fill("咖啡");
    await two.getByRole("button", { name: "写好了，一起揭晓" }).click();
    await expect(one.locator(".compatibility-radar")).toContainText(
      "饮食：100%（1题/轮）",
    );
    await expect(two.locator(".compatibility-radar")).toContainText(
      "性格：未覆盖",
    );
    await expect(one.locator(".compatibility-radar svg circle")).toHaveCount(1);
    await result(one, two);
    await one.getByRole("button", { name: /画廊/ }).click();
    await expect(one.locator(".gallery-list button")).toHaveCount(1);
    await one.locator(".gallery-list button").first().click();
    await one.getByRole("button", { name: "保存图片", exact: true }).click();
    await expect(one.getByAltText("长按保存作品")).toBeVisible();
    await one.getByRole("button", { name: "关闭", exact: true }).click();
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("gomoku — two seats complete and rematch with 200ms delay", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({
      viewport: { width: 360, height: 740 },
      hasTouch: true,
    }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=200&jitter=40&debug=1");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "gomoku", "爱心五子棋", {
      first: "房主",
      forbidden: true,
      seconds: 0,
      wager: "请喝奶茶",
    });
    const center = one.locator('[data-cell="112"]');
    await center.tap();
    await expect(center).toHaveClass(/preview/);
    await expect(two.locator('[data-cell="112"] .gomoku-stone')).toHaveCount(0);
    await one.getByRole("button", { name: "确认落子" }).tap();
    await expect(
      two.locator('[data-cell="112"] .gomoku-stone.black'),
    ).toBeVisible();
    await one.getByRole("button", { name: "悔一步", exact: true }).click();
    await two.getByRole("button", { name: "让 TA ❤", exact: true }).click();
    await expect(center.locator(".gomoku-stone")).toHaveCount(0);
    for (let n = 0; n < 5; n++) {
      const stone = one.locator('[data-cell="' + (112 + n) + '"]');
      await expect(stone).toBeEnabled();
      await stone.tap();
      await stone.tap();
      if (n < 4) {
        const reply = two.locator('[data-cell="' + n * 15 + '"]');
        await expect(reply).toBeEnabled();
        await reply.click();
        await expect(
          one.locator('[data-cell="' + n * 15 + '"] .gomoku-stone.white'),
        ).toBeVisible();
      }
    }
    const line = one.getByRole("img", {
      name: "获胜的五枚棋子连线",
      exact: true,
    });
    await expect(line).toBeVisible();
    await expect(line.locator("circle")).toHaveCount(5);
    await expect(
      two.getByRole("img", { name: "获胜的五枚棋子连线", exact: true }),
    ).toBeVisible();
    const points = await line.locator("polyline").getAttribute("points");
    expect(points!.trim().split(/\s+/)).toHaveLength(5);
    await result(one, two);
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("draw-guess — two seats complete and rematch with 200ms delay", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=200&jitter=40&debug=1");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "draw-guess", "你画我猜", {
      rounds: 4,
      seconds: 60,
      libraries: ["日常"],
    });
    // Public IP over HTTP is not a secure context and has no randomUUID.
    await Promise.all(
      [one, two].map((page) =>
        page.evaluate(() => {
          Object.defineProperty(crypto, "randomUUID", {
            value: undefined,
            configurable: true,
          });
        }),
      ),
    );
    for (let round = 0; round < 4; round++) {
      const drawer = round % 2 ? two : one,
        guesser = round % 2 ? one : two;
      await expect(drawer.locator(".word-choices .draw-book")).toHaveCount(3);
      await drawer.locator(".word-choices .draw-book").first().click();
      await expect(drawer.locator(".drawing-canvas")).toBeVisible();
      const box = await drawer.locator(".drawing-canvas").evaluate((canvas) => {
        const r = canvas.getBoundingClientRect();
        return {
          x: r.left + canvas.clientLeft,
          y: r.top + canvas.clientTop,
          width: canvas.clientWidth,
          height: canvas.clientHeight,
        };
      });
      await drawer.mouse.move(
        box.x + box.width * 0.05,
        box.y + box.height * 0.25,
      );
      await drawer.mouse.down();
      await drawer.mouse.move(box.x + box.width - 50, box.y + box.height - 60, {
        steps: 12,
      });
      await drawer.mouse.up();
      await expect
        .poll(async () => {
          const first = await guesser.evaluate(
            (r) =>
              (window as any).observed.events
                .find(
                  (e: any) =>
                    e.kind === "ink" &&
                    e.data.round === r &&
                    e.data.op === "points" &&
                    e.data.offset === 0,
                )
                ?.data.points.slice(0, 2),
            round,
          );
          return (
            first &&
            Math.abs(first[0] - 50) <= 2 &&
            Math.abs(first[1] - 250) <= 2
          );
        })
        .toBe(true);
      if (round === 0) {
        await guesser.reload();
        await expect(guesser.locator(".drawing-canvas")).toBeVisible();
        await expect(guesser.locator(".game-overlay")).toBeHidden({
          timeout: 20000,
        });
        await drawer.screenshot({
          path: "test-results/all-drawing.png",
          fullPage: true,
        });
      }
      const answer = (await data(drawer)).answer;
      expect((await data(guesser)).answer).toBeNull();
      await guesser.getByLabel("猜一个词").fill(answer);
      await guesser
        .getByRole("button", { name: "猜一猜", exact: true })
        .click();
    }
    await result(one, two);
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("know-me — two seats complete and rematch with 200ms delay", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=200&jitter=40&debug=1");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "know-me", "你懂我吗", {
      count: 10,
      categories: ["吃喝", "习惯", "回忆", "恋爱观", "假如", "未来"],
      unused: false,
    });
    for (let idx = 0; idx < 10; idx++) {
      await one.waitForFunction(
        (i) => (window as any).observed.game.data.idx === i,
        idx,
      );
      await (idx % 2 ? two : one)
        .locator(".gallery-entrances button")
        .first()
        .click();
      await Promise.all(
        [one, two].map((page) =>
          page.waitForFunction((i) => {
            const d = (window as any).observed.game?.data;
            return d?.idx === i && d.lane === 0;
          }, idx),
        ),
      );
      const d = await data(one),
        answer =
          d.question.type === "choice"
            ? 0
            : d.question.type === "slider"
              ? 55
              : d.question.type === "rank"
                ? [0, 1, 2, 3]
                : "一起散步";
      await game(one, "submit", { idx, answer });
      await game(two, "submit", { idx, answer });
      await one.waitForFunction(
        () => (window as any).observed.game.data.phase !== "answer",
      );
      if (d.question.type === "text")
        await game(idx % 2 ? two : one, "grade", { idx, score: 10 });
      await expect(
        one.getByRole("button", {
          name: idx === 9 ? "看看默契指数" : "下一题 →",
          exact: true,
        }),
      ).toBeVisible();
      await one
        .getByRole("button", {
          name: idx === 9 ? "看看默契指数" : "下一题 →",
          exact: true,
        })
        .click();
    }
    await expect(one.locator(".result-page h1")).toHaveText("100%");
    await expect(
      one.getByRole("img", {
        name: "本局五维默契统计；未覆盖维度留空",
        exact: true,
      }),
    ).toBeVisible();
    for (const label of ["饮食", "性格", "回忆", "未来", "喜好"])
      await expect(one.locator(".radar-values")).toContainText(label + "：");
    await result(one, two);
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("my-eyes — two seats complete and rematch with 200ms delay", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  // Emulate CSS parsing on browsers predating the small-viewport units.
  for (const context of [a, b]) {
    await context.route("**/*.css", async (route) => {
      const response = await route.fetch();
      // An unknown unit preserves var()'s computed-value validation behavior.
      const css = (await response.text()).replaceAll("svh", "duoUnsupportedVh");
      await route.fulfill({ response, body: css });
    });
  }
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=200&jitter=40&debug=1");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "my-eyes", "你是我的眼");
    for (const page of [one, two]) {
      const bounds = await page.locator(".maze-board").boundingBox();
      expect(bounds!.width).toBeGreaterThan(200);
      expect(bounds!.height).toBeGreaterThan(200);
    }
    for (let round = 0; round < 6; round++) {
      const walker = round % 2 ? two : one,
        guide = round % 2 ? one : two;
      const m = await data(guide);
      expect((await data(walker)).grid).toBeUndefined();
      const path = route(m);
      if (round === 0) {
        await guide
          .getByRole("button", { name: "画路线 · 2 秒", exact: true })
          .click();
        const board = guide.locator(".maze-board");
        await board.scrollIntoViewIfNeeded();
        const box = (await board.boundingBox())!;
        const point = (cell: number) => ({
          x: box.x + (((cell % m.w) + 0.5) * box.width) / m.w,
          y: box.y + ((Math.floor(cell / m.w) + 0.5) * box.height) / m.h,
        });
        const first = point(path[0]);
        await guide.mouse.move(first.x, first.y);
        await guide.mouse.down();
        for (const cell of path.slice(1, 4)) {
          const next = point(cell);
          await guide.mouse.move(next.x, next.y, { steps: 6 });
        }
        await guide.mouse.up();
        await expect(
          walker.getByLabel("引路人画的路线", { exact: true }),
        ).toBeVisible();
        await expect(
          guide.getByRole("button", { name: "本关路线已画过", exact: true }),
        ).toBeDisabled();
        await expect(
          walker.getByLabel("引路人画的路线", { exact: true }),
        ).toBeHidden({ timeout: 4000 });
        await guide
          .getByRole("button", { name: "迷宫格" + path[1], exact: true })
          .click();
        await expect.poll(async () => (await data(guide)).lights).toBe(2);
        await expect(
          walker.getByRole("button", { name: "迷宫格" + path[1], exact: true }),
        ).toHaveClass(/lit/);
      }
      await walkMaze(walker, guide, m);
      await expect(
        walker.getByRole("button", {
          name: round === 5 ? "看看我们的星星" : "交换身份，下一关 →",
        }),
      ).toBeVisible();
      await walker
        .getByRole("button", {
          name: round === 5 ? "看看我们的星星" : "交换身份，下一关 →",
        })
        .click();
      if (round < 5) {
        await one.waitForFunction(
          (r) => (window as any).observed.game.data.round === r,
          round + 1,
        );
        await two.waitForFunction(
          (r) => (window as any).observed.game.data.round === r,
          round + 1,
        );
      }
    }
    await result(one, two);
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
// The guide's maze gives a safe route. Ride each shortcut, then continue
// from its actual destination instead of walking through the skipped cells.
async function walkMaze(walker: Page, guide: Page, maze: any) {
  const path = route(maze);
  expect(path[0]).toBe(maze.pos);
  let state = maze;
  for (let i = 1; i < path.length; i++) {
    const delta = path[i] - path[i - 1];
    const direction = [-maze.w, 1, maze.w, -1].indexOf(delta);
    expect(direction).toBeGreaterThanOrEqual(0);
    const ferry = state.ferry?.from === path[i] ? state.ferry : null;
    if (ferry) {
      const target = guide.locator(".ferry57 button.target");
      await expect(target).toHaveCount(1);
      await expect(walker.locator(".ferry57 button.target")).toHaveCount(0);
      await target.click();
      const sign = walker.locator(".ferry57 button").filter({ hasText: "TA" });
      await expect(sign).toHaveCount(1);
      if (maze.round === 0 && state.sails === 0) {
        await walker
          .locator(".ferry57 button")
          .filter({ hasNotText: "TA" })
          .first()
          .click();
        await expect(guide.locator(".ferry57")).toContainText("灯号不合");
      }
      await sign.click();
      for (const page of [walker, guide]) {
        await expect(page.locator(".ferry57")).toContainText("航道已亮");
      }
      const landing = path.indexOf(ferry.to, i + 1);
      expect(landing).toBeGreaterThan(i);
      i = landing;
    }
    if (i === 1) {
      await walker
        .getByRole("button", {
          name: ["向上", "向右", "向下", "向左"][direction],
          exact: true,
        })
        .click();
    } else {
      await walker.keyboard.press(
        ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"][direction],
      );
    }
    // The socket observer runs before simulated latency. Pace the next
    // keypress by the partner's rendered position, not just the raw frame.
    await guide.waitForFunction(
      ({ n, pos }) => {
        const d = (window as any).observed.game.data;
        const runner = document.querySelector<HTMLElement>(".maze-player");
        if (!runner || d.lastMove !== n) return false;
        const x = Math.round((parseFloat(runner.style.left) * d.w) / 100);
        const y = Math.round((parseFloat(runner.style.top) * d.h) / 100);
        return y * d.w + x === pos;
      },
      { n: state.lastMove + 1, pos: path[i] },
      { timeout: 5000 },
    );
    state = await data(guide);
    expect(state.pos).toBe(path[i]);
    if (ferry) {
      await expect(walker.locator(".ferry57")).toContainText("渡船抵岸");
      await expect(
        walker.getByRole("button", { name: "用护身灯照亮周围" }),
      ).toBeVisible();
      expect((await data(walker)).pos).toBe(ferry.to);
    }
  }
  expect(state.sails).toBe(maze.ferryTotal);
  if (maze.key >= 0) expect(state.hasKey).toBe(true);
  for (const page of [walker, guide]) {
    await expect(page.locator(".maze-win")).toContainText("找到出口啦！");
    expect((await data(page)).pos).toBe(maze.exit);
  }
}
test("puzzle-us — two seats complete and rematch with 200ms delay", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=200&jitter=40&debug=1");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "puzzle-us", "拼出我们", {
      pieces: 24,
      image: "scene:sakura",
    });
    await expect(one.locator(".piece-tray")).toBeVisible();
    await one.getByRole("button", { name: "自由拖拼", exact: true }).click();
    await expect(one.getByLabel("双人拼图桌面")).toBeVisible();
    await one.getByLabel("双人拼图桌面").scrollIntoViewIfNeeded();
    const d0 = await data(one),
      piece = d0.groups.at(-1),
      scale = Math.min(
        720 / (d0.width + d0.pw * 6),
        500 / (d0.height + d0.ph * 5),
      ),
      rect = await one.getByLabel("双人拼图桌面").evaluate((canvas) => {
        const r = canvas.getBoundingClientRect();
        return {
          x: r.left + canvas.clientLeft,
          y: r.top + canvas.clientTop,
          width: canvas.clientWidth,
          height: canvas.clientHeight,
        };
      }),
      px = ((piece.pieces[0] % d0.cols) + 0.5) * d0.pw + piece.x,
      py = (Math.floor(piece.pieces[0] / d0.cols) + 0.5) * d0.ph + piece.y,
      screen = {
        x:
          rect.x +
          (((720 - d0.width * scale) / 2 + px * scale) / 720) * rect.width,
        y:
          rect.y +
          (((500 - d0.height * scale) / 2 + py * scale) / 500) * rect.height,
      };
    await one.mouse.move(screen.x, screen.y);
    await one.mouse.down();
    await one.waitForFunction(
      (id) =>
        (window as any).observed.game.data.groups.find((g: any) => g.id === id)
          ?.lockedBy === 0,
      piece.id,
      { timeout: 15000 },
    );
    await two.waitForFunction(
      (id) =>
        (window as any).observed.game.data.groups.find((g: any) => g.id === id)
          ?.lockedBy === 0,
      piece.id,
      { timeout: 5000 },
    );
    // Drag from the scattered location into the corresponding photo cell.
    await one.mouse.move(
      screen.x - (piece.x * scale * rect.width) / 720,
      screen.y - (piece.y * scale * rect.height) / 500,
      { steps: 8 },
    );
    await one.mouse.up();
    await one.waitForFunction(
      (id) =>
        (window as any).observed.game.data.groups.find((g: any) => g.id === id)
          ?.lockedBy === null,
      piece.id,
      { timeout: 15000 },
    );
    await one.getByRole("button", { name: "看原图", exact: true }).click();
    await expect(one.locator(".puzzle-preview")).toBeVisible();
    await one.getByRole("button", { name: "收起原图", exact: true }).click();
    await one.getByRole("button", { name: "回相册", exact: true }).click();
    const pages = [one, two];
    for (const page of pages) {
      await expect(page.locator(".game-mini-stats")).toContainText(
        "已拼 1 / 24",
      );
    }
    await one.screenshot({
      path: "test-results/all-puzzle.png",
      fullPage: true,
    });
    // First pass a corner to the partner, then trade places for each piece.
    const first = one.locator(".piece-tray .swatch").first();
    await first.click();
    await one.getByRole("button", { name: "传给 TA", exact: true }).click();
    await expect(
      two.getByRole("button", { name: "TA 传来了", exact: true }),
    ).toBeVisible();
    for (let placed = 1; placed < 24; placed++) {
      const page = pages[placed % 2];
      const tile =
        placed === 1
          ? page.locator(".piece-tray .swatch", { hasText: "接" })
          : page.locator(".piece-tray .swatch").first();
      const number = (await tile.getAttribute("aria-label"))!;
      expect(number).toMatch(/^拼片 \d+$/);
      const index = Number(number.slice(3)) - 1;
      await tile.click();
      const cell =
        Math.floor(index / d0.cols) + 1 + "行" + ((index % d0.cols) + 1) + "列";
      await page.getByRole("button", { name: cell, exact: true }).click();
      if (placed < 23) {
        for (const p of pages) {
          await expect(p.locator(".game-mini-stats")).toContainText(
            "已拼 " + (placed + 1) + " / 24",
          );
          await expect(p.locator(".piece-tray")).toContainText(
            "接力 " + (placed + 1) + " · 有保护",
          );
        }
      }
    }
    await result(one, two);
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("red-thread — two seats complete and rematch with 200ms delay", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=200&jitter=40&debug=1");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "red-thread", "一线牵", { level: "endless" });
    await expect(one.getByLabel("一线牵攀登画面")).toBeVisible();
    const lastInput = () =>
      one.evaluate(async () => {
        const w = window as any,
          code = w.observed.room.code;
        const r = await fetch(
          "/api/rooms/" +
            code +
            "/game-data?run=" +
            w.observed.game.run +
            "&kind=replay",
          {
            headers: {
              Authorization:
                "Bearer " + localStorage.getItem("duo.token." + code),
            },
          },
        );
        return (await r.json()).frames[0].at(-1)?.[1];
      });
    await one.keyboard.down("ArrowRight");
    await one.keyboard.down("d");
    await one.keyboard.up("d");
    await expect.poll(lastInput).toBe(2);
    await one.keyboard.up("ArrowRight");
    await expect.poll(lastInput).toBe(0);
    await one.keyboard.down("ArrowRight");
    await expect.poll(lastInput).toBe(2);
    await one.getByRole("button", { name: "💬 聊天", exact: true }).click();
    await one.getByLabel("聊天内容", { exact: true }).focus();
    await one.keyboard.up("ArrowRight");
    await expect.poll(lastInput).toBe(0);
    await one.getByRole("button", { name: "关闭", exact: true }).click();

    await one.keyboard.down("ArrowRight");
    await two.keyboard.down("ArrowRight");
    await one.waitForTimeout(2500);
    await one.keyboard.up("ArrowRight");
    await two.keyboard.up("ArrowRight");
    await one.keyboard.press("Space");
    await one.waitForTimeout(1000);
    await one.screenshot({
      path: "test-results/all-climbing.png",
      fullPage: true,
    });
    expect(
      await one.evaluate(async () => {
        const w = window as any,
          code = w.observed.room.code;
        const r = await fetch(
          "/api/rooms/" +
            code +
            "/game-data?run=" +
            w.observed.game.run +
            "&kind=replay",
          {
            headers: {
              Authorization:
                "Bearer " + localStorage.getItem("duo.token." + code),
            },
          },
        );
        return (await r.json()).tick;
      }),
    ).toBeGreaterThan(30);
    await b.setOffline(true);
    await expect(one.locator(".game-overlay")).toBeVisible({ timeout: 20000 });
    await b.setOffline(false);
    await expect(one.locator(".game-overlay")).toBeHidden({ timeout: 25000 });
    await one.getByRole("button", { name: "把这次的高度记下来" }).click();
    await result(one, two);
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("heart-bounce — two seats complete and rematch with 200ms delay", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=200&jitter=40&debug=1");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "heart-bounce", "颠颠爱心");
    for (const page of [one, two]) {
      const box = (await page
        .getByLabel("颠爱心画面，左右拖动接球")
        .boundingBox())!;
      await page.mouse.move(box.x + 10, box.y + 100);
    }
    await expect(one.locator(".result-page")).toBeVisible({ timeout: 40000 });
    await result(one, two);
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("heartbeat — two seats complete and rematch with 200ms delay", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=200&jitter=40&debug=1");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "heartbeat", "心跳节拍", { track: "meet" });
    for (const page of [one, two]) {
      await expect(page.getByLabel("心跳节拍三鼓道")).toBeVisible();
      await expect(page.getByLabel("曲目进度")).toBeVisible();
    }
    await one.keyboard.press("f");
    await two.keyboard.press("j");
    await one.screenshot({
      path: "test-results/all-heartbeat.png",
      fullPage: true,
    });
    await b.setOffline(true);
    await one.waitForTimeout(15000);
    await expect(one.locator(".game-overlay")).toContainText("这一局已暂停");
    const paused = await data(one);
    await b.setOffline(false);
    await expect(one.locator(".game-overlay")).toBeHidden({ timeout: 20000 });
    await expect
      .poll(async () => (await data(one)).startAt)
      .toBeGreaterThan(paused.startAt);
    await result(one, two);
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("puck-sling — sling pucks through the gap with real drags and reach a result", async ({
  browser,
}) => {
  test.setTimeout(240000);
  const sling = await import("../../shared/games/puck-sling/sim");
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=120&jitter=30");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("游戏验收甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("游戏验收乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("游戏验收乙");
    await start(one, two, "puck-sling", "桌上弹射冰球", { minutes: 2 });
    const label = "弹射冰球球桌：按住自己半场的冰球往后拉，松手弹出";
    await expect(one.getByLabel(label)).toBeVisible();
    // Each seat slings the free puck nearest the gap, by dragging on its own (flipped) view.
    async function shoot(page: Page, seat: 0 | 1) {
      const d = await data(page),
        s = sling.advance(d.base, d.shots, d.base.tick + 2000),
        mid = (q: any) => Math.hypot(q.x / 256 - 180, q.y / 256 - sling.MID),
        id = s.pucks
          .map((_: any, i: number) => i)
          .filter((i: number) => sling.grabbable(s.pucks[i], seat))
          .sort((x: number, y: number) => mid(s.pucks[x]) - mid(s.pucks[y]))[0];
      if (id === undefined) return;
      const q = s.pucks[id],
        x = q.x / 256,
        y = q.y / 256,
        l = mid(q),
        pull = 80 / l,
        box = (await page.getByLabel(label).boundingBox())!,
        screen = (bx: number, by: number) =>
          seat
            ? [
                box.x + (1 - bx / 360) * box.width,
                box.y + (1 - by / 640) * box.height,
              ]
            : [box.x + (bx / 360) * box.width, box.y + (by / 640) * box.height];
      const [sx, sy] = screen(x, y),
        [ex, ey] = screen(x - (180 - x) * pull, y - (sling.MID - y) * pull);
      await page.mouse.move(sx, sy);
      await page.mouse.down();
      await page.mouse.move(ex, ey, { steps: 6 });
      await page.mouse.up();
    }
    let shots = 0;
    for (let i = 0; i < 30; i++) {
      if (await one.locator(".result-page").isVisible()) break;
      await shoot(one, 0);
      if (i === 2) await shoot(two, 1);
      if (i === 1 && process.env.SLING_SHOTS) {
        await one.waitForTimeout(500);
        await one.screenshot({ path: process.env.SLING_SHOTS + "/seat0.png" });
        await two.screenshot({ path: process.env.SLING_SHOTS + "/seat1.png" });
      }
      await one.waitForTimeout(2600);
      shots = (await data(one))?.fired?.[0] ?? shots;
    }
    expect(shots).toBeGreaterThan(3);
    await result(one, two);
    expect(
      await one.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("love-slots — two seats pull, stop, confirm fate cards and finish", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 360, height: 740 } }),
    b = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/?lag=120&jitter=30");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("拉杆甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("喊停乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("喊停乙");
    await start(one, two, "love-slots", "心动老虎机", { pulls: 6 });
    const pages = [one, two];
    for (let pull = 0; pull < 6; pull++) {
      const d = await data(one),
        puller = pages[d.turn],
        partner = pages[1 - d.turn];
      await expect(
        partner.getByRole("button", { name: "拉下拉杆 🎰" }),
      ).toHaveCount(0);
      await puller.getByRole("button", { name: "押 2", exact: true }).click();
      await puller.getByRole("button", { name: "拉下拉杆 🎰" }).click();
      const stop = partner.getByRole("button", { name: "停！", exact: true });
      await expect(stop).toBeEnabled({ timeout: 5000 });
      if (pull === 0) {
        await partner.screenshot({ path: "test-results/slots-spinning.png" });
      }
      await stop.click();
      await expect(puller.locator(".fate-card")).toBeVisible();
      if (pull === 0)
        await puller.screenshot({ path: "test-results/slots-result.png" });
      const after = await data(puller),
        target = after.outcome.card.target,
        verifier =
          target === "both" ? puller : target === "puller" ? partner : puller;
      await verifier.getByRole("button", { name: /做到/ }).click();
      if (after.coins + 1 <= 0) break;
      if (pull < 5)
        await one.waitForFunction(
          (n) => (window as any).observed.game?.data.pull === n,
          pull + 1,
        );
    }
    await result(one, two);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("my-eyes — guide sees hearts and patrolling ghosts from round three", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const a = await browser.newContext({ viewport: { width: 390, height: 844 } }),
    b = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("看图甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("走路乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("走路乙");
    await start(one, two, "my-eyes", "你是我的眼");
    for (let round = 0; round < 3; round++) {
      const walker = round % 2 ? two : one,
        guide = round % 2 ? one : two,
        m = await data(guide);
      expect(m.hearts.length).toBeGreaterThan(0);
      expect((await data(walker)).hearts).toBeUndefined();
      await expect(guide.locator(".maze-cell.heart").first()).toBeVisible();
      if (round === 0) {
        await walker.getByText("快捷回应 · 告诉搭档", { exact: true }).click();
        await walker.getByRole("button", { name: "爱你哟" }).click();
        await expect(guide.locator(".maze-signal.reply")).toHaveText("爱你哟");
      }
      if (round === 2) {
        expect(m.ghosts.length).toBeGreaterThan(0);
        await expect(guide.locator(".maze-ghost").first()).toBeVisible();
        await guide.screenshot({ path: "test-results/eyes-guide-r3.png" });
        await walker.screenshot({ path: "test-results/eyes-walker-r3.png" });
        break;
      }
      await walkMaze(walker, guide, m);
      await walker.getByRole("button", { name: "交换身份，下一关 →" }).click();
      for (const page of [one, two]) {
        await page.waitForFunction(
          (r) => (window as any).observed.game.data.round === r,
          round + 1,
        );
      }
    }
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("tide-chess — two seats play 12 simultaneous turns through the board", async ({
  browser,
}) => {
  test.setTimeout(240000);
  const a = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    }),
    b = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await instrument(a);
  await instrument(b);
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  // 依次试手牌：能出就出，船要先点棋子再点终点
  async function playTurn(page: Page, seat: 0 | 1, turn: number) {
    const ports = page.locator(".ha-shores button");
    await expect(ports).toHaveCount(3);
    if (turn >= 4) {
      const previous = (await data(page)).previous[seat];
      await expect(ports.nth(previous)).toBeDisabled();
      await expect(ports.nth(previous)).toContainText("休");
    }
    const port = (turn + seat) % 3;
    await ports.nth(port).click();
    await expect(ports.nth(port)).toHaveAttribute("aria-pressed", "true");
    const cards = page.locator(".tide-card");
    const count = await cards.count();
    // 先取消上一次留下的选择（收回后牌仍是选中的）
    const selected = page.locator('.tide-card[aria-selected="true"]');
    if (await selected.count()) await selected.click();
    for (let i = 0; i < count; i++) {
      await cards.nth(i).click();
      for (let step = 0; step < 2; step++) {
        const option = page.locator(".tide-cell.option").first();
        if (await page.locator(".tide-go").isEnabled()) break;
        if (!(await option.count())) break;
        await option.click();
      }
      const playButton = page.locator(".tide-go");
      if (await playButton.isEnabled()) {
        const before = (await data(page)).turn;
        await playButton.click();
        // 先出的人看到“已出”；后出的人一出就结算，回合直接前进
        await page.waitForFunction((t) => {
          const o = (window as any).observed;
          return (
            o.game?.data.pick ||
            o.game?.data.turn > t ||
            o.room.phase === "result"
          );
        }, before);
        return;
      }
      await cards.nth(i).click();
    }
    throw new Error("no playable card");
  }
  try {
    await one.goto("/");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("潮汐甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("潮汐乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".couple-names")).toContainText("潮汐乙");
    await start(one, two, "tide-chess", "潮汐棋");
    await expect(one.locator(".tide-cell")).toHaveCount(42);
    // 自己的岸总在下方：两边最下面一行都是自己的岸
    const bottom = async (p: Page) =>
      Number(await p.locator(".tide-cell").last().getAttribute("data-cell"));
    expect(await bottom(one)).toBe(5);
    expect(await bottom(two)).toBe(41);
    for (let turn = 0; turn < 12; turn++) {
      await playTurn(one, 0, turn);
      // 对方还没出时，看不到你出了什么
      await expect(two.getByLabel("已出牌")).toBeVisible();
      expect((await data(one)).dock).toBe(turn % 3);
      const other = await data(two);
      expect(other.pick).toBeNull();
      expect(other.picked[0]).toBe(true);
      expect(other.dock).toBe(-1);
      if (turn === 0) {
        await one.getByRole("button", { name: "收回" }).click();
        await expect(one.locator(".tide-card")).toHaveCount(4);
        await expect(two.getByLabel("已出牌")).toBeHidden();
        expect((await data(one)).dock).toBe(-1);
        await playTurn(one, 0, turn);
      }
      await playTurn(two, 1, turn);
      await one.waitForFunction(
        (t) =>
          (window as any).observed.game?.data.turn > t ||
          (window as any).observed.room.phase === "result",
        turn,
      );
      if (turn < 11) {
        for (const page of [one, two]) {
          await expect(page.locator(".tide-reveal")).toBeVisible();
          const state = await data(page);
          expect(state.turn).toBe(turn + 1);
          expect(state.previous).toEqual([turn % 3, (turn + 1) % 3]);
          expect(state.last.outcomes).not.toContain("timeout");
        }
        expect((await data(one)).scores).toEqual((await data(two)).scores);
        expect((await data(one)).freight).toEqual((await data(two)).freight);
      }
    }
    await expect(one.locator(".result-page")).toBeVisible({ timeout: 20000 });
    await expect(two.locator(".result-page")).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("tide-chess async — the table card shows whose turn it is and survives a reload", async ({
  browser,
}) => {
  test.setTimeout(120000);
  const a = await browser.newContext({ viewport: { width: 390, height: 844 } }),
    b = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  try {
    await one.goto("/");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("慢棋甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("慢棋乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await expect(one.locator(".tide-entry")).toContainText("开一局慢棋");
    await one.locator(".tide-entry").click();
    await expect(one.getByRole("dialog", { name: "潮汐棋" })).toContainText(
      "放回背包",
    );
    await expect(two.locator(".tide-entry")).toContainText("开一局慢棋");
    await one.getByRole("button", { name: "开一局慢棋", exact: true }).click();
    await expect(two.locator(".tide-entry.yours")).toContainText(
      "1/12 · 轮到你",
    );
    await expect(one.locator(".tide-overlay")).toBeVisible();
    await expect(one).toHaveURL(/#tide$/);
    // 出一张能放的牌
    for (const name of ["灯", "珊瑚", "石", "浪"]) {
      const card = one.locator(".tide-card", { hasText: name }).first();
      if (!(await card.count())) continue;
      await card.click();
      if (name !== "浪") await one.locator(".tide-cell.option").first().click();
      break;
    }
    await expect(one.locator(".tide-go")).toHaveText(/^出牌 · /);
    await one.locator(".tide-go").click();
    await expect(one.locator(".tide-waiting")).toContainText("等 慢棋乙 出牌");
    await two.locator(".tide-entry").click();
    await expect(two.getByLabel("已出牌")).toBeVisible();
    // 刷新后直接回到棋盘，出过的牌还在
    await one.reload();
    await expect(one.locator(".tide-waiting")).toBeVisible();
    await one.getByRole("button", { name: "收起棋盘" }).click();
    await expect(one.locator(".tide-entry")).toContainText("等 慢棋乙");
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
test("island — plant, partner waters, harvest after real time, craft and ship a paper boat", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const advance = async (hours: number) => {
    for (let ms = hours * 3600000; ms > 0; ms -= 300000)
      await fetch("http://127.0.0.1:8792/advance", {
        method: "POST",
        body: JSON.stringify({ ms: Math.min(ms, 300000) }),
      });
  };
  const a = await browser.newContext({ viewport: { width: 390, height: 844 } }),
    b = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const one = await a.newPage(),
    two = await b.newPage(),
    errors: string[] = [];
  one.on("pageerror", (e) => errors.push(e.message));
  two.on("pageerror", (e) => errors.push(e.message));
  const mine = (p: Page) => p.locator(".shore.mine .plot");
  const plant = async (p: Page, i: number, name: string) => {
    await mine(p).nth(i).click();
    await p.getByRole("menuitem", { name: new RegExp("^" + name) }).click();
    await expect(p.getByRole("menu", { name: "种什么" })).toBeHidden();
  };
  try {
    await one.goto("/");
    await one.getByRole("button", { name: /创建房间，邀请/ }).click();
    await one.getByLabel("你的昵称").fill("岛主甲");
    await one.getByRole("button", { name: "创建我们的房间 ❤" }).click();
    await expect(one).toHaveURL(/\/r\//);
    await two.goto(one.url());
    await two.getByLabel("你的昵称").fill("岛主乙");
    await two.getByRole("button", { name: "进入房间 ❤" }).click();
    await one.locator(".isle-entry").click();
    await expect(one).toHaveURL(/#island$/);
    await expect(mine(one)).toHaveCount(3);
    // 东岸只能种自己的特产；种子从地块旁边弹出
    await mine(one).first().click();
    await expect(one.getByRole("menuitem", { name: /^珊瑚芽/ })).toHaveCount(0);
    await one.getByRole("menuitem", { name: /^石花/ }).click();
    await plant(one, 1, "月麦");
    await two.locator(".isle-entry").click();
    const thirsty = two.locator(".shore.theirs .plot.actionable");
    await expect(thirsty).toHaveCount(2);
    await thirsty.first().click();
    await expect(two.locator(".isle-toast")).toContainText("浇好了");
    await expect(one.locator(".shore.mine .plot.wet")).toHaveCount(1);
    await advance(8.1);
    const ripe = one.locator(".shore.mine .plot.ripe");
    await expect(ripe).toHaveCount(1, { timeout: 15000 });
    // 双击只收一次，东西飞进背包
    await ripe.dblclick();
    await expect(one.getByRole("button", { name: "背包，2 件" })).toBeVisible();
    await one.getByRole("button", { name: "工坊" }).click();
    const paper = one.locator(".recipe", { hasText: "纸" }).first();
    await expect(paper.locator(".chip-button")).toHaveText("做");
    await expect(
      one
        .locator(".recipe", { hasText: "灯油" })
        .first()
        .locator(".chip-button"),
    ).toBeDisabled();
    await paper.locator(".chip-button").click();
    await expect(paper.locator(".chip-button")).toBeDisabled();
    await one.getByRole("button", { name: "关闭" }).click();
    await one.getByRole("button", { name: "码头，寄纸船" }).click();
    await one.getByLabel("夹一句话").fill("想你");
    await one.getByRole("button", { name: /^放船/ }).click();
    await expect(two.locator(".sailing.to-me")).toHaveCount(1);
    await advance(1.1);
    await two
      .getByRole("button", { name: /^打开 .* 的纸船$/ })
      .click({ timeout: 15000 });
    await expect(two.locator(".letter-paper")).toHaveText("想你");
    // 服务器拒绝时说清原因，并回到真实状态
    await one.route(
      "**/island",
      (r) =>
        r.request().method() === "POST"
          ? r.fulfill({
              status: 400,
              contentType: "application/json",
              body: JSON.stringify({
                error: "INVALID",
                message: "这个操作现在还不能进行",
              }),
            })
          : r.continue(),
      { times: 1 },
    );
    await mine(one).nth(1).click();
    await one.getByRole("menuitem", { name: /^海莓/ }).click();
    await expect(one.locator(".isle-toast")).toHaveText("这块地已经种上了");
    // 重新打开页面，岛还是原样
    await one.reload();
    await expect(one.locator(".shore.mine .plot.planted")).toHaveCount(1);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
