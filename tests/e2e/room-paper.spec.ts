import { test, expect, type Page, type Browser } from "@playwright/test";
import { games } from "../../shared/catalog";

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });

async function room(
  browser: Browser,
  check: (a: Page, b: Page) => Promise<void>,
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
