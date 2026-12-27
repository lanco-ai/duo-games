import { expect, type Page, type BrowserContext } from "@playwright/test";

export async function observe(context: BrowserContext) {
  await context.addInitScript(() => {
    const w = window as any,
      Original = WebSocket,
      parts = new Map();
    w.duoTest = { room: null, game: null, events: [] };
    w.WebSocket = class extends Original {
      constructor(...args: any[]) {
        super(args[0], args[1]);
        this.addEventListener("message", (e) => {
          let m = JSON.parse(String(e.data));
          if (m.t === "part") {
            const p = parts.get(m.id) || [];
            parts.set(m.id, p);
            p[m.index] = m.text;
            if (p.filter(Boolean).length !== m.total) return;
            m = JSON.parse(p.join(""));
          }
          if (m.t === "welcome") {
            w.duoTest.room = m.room;
            w.duoTest.game = m.game;
          }
          if (m.t === "room") w.duoTest.room = m.room;
          if (m.t === "game") w.duoTest.game = m.view;
          if (m.t === "extra") w.duoTest.events.push(m.event);
        });
      }
    };
  });
}
export const gameData = (page: Page) =>
  page.evaluate(() => (window as any).duoTest.game?.data);

// Read just the two pictures a player can compare. Neither server state nor
// the random seed is needed to distinguish the six visible changes.
async function tutorialDifferences(page: Page) {
  const pictures = page.locator(".spot-panel > svg");
  await expect(pictures).toHaveCount(2);
  const [original, modified] = await pictures.evaluateAll((images) =>
    images.map((image) =>
      Array.from(image.querySelectorAll("g[data-id]"), (node) => {
        const props = node.querySelectorAll<SVGGElement>(
          ":scope > g[transform]",
        );
        const scale = Array.from(props[0].transform.baseVal).find(
          (t) => t.type === SVGTransform.SVG_TRANSFORM_SCALE,
        )!.matrix.a;
        return {
          id: node.getAttribute("data-id")!,
          count: props.length,
          scale,
          color: props[0].querySelector("path")!.getAttribute("fill"),
          striped: !!node.querySelector(":scope > g:not([transform])"),
        };
      }),
    ),
  );
  const changes = original.flatMap((before) => {
    const after = modified.find((entry) => entry.id === before.id);
    const kind = !after
      ? "消失"
      : after.count > before.count
        ? "增多"
        : after.scale * before.scale < 0
          ? "反向"
          : after.scale > before.scale
            ? "放大"
            : after.striped !== before.striped
              ? "条纹"
              : after.color !== before.color
                ? "变色"
                : null;
    return kind ? [{ id: before.id, kind }] : [];
  });
  expect(changes).toHaveLength(5);
  return changes;
}

export async function solveDifferences(one: Page, two: Page, limit = 5) {
  const changes = await tutorialDifferences(one);
  for (const [i, { id, kind }] of changes.slice(0, limit).entries()) {
    const [finder, judge] = i % 2 ? [two, one] : [one, two];
    const pair = finder.locator(".spot-pair");
    // The slider clips one image. Click the visible layer at the object's
    // centre, including the case where the altered object has disappeared.
    const position = await pair
      .locator(`.spot-panel:first-child g[data-id="${id}"] > rect`)
      .evaluate((hit) => {
        const r = hit.getBoundingClientRect();
        const zone = hit.closest(".spot-pair")!.getBoundingClientRect();
        return {
          x: r.left + r.width / 2 - zone.left,
          y: r.top + r.height / 2 - zone.top,
        };
      });
    await pair.click({ position });
    await expect(finder.locator(".case-kinds button:enabled")).toHaveCount(0);
    await expect(judge.locator(".case-kinds button:enabled")).toHaveCount(6);
    await expect(judge.getByTestId("spot-stage")).toContainText(
      `找到 ${i} / 5`,
    );
    await judge.getByRole("button", { name: kind, exact: true }).click();
    if (i + 1 < changes.length) {
      for (const page of [one, two]) {
        await expect(page.getByTestId("spot-stage")).toContainText(
          `找到 ${i + 1} / 5`,
        );
        await expect(page.locator(".case-kinds button:enabled")).toHaveCount(0);
      }
    }
  }
}

export async function firstDifference(one: Page, two: Page) {
  await solveDifferences(one, two, 1);
}

// Follow clear aisles through the real continuous keyboard controls.
export async function kitchenWalk(
  page: Page,
  seat: number,
  x: number,
  y: number,
) {
  const chef = page.locator(".chef.player-" + seat);
  for (const [axis, target] of [
    ["x", x],
    ["y", y],
  ] as const) {
    const before = Number(await chef.getAttribute("data-" + axis)),
      delta = target - before;
    if (Math.abs(delta) < 0.15) continue;
    const key = axis === "x" ? (delta > 0 ? "d" : "a") : delta > 0 ? "s" : "w";
    // Arm the stop before CDP keyDown: transport latency must not add extra
    // walking time. This only releases the real key; it never changes position.
    await page.evaluate(
      ({ seat, axis, target, key, positive }) => {
        const w = window as any;
        w.kitchenWalkDone = new Promise<void>((resolve, reject) => {
          const deadline = performance.now() + 8000;
          const start = (e: KeyboardEvent) => {
            if (e.key !== key) return;
            window.removeEventListener("keydown", start);
            const check = () => {
              const chef = document.querySelector(".chef.player-" + seat)!;
              const value = Number(chef.getAttribute("data-" + axis));
              if (
                (positive
                  ? value >= target - 0.035
                  : value <= target + 0.035) ||
                performance.now() > deadline
              ) {
                window.dispatchEvent(
                  new KeyboardEvent("keyup", { key, bubbles: true }),
                );
                if (Math.abs(value - target) > 0.25)
                  reject(
                    new Error(
                      `Kitchen walk blocked: ${axis}=${value}, target=${target}`,
                    ),
                  );
                else resolve();
              } else requestAnimationFrame(check);
            };
            requestAnimationFrame(check);
          };
          window.addEventListener("keydown", start);
        });
      },
      { seat, axis, target, key, positive: delta > 0 },
    );
    await page.keyboard.down(key);
    try {
      await page.evaluate(() => (window as any).kitchenWalkDone);
    } finally {
      await page.keyboard.up(key);
    }
  }
  await page.waitForTimeout(150);
}

export async function jump(page: Page, heldMs?: number) {
  const button = page.getByRole("button", {
    name: "按住蓄力 · 松开起跳",
    exact: true,
  });
  await expect(button).toBeEnabled();
  const distance = Number(
    await page.getByTestId("jump-platform-0").getAttribute("data-distance"),
  );
  await button.scrollIntoViewIfNeeded();
  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(heldMs ?? distance * 4);
  await page.mouse.up();
}
