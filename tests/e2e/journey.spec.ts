import { test, expect, type Page } from "@playwright/test";
test("two players continue to the next stop, retaining shared progress", async ({
  browser,
}) => {
  test.setTimeout(200000);
  const errors: string[] = [];
  const [a, b] = await Promise.all(
    [390, 360].map(async (width) => {
      const ctx = await browser.newContext({
        viewport: { width, height: width === 390 ? 844 : 740 },
        hasTouch: true,
        isMobile: true,
      });
      const p = await ctx.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      return p;
    }),
  );
  const btn = (p: Page, name: string) =>
    p.getByRole("button", { name, exact: true });
  try {
    await a.goto("/");
    await a.getByRole("button", { name: /创建房间，邀请/ }).click();
    await a.getByLabel("你的昵称").fill("橘子");
    await btn(a, "创建我们的房间 ❤").click();
    await a.waitForURL(/\/r\//);
    await b.goto(a.url());
    await b.getByLabel("你的昵称").fill("鹿角");
    await btn(b, "进入房间 ❤").click();
    await expect(a.locator(".couple-names")).toContainText("鹿角");
    await btn(a, "闯关地图").click();
    await btn(a, "下一条路线").click();
    await a.locator(".rt-tabs button").filter({ hasText: "宝石" }).click();
    await expect(a.locator(".route-sheet")).toContainText("30 步内拼好");
    if (process.env.DUO_SNAP)
      await a.screenshot({ path: "test-results/map.png" });
    await a.locator("dialog[open] .close-button").click();
    await btn(a, "了解四子连珠").click();
    await btn(a, "一起玩这个 ❤").click();
    await btn(b, "好呀").click();
    await expect(b.locator(".quest-gem")).toContainText("20 子");
    await btn(a, "我准备好了").click();
    await btn(b, "我准备好了").click();
    await Promise.all([a, b].map((p) => p.locator(".bt-columns").waitFor()));
    await expect
      .poll(
        async () =>
          (await a.locator(".bt-column:enabled").count()) +
          (await b.locator(".bt-column:enabled").count()),
      )
      .toBe(7);
    const first = (await a.locator(".bt-column").first().isEnabled()) ? a : b;
    const second = first === a ? b : a;
    for (let i = 0; i < 7; i++) {
      const p = i % 2 ? second : first,
        col = i % 2 ? 4 : 3;
      const button = p.locator(".bt-column").nth(col - 1);
      await expect(button).toBeEnabled();
      await button.tap();
      await btn(p, "落第 " + col + " 列").tap();
    }
    for (const p of [a, b]) {
      await expect(p.locator(".quest-counts")).toContainText("记录 1 局");
      await expect(p.locator(".quest-counts")).toContainText("★ 1 次");
      await expect(p.locator(".quest-after button")).toContainText(
        "消失井字棋",
      );
    }
    if (process.env.DUO_SNAP)
      await a.screenshot({
        path: "test-results/route-end.png",
        fullPage: true,
      });
    await a.locator(".quest-after button").tap();
    await btn(b, "好呀").tap();
    await expect(b.locator(".intro-art")).toBeVisible();
    await b.locator("dialog[open] .close-button").tap();
    await expect(a.locator(".post-count")).toContainText("1 / 103");
    await a.reload();
    await expect(a.locator(".post-count")).toContainText("1 / 103");
    expect(errors).toEqual([]);
  } finally {
    await Promise.all([a.context().close(), b.context().close()]);
  }
});
