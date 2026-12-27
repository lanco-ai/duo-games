import { test, expect, type Page } from "@playwright/test";
test("two mobile players share the new tables", async ({ browser }) => {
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
    const route = a.getByLabel("选择路线").locator("option:checked");
    await expect(route).toContainText("果园大作战");
    await btn(a, "下一条路线").click();
    await expect(route).toContainText("双人解谜社");
    if (process.env.DUO_SNAP)
      await a.screenshot({ path: "test-results/trails.png" });
    await a.locator(".route-sheet li button").first().click();
    await expect(a.locator("dialog[open]")).toHaveAttribute(
      "aria-label",
      "双人迷宫",
    );
    await a.locator("dialog[open] .close-button").click();
    const games = [
      ["snake", "双人贪吃蛇"],
      ["liar", "吹牛骰"],
      ["melon", "合成大西瓜"],
      ["taboo", "禁词描述"],
      ["onestroke", "一笔画"],
      ["lock", "合作密码锁"],
      ["sudoku", "双人数独"],
      ["hanoi", "双人汉诺塔"],
      ["tug", "拔河"],
      ["connect4", "四子连珠"],
      ["2048", "一起 2048"],
      ["mazeduo", "双人迷宫"],
    ];
    for (const [id, name] of games) {
      console.log("playing", name);
      await btn(a, "了解" + name).click();
      await btn(a, "一起玩这个 ❤").click();
      await btn(b, "好呀").click();
      await btn(a, "我准备好了").click();
      await btn(b, "我准备好了").click();
      await expect(a.locator(".game-overlay")).toBeVisible();
      for (const p of [a, b]) {
        await expect(p.locator(".game-overlay")).toBeHidden();
        await expect(p.locator(`.mini-stage[data-game="${id}"]`)).toBeVisible();
        await expect(p.locator(".stage-loading")).toBeHidden();
        await expect
          .poll(() =>
            p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
          )
          .toBeLessThanOrEqual(1);
      }
      if (id === "melon") await expect(a.locator(".melon-slice")).toBeEnabled();
      if (process.env.DUO_SNAP)
        await b.screenshot({ path: "test-results/" + id + ".png" });
      const players = async (selector: string) =>
        (await a.locator(selector).count()) ? [a, b] : [b, a];
      if (id === "snake") {
        const head = (p: Page) => p.locator("[data-head]").first();
        await a.waitForTimeout(1900);
        await expect(head(a)).toHaveAttribute("data-head", "39");
        await btn(a, "向下").tap();
        await expect(head(b)).toHaveAttribute("data-head", "51");
        await a.waitForTimeout(700);
        await expect(head(a)).toHaveAttribute("data-head", "51");
        await a.keyboard.down("ArrowRight");
        await a.waitForTimeout(625);
        await a.keyboard.up("ArrowRight");
        await a.waitForTimeout(300);
        const after = await head(a).getAttribute("data-head");
        expect(Number(after)).toBeGreaterThan(52);
        await a.waitForTimeout(520);
        await expect(head(b)).toHaveAttribute("data-head", after!);
        await expect(a.locator("[data-head]").last()).toHaveAttribute(
          "data-head",
          "104",
        );
      }
      if (id === "liar") {
        const [x, y] = await players("[data-bid]:enabled");
        for (const p of [x, y])
          await expect(p.locator(".ft-dice .ft-die")).toHaveCount(5);
        await x.locator('[data-count="4"]').tap();
        await x.locator('[data-face="5"]').tap();
        if (process.env.DUO_SNAP) {
          await x.waitForTimeout(850);
          await x.screenshot({ path: "test-results/bid.png" });
        }
        await btn(x, "喊 4 个 5 点").tap();
        await expect(y.locator(".ft-duel strong")).toContainText("4 个");
        await expect(y.locator(".ft-duel .ft-die")).toHaveAttribute(
          "aria-label",
          "5 点",
        );
        await btn(y, "抓谎 · 不足 4 个").tap();
        for (const p of [x, y]) {
          const dice = p.locator(".ft-dice .ft-die");
          await expect(dice).toHaveCount(10);
          const hits = await dice.evaluateAll(
            (all) =>
              all.filter((die) =>
                ["1 点", "5 点"].includes(die.getAttribute("aria-label")!),
              ).length,
          );
          await expect(p.locator(".tb-bottom")).toContainText(
            `实有 ${hits} 个`,
          );
          await expect(p.locator(".mini-bar .post-score")).toHaveText(
            hits < 4 === (p === x) ? ["3", "4"] : ["4", "3"],
          );
        }
      }
      if (id === "melon") {
        const jar = a.locator(".arena-melon canvas");
        await a.locator(".melon-slice").tap();
        await expect(a.locator(".melon-slice")).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        await jar.scrollIntoViewIfNeeded();
        const r = (await jar.boundingBox())!;
        await a.mouse.move(r.x + r.width * 0.04, r.y + r.height * 0.94);
        await a.mouse.down();
        await a.mouse.move(r.x + r.width * 0.95, r.y + r.height * 0.94, {
          steps: 9,
        });
        await a.mouse.up();
        await expect(b.locator(".mini-stage")).toContainText("一刀切了 4 个");
      }
      if (id === "taboo") {
        const word = await a.locator(".vault-card > b").innerText();
        await expect(b.locator(".vault-card > b")).toHaveText(/^[？\s]+$/);
        await expect(b.locator(".vault-card")).not.toContainText(word);
        const clue = a.locator(".vault input");
        await clue.fill(word);
        await expect(btn(a, "发送线索")).toBeDisabled();
        await expect(a.locator(".vault-no .bad").first()).toBeVisible();
        await clue.fill("试试联想");
        await btn(a, "发送线索").tap();
        await expect(b.locator(".vault-log")).toContainText("试试联想");
        await b
          .locator(".vault-options")
          .getByRole("button", { name: word, exact: true })
          .tap();
        await btn(b, "确认选择").tap();
        // 首条猜中得 3 分，短波频道再加 2 分。
        for (const p of [a, b]) {
          await expect(p.locator(".vault-log")).toContainText(
            word + " · 第 1 条猜中 +5",
          );
          await expect(p.locator(".mini-bar .post-score")).toHaveText([
            "5",
            "5",
          ]);
        }
        await expect(b.locator(".vault-no")).toBeVisible();
        await expect(a.locator(".vault-card > b")).toHaveText(/^[？\s]+$/);
      }
      if (id === "onestroke") {
        const [x, y] = await players('.pt-step[aria-label^="走"]');
        await y.locator(".pt-step.available").first().tap();
        await x.locator(".pt-step.marked").tap();
        await expect(y.locator(".pt-trail")).toContainText("已走 2 /");
        await y.locator(".pt-tools button").first().tap();
        await expect(x.locator(".pt-trail")).toContainText("已走 1 /");
      }
      if (id === "lock") {
        const [x, y] = await players(".pt-six button:enabled");
        for (const color of ["红", "绿", "绿", "黄"])
          await btn(x, "选择" + color + "色").tap();
        await x.locator(".pt-hot").tap();
        await expect(y.locator(".pt-guesses")).toBeVisible();
        await expect(y.locator(".pt-six button").first()).toBeEnabled();
      }
      if (id === "sudoku") {
        const [x, y] = await players(".porcelain button:enabled");
        const cells = await x.locator(".glaze button").allTextContents();
        expect(cells).toHaveLength(16);
        const first = cells.findIndex((v) => v.includes("和"));
        expect(first).toBeGreaterThanOrEqual(0);
        const answer = firstKiln(cells);
        await y.locator(".glaze button").nth(first).tap();
        await expect(x.locator(".glaze .indicated")).toHaveCount(2);
        await x.locator(".glaze button").nth(first).tap();
        await x
          .locator(".porcelain button")
          .filter({ hasText: answer.join("") })
          .tap();
        for (const p of [x, y]) {
          for (const [offset, value] of answer.entries())
            await expect(
              p.locator(".glaze button").nth(first + offset),
            ).toHaveText(String(value));
          await expect(p.locator(".ivory")).toContainText("失误 0/6");
        }
        await expect(y.locator(".porcelain button").first()).toBeEnabled();
      }
      if (id === "hanoi") {
        const [x, y] = await players(".pt-peaks button:enabled");
        await x.locator(".pt-peaks button").first().tap();
        await x.locator(".pt-peaks button").last().tap();
        await expect(
          y.locator(".pt-peaks button").last().locator(".pt-disc"),
        ).toHaveCount(1);
        await expect(y.locator(".pt-hanoi")).toContainText("已走 1 步");
      }
      if (id === "tug") {
        await a.locator(".ref-hit").tap();
        await expect(b.locator(".mini-status")).toContainText("要被拉过去了");
      }
      if (id === "connect4") {
        const [x, y] = await players(".bt-column:enabled");
        await x.locator(".bt-column").nth(2).tap();
        await expect(x.locator(".bt-hole.ghost")).toHaveCount(1);
        await btn(x, "落第 3 列").tap();
        await expect(
          y.locator(".bt-column").nth(2).locator(".latest"),
        ).toHaveCount(1);
      }
      if (id === "2048") {
        const [x, y] = await players(".orchard-key:enabled");
        const start = await y.locator(".merge-sq").allTextContents();
        await x.locator(".orchard-key:enabled").first().tap();
        await expect
          .poll(() => y.locator(".merge-sq").allTextContents())
          .not.toEqual(start);
        await expect(y.locator(".orchard-key:enabled").first()).toBeVisible();
      }
      if (id === "mazeduo") {
        const right = await a.locator('[data-maze="13"]:not(.grove)').count();
        const dir = right ? "右" : "下";
        await btn(a, "提示" + dir).tap();
        await expect(b.locator(".mini-status")).toContainText(/TA 说/);
        await expect(b.locator(".mini-status")).toContainText(dir);
        await btn(b, "向" + dir).tap();
        for (const p of [a, b]) {
          await expect(p.locator(".mini-bar")).toContainText(
            "1/80 步 · 撞墙 0/",
          );
          await expect(p.locator(".runner")).toHaveAttribute(
            "data-maze",
            right ? "13" : "23",
          );
        }
      }
      await a.getByLabel("退出本局").click();
      await btn(a, "结束本局").click();
      await expect(b.locator(".result-page")).toBeVisible();
      await btn(a, "换个游戏").click();
    }
    expect(errors).toEqual([]);
  } finally {
    await a.context().close();
    await b.context().close();
  }
});

// First board: horizontal pairs on a 4×4 grid. Use only the visible
// numbers and pair sums, since both the puzzle and the options vary by run.
function firstKiln(cells: string[]) {
  const grid = cells.map((s) => Number(s) || 0);
  const fits = (i: number, n: number) =>
    !grid.some(
      (v, j) =>
        v === n &&
        (Math.floor(i / 4) === Math.floor(j / 4) ||
          i % 4 === j % 4 ||
          (Math.floor(i / 8) === Math.floor(j / 8) &&
            Math.floor((i % 4) / 2) === Math.floor((j % 4) / 2))),
    );
  function fill(): boolean {
    const i = grid.indexOf(0);
    if (i < 0) return true;
    const sum = Number(cells[i].match(/\d+/)?.[0]);
    for (let left = 1; left <= 4; left++) {
      const right = sum - left;
      if (
        !(right >= 1 && right <= 4) ||
        left === right ||
        !fits(i, left) ||
        !fits(i + 1, right)
      )
        continue;
      grid[i] = left;
      grid[i + 1] = right;
      if (fill()) return true;
      grid[i] = grid[i + 1] = 0;
    }
    return false;
  }
  const start = grid.indexOf(0);
  expect(fill()).toBe(true);
  return grid.slice(start, start + 2);
}
