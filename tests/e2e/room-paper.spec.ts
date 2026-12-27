import { test, expect, type Page, type Browser } from "@playwright/test";
import { games } from "../../shared/catalog";

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });

async function room(
  browser: Browser,
  check: (a: Page, b: Page) => Promise<void>,
  preparePartner?: (b: Page) => Promise<void>,
) {
  const [a, b] = await Promise.all(
    [320, 390].map((width) =>
      browser.newPage({
        viewport: { width, height: width === 320 ? 640 : 844 },
        hasTouch: true,
        isMobile: true,
      }),
    ),
  );
  try {
    await a.goto("/");
    await a.getByRole("button", { name: /创建房间，邀请/ }).click();
    await a.getByLabel("你的昵称").fill("夏天最甜的橘子");
    await button(a, "创建我们的房间 ❤").click();
    await a.waitForURL(/\/r\//);
    await preparePartner?.(b);
    await b.goto(a.url());
    await b.getByLabel("你的昵称").fill("秋天最暖的鹿角");
    await button(b, "进入房间 ❤").click();
    await expect(a.locator(".couple-names")).toContainText("秋天最暖的鹿角");
    await check(a, b);
  } finally {
    await Promise.all([a.close(), b.close()]);
  }
}
test("small-screen browsing keeps search and chat reachable, with no duplicate games", async ({
  browser,
}) => {
  await room(browser, async (a, b) => {
    for (const p of [a, b]) {
      const shelves = p.locator(".catalog .game-card");
      await expect(shelves).toHaveCount(games.length);
      const titles = await shelves.locator(".game-name").allTextContents();
      expect(titles.sort()).toEqual(games.map((g) => g.name).sort());
      await shelves.last().scrollIntoViewIfNeeded();
      await expect(button(p, "回到游戏搜索")).toBeInViewport();
      await button(p, "打开房间聊天").click();
      await expect(p.locator("dialog[open] .chat-log")).toBeVisible();
      await button(p, "关闭").click();
      await button(p, "回到游戏搜索").click();
      await expect(p.getByLabel("搜索游戏")).toBeInViewport();
      await p.getByLabel("搜索游戏").fill("塔罗");
      await expect(shelves).toHaveCount(1);
      await button(p, "了解命运塔罗").click();
      await expect(button(p, "一起玩这个 ❤")).toBeInViewport({ ratio: 0.98 });
      await button(p, "关闭").click();
      await p.getByLabel("搜索游戏").fill("");
      await expect(shelves).toHaveCount(games.length);
    }
  });
});
test("resume from the home game details reuses the room and consumes each invitation once", async ({
  browser,
}) => {
  await room(browser, async (a, b) => {
    const roomUrl = a.url();
    async function returnWith(name: string) {
      await a.goto("/");
      await a.locator(".feature-new").filter({ hasText: name }).click();
      await button(a, "回原房间玩").click();
      await expect(a).toHaveURL(roomUrl);
    }
    await b.locator(".catalog .game-card").last().scrollIntoViewIfNeeded();
    await returnWith("命运塔罗");
    await expect(b.locator(".proposal")).toContainText("命运塔罗");
    await expect(button(b, "好呀")).toBeInViewport();
    await button(b, "好呀").click();
    await expect(a.getByRole("dialog", { name: "命运塔罗" })).toBeVisible();
    await returnWith("动物酒馆");
    for (const p of [a, b]) {
      await expect(p.getByRole("dialog", { name: "命运塔罗" })).toBeVisible();
      await expect(button(p, "我准备好了")).toBeInViewport({ ratio: 0.98 });
    }
    await button(a, "关闭").click();
    await expect(b.locator("dialog[open]")).toHaveCount(0);
    await a.reload();
    for (const p of [a, b]) {
      await expect(p.locator(".couple-names")).toContainText("秋天最暖的鹿角");
      await expect(p.locator(".proposal")).toHaveCount(0);
    }
  });
});

test("a missed calibration is explained inside the ready sheet on a short phone", async ({
  browser,
}) => {
  await room(browser, async (a, b) => {
    await button(a, "了解心跳节拍").click();
    await button(a, "一起玩这个 ❤").click();
    await button(b, "好呀").click();
    await expect(button(a, "我准备好了")).toBeEnabled();
    await a.locator(".calibration").waitFor({ state: "attached" });
    await button(a, "我准备好了").click();
    const alert = a.locator("dialog[open]").getByRole("alert");
    await expect(alert).toContainText("校准");
    await expect(alert).toBeInViewport({ ratio: 0.98 });
    await expect(button(a, "开始 8 次节拍校准")).toBeInViewport();
    await expect(button(a, "我准备好了")).toBeInViewport({ ratio: 0.98 });
    await button(a, "关闭").click();
    await expect(b.locator("dialog[open]")).toHaveCount(0);
  });
});

test("the entry titles use the small font and offscreen covers load on scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".feature-new")).toHaveCount(2);
  const loadedFaces = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts]
        .filter((f) => f.status === "loaded")
        .map((f) => f.family.replace(/["']/g, ""));
    });
  await expect.poll(loadedFaces).toContain("DuoEntry");
  expect(await loadedFaces()).not.toContain("DuoDisplay");
  for (const name of ["命运塔罗", "动物酒馆"]) {
    await page.locator(".feature-new").filter({ hasText: name }).click();
    await expect(page.locator(".game-summary h2")).toHaveText(name);
    expect(await loadedFaces()).not.toContain("DuoDisplay");
    await button(page, "关闭").click();
  }
  await page.locator(".more-games").click();
  const covers = page.locator(".game-print img");
  await expect(covers).toHaveCount(games.length);
  await expect
    .poll(() =>
      covers.first().evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(
    await covers
      .last()
      .evaluate((img) => (img as HTMLImageElement).naturalWidth),
  ).toBe(0);
  await covers.last().scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      covers.last().evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await button(page, "了解双人贪吃蛇").click();
  await expect(page.locator(".game-summary h2")).toHaveText("双人贪吃蛇");
  await expect.poll(loadedFaces).toContain("DuoDisplay");
});

test.describe("instruction requests", () => {
  // Playwright cannot intercept requests already handled by a service worker.
  test.use({ serviceWorkers: "block" });
  test("slow instructions recover in the open sheet without reloading", async ({
    page,
  }) => {
    let release!: () => void;
    const outage = new Promise<void>((resolve) => {
      release = resolve;
    });
    let requests = 0;
    await page
      .context()
      .route(/\/assets\/rules-text-[^/]+\.json$/, async (route) => {
        requests++;
        if (requests > 1) return route.continue();
        await outage;
        await route.fulfill({ status: 503, body: "" });
      });
    await page.goto("/");
    expect(requests).toBe(0);
    await page.locator(".more-games").click();
    await page.getByLabel("搜索游戏").fill("合作扫雷");
    await button(page, "了解合作扫雷").click();
    try {
      await expect(page.locator("dialog[open] .rules-status")).toContainText(
        "正在加载玩法",
      );
      await expect(button(page, "一起玩这个 ❤")).toBeInViewport();
    } finally {
      release();
    }
    await button(page, "重新加载玩法").click();
    const rules = page.locator("dialog[open] .rules li");
    await expect(rules).toHaveCount(5);
    await expect(rules.last()).toContainText("上下左右");
    await button(page, "关闭").click();
    await page.getByLabel("搜索游戏").fill("双人数独");
    await button(page, "了解双人数独").click();
    await expect(rules.first()).toBeVisible();
    await expect(rules.first()).not.toContainText("母港");
    expect(requests).toBe(2);
  });
});

test("both partners calibrate and start by sight without a working audio device", async ({
  browser,
}) => {
  await room(browser, async (a, b) => {
    const errors: string[] = [];
    for (const p of [a, b])
      p.on("pageerror", (error) => errors.push(error.message));
    await a.evaluate(() => {
      Object.defineProperty(window, "AudioContext", {
        value: undefined,
        configurable: true,
      });
    });
    await b.evaluate(() => {
      Object.defineProperty(window, "AudioContext", {
        value: class {
          state = "suspended";
          currentTime = 0;
          async resume() {
            throw new Error("audio disabled");
          }
        },
        configurable: true,
      });
    });
    await button(a, "了解心跳节拍").click();
    await button(a, "一起玩这个 ❤").click();
    await button(b, "好呀").click();
    await Promise.all(
      [a, b].map(async (p) => {
        await button(p, "开始 8 次节拍校准").tap();
        const pad = p.locator(".calibration-pad");
        await expect(pad).toBeInViewport({ ratio: 0.98 });
        // Deliberately miss one beat. Use touch coordinates so WebKit's
        // actionability checks do not consume the 450 ms timing window.
        for (let i = 1; i <= 12; i++) {
          await p.waitForFunction(
            (n) => {
              const current =
                document.querySelector<HTMLElement>(".calibration-pad");
              return !current || Number(current.dataset.beat) >= n;
            },
            i,
            { polling: 32, timeout: 2900 },
          );
          if (!(await pad.count())) break;
          if (i !== 3) {
            const box = await pad.boundingBox();
            if (!box) throw new Error("missing calibration pad");
            await p.touchscreen.tap(
              box.x + box.width / 2,
              box.y + box.height / 2,
            );
          }
          if (i === 8) await expect(pad).toBeVisible();
        }
        await expect(p.locator(".calibration small")).toContainText("输入补偿");
        await button(p, "我准备好了").tap();
      }),
    );
    for (const p of [a, b])
      await expect(p.getByTestId("heartbeat-stage")).toBeVisible();
    await expect(a.locator(".arcbeat-sound")).toHaveText("无声模式");
    expect(errors).toEqual([]);
  });
});

test("ships, harbour arrows and the active board stay inside a short phone", async ({
  browser,
}) => {
  await room(browser, async (a, b) => {
    await b.setViewportSize({ width: 375, height: 740 });
    for (const [name, selector] of [
      ["吹牛骰", ".ft-duel"],
      ["合作扫雷", ".sea-harbours"],
      ["围住小猫", ".rt-cattrap"],
    ] as const) {
      await button(a, "了解" + name).click();
      await button(a, "一起玩这个 ❤").click();
      await button(b, "好呀").click();
      for (const p of [a, b]) await button(p, "我准备好了").click();
      for (const p of [a, b]) {
        await expect(p.locator(selector)).toBeVisible({ timeout: 20000 });
        await expect(p.locator(".game-overlay")).toHaveCount(0);
        await expect(p.locator(selector)).toBeInViewport({ ratio: 0.99 });
        expect(
          await p.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
        ).toBe(0);
        if (name === "吹牛骰") {
          const ships = p.locator(".ft-ship");
          await expect(ships).toHaveCount(2);
          const [left, call, right] = await p
            .locator(".ft-duel > *")
            .evaluateAll((elements) =>
              elements.map((e) => {
                const { left, right } = e.getBoundingClientRect();
                return [left, right];
              }),
            );
          expect(left[1]).toBeLessThanOrEqual(call[0] + 1);
          expect(call[1]).toBeLessThanOrEqual(right[0] + 1);
        } else if (name === "合作扫雷") {
          const arrows = p.locator(".portname > svg:last-child");
          await expect(arrows).toHaveCount(3);
          expect(
            await arrows.evaluateAll((list) =>
              list.map((x) => Math.round(x.getBoundingClientRect().width)),
            ),
          ).toEqual([16, 16, 16]);
        } else {
          await expect(p.locator(".rt-dock")).toBeInViewport({ ratio: 0.99 });
        }
      }
      await button(a, "退出本局").click();
      await button(a, "结束本局").click();
      await expect(b.locator(".result-page")).toBeVisible();
      await button(a, "换个游戏").click();
      await expect(b.locator(".catalog")).toBeVisible();
    }
  });
});

test("a rematch waits for a lost connection and keeps the other player's vote", async ({
  browser,
}) => {
  // WebKit can keep an existing socket alive after setOffline(true).
  // Suppress delivery first, then cut the link while the sheet is visible.
  let paused = false;
  let cutLink: () => Promise<void>;
  await room(
    browser,
    async (a, b) => {
      await button(a, "了解合作扫雷").click();
      await button(a, "一起玩这个 ❤").click();
      await button(b, "好呀").click();
      await button(a, "我准备好了").click();
      await button(b, "我准备好了").click();
      await expect(a.locator(".sea-harbours")).toBeVisible();
      await button(a, "退出本局").click();
      await button(a, "结束本局").click();
      await expect(b.locator(".result-page")).toBeVisible();
      await expect(button(b, "保存图片 ↗")).toBeEnabled();

      const note = b.locator(".rematch-note");
      paused = true;
      await b.context().setOffline(true);
      await expect(note).toContainText("正在重连", { timeout: 20000 });
      await expect(button(b, "再来一局")).toBeDisabled();
      await expect(button(b, "换个游戏")).toBeDisabled();
      await expect(button(b, "保存图片 ↗")).toBeEnabled();
      await cutLink();
      await button(a, "再来一局").click();
      await expect(button(a, "等 TA 确认…")).toBeDisabled();
      paused = false;
      await b.context().setOffline(false);
      await expect(note).toContainText("TA 已经准备好", { timeout: 20000 });
      await expect(button(b, "换个游戏")).toBeEnabled();
      await button(b, "再来一局").click();
      for (const p of [a, b])
        await expect(button(p, "我准备好了")).toBeEnabled();
    },
    async (b) => {
      await b.routeWebSocket("**/ws", (socket) => {
        if (paused) return socket.close();
        const server = socket.connectToServer();
        server.onMessage((message) => {
          if (!paused) socket.send(message);
        });
        cutLink = async () => {
          await Promise.all([socket.close(), server.close()]);
        };
      });
    },
  );
});
