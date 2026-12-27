import { test, expect, type Browser, type Page } from "@playwright/test";

const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const label = (p: Page) => p.locator(".story-strip");
const phase = (p: Page) => p.locator("section.story");
const still = async (p: Page, name: string) => {
  if (!process.env.DUO_STORY_SNAPS) return;
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images]
        .filter(
          (img) =>
            img.getBoundingClientRect().top < innerHeight &&
            img.getBoundingClientRect().bottom > 0 &&
            img.width > 0,
        )
        .map((img) => img.decode()),
    );
  });
  await p.screenshot({
    path: process.env.DUO_STORY_SNAPS + "/" + name + ".png",
    animations: "disabled",
  });
};

async function asPair(
  browser: Browser,
  id: string,
  game: string,
  play: (pages: Page[]) => Promise<void>,
) {
  const errors: string[] = [];
  const pages = await Promise.all(
    [
      [390, 844],
      [360, 740],
    ].map(async ([width, height]) => {
      const p = await browser.newPage({
        viewport: { width, height },
        hasTouch: true,
        isMobile: true,
      });
      p.on("pageerror", (e) => errors.push(e.message));
      return p;
    }),
  );
  const [a, b] = pages;
  try {
    await a.goto("/");
    await a.locator(".feature-new").filter({ hasText: game }).click();
    await expect(a.getByRole("dialog")).toHaveAccessibleName(game);
    await still(a, id + "-details");
    await btn(a, "一起玩这个 ❤").click();
    await a.getByLabel("你的昵称").fill("橘子");
    await btn(a, "创建我们的房间 ❤").click();
    await a.waitForURL(/\/r\//);
    await expect(a.locator(".proposal")).toContainText(game);
    await b.goto(a.url());
    await b.getByLabel("你的昵称").fill("鹿角");
    await btn(b, "进入房间 ❤").click();
    await expect(b.locator(".proposal")).toContainText(game);
    await still(b, id + "-invite");
    await btn(b, "好呀").click();
    for (const p of pages) {
      const rules = p.locator(".rules li");
      if (id === "animal-tavern") {
        await expect(rules).toHaveCount(4);
        await expect(rules.last()).toContainText("只剩两种可能");
      } else {
        await expect(rules).toHaveCount(3);
        await expect(rules.last()).toContainText("猜中三次");
      }
      await expect(btn(p, "我准备好了")).toBeInViewport({ ratio: 0.95 });
    }
    await btn(b, "我准备好了").click();
    await expect(a.locator(".ready-status.is-ready")).toContainText("鹿角");
    await still(a, id + "-ready");
    await btn(a, "我准备好了").click();
    await Promise.all(
      pages.map(async (p) => {
        await expect(phase(p)).toBeVisible();
        await expect(p.locator(".game-overlay")).toBeHidden();
        await expect(p.locator(".story-primary")).toBeInViewport({
          ratio: 0.92,
        });
      }),
    );
    await play(pages);
    for (const p of pages) {
      await expect(p.locator(".result-page")).toHaveAttribute("data-game", id);
      await expect
        .poll(() =>
          p
            .locator(".album-art img")
            .evaluate((img) => (img as HTMLImageElement).naturalWidth),
        )
        .toBe(504);
      const end = await p.locator(".result-page").getAttribute("data-ending");
      await still(p, id + "-" + end + "-" + (p === a ? "a" : "b"));
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
      ).toBe(0);
    }
    expect(errors).toEqual([]);
  } finally {
    await Promise.all(pages.map((p) => p.close()));
  }
}
async function confirm(pages: Page[]) {
  const next = (p: Page) => p.locator(".story-next .story-primary");
  await next(pages[0]).click();
  await expect(next(pages[0])).toBeDisabled();
  await expect(pages[1].locator(".story-next small")).toContainText("准备好");
  await next(pages[1]).click();
}
for (const hits of [4, 2]) {
  test(
    "命运塔罗 · 双人猜中 " + hits + " 次，轮流出题并同时揭晓",
    async ({ browser }) => {
      await asPair(browser, "fate-tarot", "命运塔罗", async (pages) => {
        const [a, b] = pages;
        let prev: Page | undefined;
        for (let round = 1; round <= 6; round++) {
          for (const p of pages) {
            await expect(label(p)).toContainText(round + "/6");
            await expect(phase(p)).toHaveAttribute("data-phase", "choose");
          }
          const asker =
            (await phase(a).getAttribute("data-asker")) === "me" ? a : b;
          const guess = asker === a ? b : a;
          expect(asker).not.toBe(prev);
          prev = asker;
          await expect(phase(guess)).toHaveAttribute("data-asker", "partner");
          const face = (p: Page, i: number) => p.locator(".arcana").nth(i);
          const lock = (p: Page) => p.locator(".tarot-choice .story-primary");
          await expect(a.locator(".tarot-question")).toHaveText(
            await b.locator(".tarot-question").innerText(),
          );
          const i = round % 3;
          if (round === 1) {
            await expect(guess.locator(".tarot-light")).toBeDisabled();
            await face(asker, 0).click();
            await still(asker, "tarot-answer");
          }
          await face(asker, i).click();
          await lock(asker).click();
          await expect(lock(asker)).toContainText("等待揭晓");
          await expect(guess.locator(".arcana-flag")).toHaveCount(0);
          if (round === 1 && hits === 4) {
            await asker.reload();
            await expect(face(asker, i)).toHaveAttribute(
              "aria-pressed",
              "true",
            );
            await expect(lock(asker)).toContainText("等待揭晓");
            await expect(guess.locator(".game-overlay")).toBeHidden({
              timeout: 20000,
            });
          }
          if (round <= 2) {
            await guess.locator(".tarot-light").click();
            await expect(guess.locator(".arcana.removed")).toHaveCount(1);
            await expect(face(guess, i)).toBeEnabled();
            await still(guess, "tarot-light-" + round);
          } else await expect(guess.locator(".tarot-light")).toHaveCount(0);
          await face(guess, round <= hits ? i : (i + 1) % 3).click();
          await lock(guess).click();
          for (const p of pages) {
            await expect(phase(p)).toHaveAttribute("data-phase", "reveal");
            await expect(face(p, i)).toHaveClass(/answer/);
            await expect(label(p)).toContainText(Math.min(round, hits) + " 星");
            await expect(p.locator(".tarot-history article")).toHaveCount(
              round,
            );
            await expect(p.locator(".tarot-reading")).toHaveText(
              (await asker.locator(".tarot-reading").textContent()) as string,
            );
          }
          if (round === 1 || round === 5)
            await still(a, "tarot-reveal-" + round);
          if (round === 6) {
            await a.locator(".tarot-history summary").click();
            await expect(
              a.locator(".tarot-history article").first(),
            ).toBeVisible();
            await a.locator(".tarot-history summary").click();
          }
          await confirm(pages);
        }
        for (const p of pages)
          await expect(p.locator(".result-page")).toHaveAttribute(
            "data-ending",
            hits >= 3 ? "win" : "loss",
          );
      });
    },
  );
}
for (const tie of [false, true]) {
  test(
    "动物酒馆 · 六杯对局" + (tie ? "平分" : "分出胜负"),
    async ({ browser }) => {
      test.setTimeout(200000);
      await asPair(browser, "animal-tavern", "动物酒馆", async (pages) => {
        const [a, b] = pages;
        await a
          .locator(".tavern-role")
          .nth(tie ? 2 : 0)
          .click();
        await still(a, "tavern-roles");
        await a.locator(".story-primary").click();
        await expect(a.locator(".story-primary")).toContainText("等 TA");
        await expect(b.locator(".tavern-role[aria-pressed=true]")).toHaveCount(
          0,
        );
        await b
          .locator(".tavern-role")
          .nth(tie ? 3 : 1)
          .click();
        await b.locator(".story-primary").click();
        const scores = [0, 0];
        const observed = new Set<Page>();
        for (let round = 1; round <= 6; round++) {
          const winner = tie ? round % 2 : 0;
          let pours = 0;
          while (true) {
            expect(++pours).toBeLessThanOrEqual(2);
            for (const p of pages) {
              await expect(label(p)).toContainText("第 " + round + " / 6 杯");
              await expect(phase(p)).toHaveAttribute("data-phase", "pour");
            }
            const giver =
              (await phase(a).getAttribute("data-turn")) === "me" ? a : b;
            const guest = giver === a ? b : a;
            await expect(phase(guest)).toHaveAttribute("data-turn", "partner");
            const level = Number.parseInt(
              await giver.locator(".tavern-level").innerText(),
            );
            expect(level).toBeLessThanOrEqual(5);
            const pass = level < 5;
            const challenge = !pass && round % 2 === 1;
            const overflow = challenge
              ? guest === pages[winner]
              : giver === pages[winner];
            const actual = pass ? 5 - level : overflow ? 4 : 3;
            const claim = pass ? actual + 1 : overflow ? 3 : 4;
            const values = giver.getByRole("group", { name: "实际倒入" });
            const claims = giver.getByRole("group", { name: "告诉对方" });
            await values.getByRole("button", { name: String(actual) }).click();
            await expect(
              claims.getByRole("button", { name: actual > 2 ? "1" : "4" }),
            ).toBeDisabled();
            await claims.getByRole("button", { name: String(claim) }).click();
            if (!pass && round <= 2) await still(giver, "tavern-pour-" + round);
            await giver.locator(".story-primary").click();
            for (const p of pages)
              await expect(phase(p)).toHaveAttribute("data-phase", "judge");
            await expect(guest.locator(".tavern-instruction h2")).toContainText(
              "TA 报了 " + claim + " 格",
            );
            await expect(
              guest.locator(".tavern-instruction"),
            ).not.toContainText("实倒 " + actual + " 格");
            await expect(giver.locator(".tavern-instruction")).toContainText(
              "实倒 " + actual + " 格",
            );
            if (!pass && !observed.has(guest)) {
              await guest.locator(".tavern-clue button").click();
              observed.add(guest);
              const clue = guest.locator(".tavern-clue b");
              await expect(clue).toBeVisible();
              if (claim === 4)
                await expect(clue).toContainText("实倒 " + actual + " 格");
              const before = await clue.innerText();
              await expect(giver.locator(".tavern-clue")).toHaveCount(0);
              if (!tie && observed.size === 1) {
                await guest.reload();
                await expect(clue).toHaveText(before);
                await expect(guest.locator(".game-overlay")).toBeHidden({
                  timeout: 20000,
                });
              }
              await still(
                guest,
                "tavern-judge-" + (tie ? "b" : "a") + observed.size,
              );
            }
            await guest
              .locator(".tavern-decide button")
              .nth(challenge ? 1 : 0)
              .click();
            if (pass) continue;
            scores[winner]++;
            for (const [i, p] of pages.entries()) {
              await expect(phase(p)).toHaveAttribute("data-phase", "reveal");
              await expect(label(p)).toContainText(
                scores[i] + " 比 " + scores[1 - i],
              );
              await expect(p.locator(".tavern-instruction h2")).toHaveText(
                winner === i ? "这杯你赢了" : "这杯 TA 赢了",
              );
              await expect(p.locator(".tavern-level")).toContainText(
                level + actual + " / 8",
              );
            }
            if (round <= 2) await still(a, "tavern-reveal-" + round);
            await confirm(pages);
            break;
          }
        }
        expect(observed.size).toBe(2);
        for (const p of pages)
          await expect(p.locator(".result-page")).toHaveAttribute(
            "data-ending",
            tie ? "draw" : p === a ? "win" : "loss",
          );
      });
    },
  );
}
