import { test, expect, type Page } from "@playwright/test";
async function begin(p: Page, n: number, reduced = true) {
  await p.goto("./");
  if (reduced) {
    await p.getByLabel("Settings").click();
    await p.getByText("Reduced motion").click();
    await p.getByRole("button", { name: "Done", exact: true }).click();
  }
  await p.getByText("Play", { exact: true }).click();
  await p.getByText("Skip").click();
  await p.getByText(String(n), { exact: true }).click();
  await p.getByText("Deal cards").click();
  await p.getByText("Swap").first().click();
  await p.getByText("Start the story").click();
  await expect(p.locator(".tray .painting")).toHaveCount(0);
  await expect(
    p.getByRole("button", { name: "Roll", exact: true }),
  ).toHaveCount(1);
  await expect(p.locator(".tray .roll-start")).toBeVisible();
}
async function roll(p: Page) {
  await p.getByText("Roll", { exact: true }).click();
  await expect(p.getByText("Rolling…")).toHaveCount(0, { timeout: 9000 });
  await p
    .locator(".tray[data-hold]")
    .waitFor({ state: "detached", timeout: 4000 });
}
test("3D roll, undo, resume", async ({ page: p }) => {
  await begin(p, 3, false);
  await p.keyboard.press("Space");
  await expect(p.locator("canvas")).toBeVisible();
  await expect(p.locator(".label")).toHaveCount(5, { timeout: 8500 });
  const faces = await p.locator(".label").allTextContents();
  await p.locator(".die").first().click();
  await p.getByLabel("Undo").click();
  expect(await p.locator(".label").allTextContents()).toEqual(faces);
  await p.reload();
  await p.getByText("Keep going").click();
  expect(await p.locator(".label").allTextContents()).toEqual(faces);
});
for (const n of [2, 6])
  test(n + " players at seven sizes", async ({ page: p }, info) => {
    await begin(p, n);
    await roll(p);
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [820, 1180],
      [1280, 720],
      [1920, 1080],
      [3840, 2160],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(340);
      await expect(p.locator(".die")).toHaveCount(n + 2);
      await expect(p.locator(".card")).toHaveCount(3);
      const boxes = await p
        .locator(".die,.card,.action")
        .evaluateAll((list) =>
          list.map((el) => el.getBoundingClientRect().toJSON()),
        );
      for (const [i, b] of boxes.entries()) {
        expect(
          b.left >= 0 && b.top >= 0 && b.right <= width && b.bottom <= height,
        ).toBeTruthy();
        for (const c of boxes.slice(i + 1))
          expect(
            b.left >= c.right ||
              b.right <= c.left ||
              b.top >= c.bottom ||
              b.bottom <= c.top,
          ).toBeTruthy();
      }
      expect(
        await p.evaluate(() => document.documentElement.scrollHeight),
      ).toBe(height);
      await p.screenshot({ path: info.outputPath(width + ".jpg") });
    }
  });
test("offline story, locked Ending, retell and shelf", async ({
  page: p,
  context,
}) => {
  await begin(p, 2);
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.reload();
  await context.setOffline(true);
  await p.reload();
  await p.getByText("Keep going").click();
  for (let i = 0; i < 5; i++) {
    if (i % 2 === 0) await roll(p);
    if (i) await roll(p);
    await p.locator(".die").first().click();
    if (!i) {
      await p.locator(".ending").click();
      await expect(p.getByText("Clear both Moments first.")).toBeVisible();
      await p.getByLabel("Close").click();
    }
    if (i % 2 === 0) {
      await p
        .locator("aside button")
        .nth(i / 2)
        .click();
      await p.getByRole("button", { name: "Yes", exact: true }).click();
    }
    if (i < 4)
      await p.getByRole("button", { name: "Done", exact: true }).click();
  }
  await p.keyboard.press("ArrowRight");
  await p.getByText("Finish retelling").click();
  await p.getByLabel("Story title").fill("Night train");
  await p.getByText("Save", { exact: true }).click();
  await p.getByText("Home", { exact: true }).click();
  await p.getByText("Our stories").click();
  await p.getByText("Night train").click();
  await expect(p.getByText(/Night train · 1/)).toBeVisible();
});

test("Butso travels from the reveal to the prompt and stays with the turn", async ({
  page: p,
}) => {
  await begin(p, 6, false);
  await roll(p);
  await p.locator(".die").first().click();
  await p.getByRole("button", { name: "Done", exact: true }).click();
  await roll(p);
  const anchor = p.locator(".docked");
  await expect(anchor).toBeVisible();
  const word = await anchor.innerText();
  expect(["SO", "BUT"]).toContain(word);
  await expect(p.locator("h2")).toContainText("Sky’s turn");
  await expect(p.locator("h2")).not.toContainText("Pick a die");
  await expect
    .poll(() => anchor.evaluate((el) => el.getAnimations().length))
    .toBe(0);
  await expect(p.locator(".action .docked")).toBeVisible();
  await expect(p.locator(".action svg")).toHaveCount(0);
  await p.locator(".die").first().click();
  await expect(anchor).toHaveText(word);
  await p.reload();
  await p.getByText("Keep going").click();
  await expect(anchor).toHaveText(word);
  await p.getByRole("button", { name: "Done", exact: true }).click();
  await expect(anchor).toHaveCount(0);
});

test("Butso shares the tray with eight illustrated dice", async ({
  page: p,
}, info) => {
  await begin(p, 6);
  await roll(p);
  for (let i = 0; i < 6; i++) {
    if (i) await roll(p);
    await p.locator(".die").first().click();
    await p.getByRole("button", { name: "Done", exact: true }).click();
  }
  await expect(p.locator(".tray .painting")).toHaveCount(0);
  await expect(p.locator(".tray .roll-start")).toBeVisible();
  await roll(p);
  await roll(p);
  await expect(p.locator(".die .painting")).toHaveCount(8);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [820, 1180],
    [1280, 720],
    [1920, 1080],
    [3840, 2160],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(150);
    const anchor = p.locator(".docked");
    const b = (await anchor.boundingBox())!;
    const tray = (await p.locator(".tray").boundingBox())!;
    const action = (await p.locator(".action").boundingBox())!;
    expect(b.x >= action.x - 3 && b.y >= action.y - 3).toBeTruthy();
    expect(
      b.y >= tray.y + tray.height || b.x >= tray.x + tray.width,
    ).toBeTruthy();
    const boxes = await p
      .locator(".die,.label")
      .evaluateAll((list) =>
        list.map((el) => el.getBoundingClientRect().toJSON()),
      );
    for (const r of boxes) {
      expect(r.right <= b.x || r.bottom <= b.y).toBeTruthy();
      expect(r.bottom).toBeLessThanOrEqual(tray.y + tray.height + 1);
    }
    await p.screenshot({ path: info.outputPath("dock" + width + ".jpg") });
  }
});

test("a used die travels to its story position while the others move into reserve and spread back out", async ({
  page: p,
}) => {
  await begin(p, 4, false);
  await roll(p);
  const pick = p.locator(".die").nth(2);
  const id = await pick.locator(".tile").getAttribute("data-piece");
  await pick.click();
  await p.waitForTimeout(400);
  await p.getByRole("button", { name: "Done", exact: true }).click();
  await expect(p.locator('.in-flight[data-piece="' + id + '"]')).toHaveCount(
    1,
    { timeout: 500 },
  );
  const motion = await p.evaluate(() =>
    [...document.querySelectorAll(".reserve .tile,.arriving")].map(
      (el) => el.getAnimations().length,
    ),
  );
  expect(motion).toEqual([1, 1, 1, 1, 1, 1]);
  await expect(p.locator(".in-flight")).toHaveCount(0);
  await expect(p.locator("footer .tile")).toHaveAttribute("data-piece", id!);
  await roll(p);
  const spreading = await p
    .locator(".die .tile")
    .evaluateAll((list) => list.every((el) => el.getAnimations().length > 0));
  expect(spreading).toBeTruthy();
  await p.waitForTimeout(720);
  const tiles = await p
    .locator(".die .tile")
    .evaluateAll((list) =>
      list.map((el) => el.getBoundingClientRect().toJSON()),
    );
  expect(tiles[0].y).toEqual(tiles[2].y);
  expect(tiles[3].y).toBeGreaterThan(tiles[2].bottom);
  expect(tiles[3].y).toEqual(tiles[4].y);
  expect(
    Math.abs(tiles[3].x + tiles[4].x - tiles[0].x - tiles[2].x),
  ).toBeLessThan(1);
});

test("pictures and Butso stay readable before the next action", async ({
  page: p,
}) => {
  await begin(p, 2);
  await roll(p);
  for (let turn = 0; turn < 2; turn++) {
    if (turn) await roll(p);
    await p.locator(".die").first().click();
    await p.getByRole("button", { name: "Done", exact: true }).click();
  }
  const tray = p.locator(".tray");
  for (const [kind, ms] of [
    ["pictures", 2000],
    ["word", 1000],
  ] as const) {
    await p.getByRole("button", { name: "Roll", exact: true }).click();
    await expect(tray).toHaveAttribute("data-hold", kind);
    const start = Date.now();
    await p.keyboard.press("Space");
    await tray.click({ position: { x: 16, y: 16 } });
    await p.waitForTimeout(ms - 300);
    await expect(tray).toHaveAttribute("data-hold", kind, { timeout: 100 });
    await expect(p.locator(".docked,.arriving")).toHaveCount(0);
    if (kind === "pictures")
      await expect(tray.locator(".label")).toHaveCount(4);
    else await expect(tray.locator(".revealed")).toHaveText(/SO|BUT/);
    await expect(tray).not.toHaveAttribute("data-hold", kind);
    expect(Date.now() - start).toBeGreaterThan(ms - 200);
  }
  await expect(p.locator(".action .docked")).toBeVisible();
});
