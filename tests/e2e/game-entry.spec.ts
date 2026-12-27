import { expect, test, type Page, type Request } from "@playwright/test";

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const local = (p: Page) => button(p, "在这台设备上双人玩");
const tide = (p: Page) => p.getByRole("dialog", { name: "潮汐棋" });
async function create(p: Page) {
  await p.getByLabel("你的昵称").fill("云朵");
  await button(p, "创建我们的房间 ❤").click();
  await p.waitForURL(/\/r\//);
}
async function join(a: Page, b: Page) {
  await b.goto(a.url().split("#")[0]);
  await b.getByLabel("你的昵称").fill("海星");
  await button(b, "进入房间 ❤").click();
  await expect(a.locator(".couple-names")).toContainText("海星");
}
// These fixtures route individual requests. In WebKit a controlling
// notification worker can bypass the test routes even without a fetch handler.
test.use({ actionTimeout: 12000, serviceWorkers: "block" });

test("two-screen offers cannot trap a shared seat, even during device recovery", async ({
  page: a,
}) => {
  await a.goto("/#play/fate-tarot");
  await button(a, "一起玩这个 ❤").click();
  await create(a);
  await expect(a.locator(".proposal")).toContainText("命运塔罗");
  await expect(local(a)).toBeDisabled();
  await expect(a.locator(".screen-requirement")).toContainText("两台设备");
  await a.reload();
  await expect(local(a)).toBeDisabled();
  await button(a, "取消提议").click();
  await local(a).click();
  await expect(a.locator(".network-detail")).toContainText("TA 在线");
  const url = a.url();
  await a.locator(".tide-entry").click();
  await expect(tide(a)).toContainText("慢棋需要两台设备");
  await expect(button(a, "开一局慢棋")).toHaveCount(0);
  await button(a, "回到大厅").click();
  await a.locator(".isle-entry").click();
  await expect(a.locator(".isle-hint")).toContainText("对岸");
  await button(a, "码头，寄纸船").click();
  await expect(a.locator(".isle-guide")).toContainText("对岸收不到纸船");
  await expect(a.getByRole("button", { name: /放船/ })).toHaveCount(0);
  await button(a, "关闭").click();
  await button(a, "收起岛").click();
  // Ensure the seat is recovered from its cookie after the primary socket.
  await a.evaluate(() => localStorage.clear());
  await a.goto("/#play/animal-tavern");
  let delayed = false;
  await a.route("**/api/device/recover", async (r) => {
    if (r.request().postDataJSON().slot === "local") {
      delayed = true;
      await new Promise((resolve) => setTimeout(resolve, 450));
    }
    await r.continue();
  });
  await button(a, "回原房间玩").click();
  await expect(a).toHaveURL(url);
  await expect(a.getByRole("dialog", { name: "动物酒馆" })).toContainText(
    "同屏",
  );
  expect(delayed).toBe(true);
  await expect(button(a, "我准备好了")).toHaveCount(0);
  await expect(a.locator(".proposal")).toHaveCount(0);
  await button(a, "关闭").click();
  await button(a, "了解深夜聊天卡").click();
  await button(a, "一起玩这个 ❤").click();
  await button(a, "我准备好了").click();
  await expect(a.getByTestId("talk-card")).toBeEnabled();
});

test("first slow tide visit and retry show the board without taking cards on preview", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage();
  const pageErrors: string[] = [];
  a.on("pageerror", (error) => pageErrors.push(error.message));
  try {
    await a.goto("/");
    await a.locator(".feature-tide").click();
    await create(a);
    await expect(local(a)).toBeDisabled();
    await expect(a.locator(".screen-requirement")).toContainText("慢棋");
    let posts = 0;
    await a.route("**/api/rooms/*/tide", async (r) => {
      const req = r.request();
      if (req.method() === "POST" && req.postDataJSON().cmd === "new") {
        posts++;
        if (posts === 1) return r.abort();
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
      await r.continue();
    });
    await join(a, b);
    await expect(tide(a)).toContainText("开局会带上");
    await button(a, "关闭").click();
    expect(posts).toBe(0);
    await expect(b.locator(".tide-entry")).toContainText("开一局慢棋");
    await a.locator(".tide-entry").click();
    await button(a, "开一局慢棋").click();
    await expect(tide(a).getByRole("alert")).toContainText("连不上");
    await button(a, "开一局慢棋").click();
    await expect(button(a, "正在准备棋盘…")).toBeDisabled();
    await expect(a.locator(".tide-overlay")).toBeVisible();
    await expect(b.locator(".tide-entry.yours")).toContainText("1/12");
    await b.locator(".tide-entry").click();
    await expect(b.locator(".tide-overlay")).toBeVisible();
    await a.reload();
    await expect(a.locator(".tide-overlay")).toBeVisible();
    expect(posts).toBe(2);
    expect(pageErrors).toEqual([]);
  } finally {
    await b.close();
  }
});

test("a partner ending play dismisses challenge, rules and exit sheets through rematches", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage();
  try {
    await a.goto("/#play/talk-cards");
    await button(a, "一起玩这个 ❤").click();
    await create(a);
    await join(a, b);
    await button(b, "好呀").click();
    for (const name of ["查看本局挑战与奖励", "查看规则", "退出本局"]) {
      for (const p of [a, b]) await button(p, "我准备好了").click();
      await expect(a.getByTestId("talk-card")).toBeEnabled();
      await expect(a.getByRole("dialog")).toHaveCount(0);
      await button(a, name).click();
      await expect(a.getByRole("dialog")).toBeVisible();
      await button(b, "退出本局").click();
      await button(b, "结束本局").click();
      await expect(a.locator(".result-page")).toBeVisible();
      await expect(a.getByRole("dialog")).toHaveCount(0);
      for (const p of [a, b]) await button(p, "再来一局").click();
    }
  } finally {
    await b.close();
  }
});

test("the room and its invitation remain available if the primary seat recovers during the second-seat check", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage();
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  try {
    await a.goto("/");
    await a.getByRole("button", { name: /创建房间，邀请/ }).click();
    await create(a);
    await join(a, b);
    await expect(a.locator(".isle-entry")).toBeVisible();
    // Simulate a stale primary cache in this local fixture. The browser
    // still has its own valid device cookie from room creation.
    await a.evaluate(() => {
      const code = location.pathname.split("/").pop();
      localStorage.setItem("duo.token." + code, "expired-cache-entry");
    });
    await a.goto("/#play/animal-tavern");
    let checked = false;
    await a.route("**/api/device/recover", async (r) => {
      if (r.request().postDataJSON().slot === "local") {
        checked = true;
        await held;
      }
      await r.continue();
    });
    await button(a, "回原房间玩").click();
    await expect(a.locator(".couple-names")).toContainText("海星");
    await expect.poll(() => checked).toBe(true);
    release();
    await expect(b.locator(".proposal")).toContainText("动物酒馆", {
      timeout: 4500,
    });
    await button(a, "取消提议").click();
    await expect(a.locator(".isle-entry")).toBeVisible();
    await expect(a.locator(".tide-entry")).toBeVisible();
  } finally {
    release();
    await b.close();
  }
});

async function playCard(p: Page) {
  await p.locator(".tide-card").first().click();
  const send = p.locator(".tide-go");
  for (let i = 0; i < 2 && !(await send.isEnabled()); i++)
    await p.locator(".tide-cell.option").first().click();
  await send.click();
}

test("a late first player's move response cannot undo the turn already resolved on both phones", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage();
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  try {
    await a.goto("/");
    await a.getByRole("button", { name: /创建房间，邀请/ }).click();
    await create(a);
    await join(a, b);
    await expect(a.locator(".isle-entry")).toBeVisible();
    await a.locator(".tide-entry").click();
    await button(a, "开一局慢棋").click();
    await b.locator(".tide-entry.yours").click();
    await expect(b.locator(".tide-overlay")).toBeVisible();
    const isMove = (r: Request) =>
      r.method() === "POST" &&
      r.url().endsWith("/tide") &&
      r.postDataJSON().cmd === "play";
    let intercepted = false;
    await a.route("**/api/rooms/*/tide", async (r) => {
      if (!isMove(r.request())) return r.continue();
      const response = await r.fetch();
      intercepted = true;
      await held;
      await r.fulfill({ response });
    });
    const delivered = a.waitForResponse((r) => isMove(r.request()));
    await playCard(a);
    await expect(
      b.locator(".tide-scoreboard [aria-label='已出牌']"),
    ).toBeVisible();
    await expect.poll(() => intercepted).toBe(true);
    await playCard(b);
    for (const p of [a, b])
      await expect(p.locator(".tide-entry")).toContainText("2/12");
    release();
    await delivered;
    await expect(a.locator(".tide-card").first()).toBeEnabled({
      timeout: 2600,
    });
    for (const p of [a, b])
      await expect(p.locator(".tide-scoreboard")).toContainText("2 / 12");
  } finally {
    release();
    await b.close();
  }
});

test("a late leave from the previous board cannot stop the new live round", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage();
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  try {
    await a.goto("/");
    await a.getByRole("button", { name: /创建房间，邀请/ }).click();
    await create(a);
    await join(a, b);
    await a.locator(".tide-entry").click();
    await button(a, "开一局慢棋").click();
    await b.locator(".tide-entry.yours").click();
    for (const p of [a, b])
      await expect(button(p, "实时")).toBeVisible({ timeout: 4500 });
    const watching = (r: Request, on: boolean) =>
      r.method() === "POST" &&
      r.url().endsWith("/tide") &&
      r.postDataJSON().cmd === "watch" &&
      r.postDataJSON().on === on;
    let leaving = false;
    await a.route("**/api/rooms/*/tide", async (r) => {
      if (!leaving && watching(r.request(), false)) {
        leaving = true;
        await held;
      }
      await r.continue();
    });
    const oldLeave = a.waitForResponse((r) => watching(r.request(), false));
    await button(a, "收起棋盘").click();
    await expect.poll(() => leaving).toBe(true);
    const reopened = a.waitForResponse((r) => watching(r.request(), true));
    await a.locator(".tide-entry").click();
    expect((await reopened).ok()).toBe(true);
    await button(a, "实时").click();
    for (const p of [a, b])
      await expect(p.locator(".tide-clock")).toBeVisible();
    release();
    const reply = await (await oldLeave).json();
    expect(reply.match.deadline).toBeGreaterThan(0);
    for (const p of [a, b])
      await expect(p.locator(".tide-clock")).toBeVisible();
    await button(a, "收起棋盘").click();
    await expect(b.locator(".tide-clock")).toHaveCount(0);
    await expect(b.locator(".tide-scoreboard")).toContainText("慢棋");
    await expect(b.locator(".tide-live")).toHaveCount(0);
    await a.locator(".tide-entry").click();
    await expect(button(b, "实时")).toBeVisible({ timeout: 4500 });
    await button(a, "收起棋盘").click();
    await expect(b.locator(".tide-live")).toHaveCount(0, { timeout: 4500 });
  } finally {
    release();
    await b.close();
  }
});
