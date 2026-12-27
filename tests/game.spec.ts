import { test, expect, type Page } from "@playwright/test";
const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function launch(p: Page, seconds = 30, reduce = true, dot = false) {
  await p.emulateMedia({ reducedMotion: reduce ? "reduce" : "no-preference" });
  await p.goto("./");
  await expect(p).toHaveTitle("Story Dice");
  await btn(p, "Play").click();
  if (dot) {
    await btn(p, "2").click();
    await p.getByLabel("Include Dot as the last player").check();
  }
  await p.getByLabel("Turn timer").selectOption(String(seconds));
  await btn(p, "Start the story").click();
  await expect(p.locator(".die")).toHaveCount(0);
}
async function roll(p: Page) {
  await btn(p, "Roll").click();
  await expect(p.locator(".die")).toHaveCount(5, { timeout: 8500 });
  await expect(btn(p, "Ideas")).toBeEnabled();
}
test("physics, pause, word flight and multi-die storyline", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await launch(p, 30, false, true);
  await btn(p, "Roll").click();
  await expect(p.locator("canvas")).toBeAttached();
  await expect(p.locator(".die")).toHaveCount(5, { timeout: 8000 });
  await expect(p.getByText("Once there was…")).toBeVisible();
  await expect(btn(p, "Done")).toBeDisabled();
  const choices = p.locator(".die");
  await choices.nth(3).click();
  await choices.nth(2).click();
  await btn(p, "Done").click();
  await expect(p.locator("footer .tile")).toHaveCount(2);
  await btn(p, "Roll").click();
  await expect(p.locator(".revealed")).toBeVisible({ timeout: 8000 });
  await expect(p.locator(".dot-cue")).toHaveCount(0);
  const result = await p.locator(".revealed").innerText();
  expect(["AND", "BUT"]).toContain(result);
  await expect(p.locator(".docked")).toHaveText(result);
  await expect(btn(p, "Ideas")).toBeEnabled();
  await expect(p.locator(".dot-cue")).toHaveText("DOT SPEAK #1");
  await expect(p.getByRole("timer")).toHaveText("0:30");
  expect(errors).toEqual([]);
});
test("timer pauses for Ideas, honors zero, and allows a late finish", async ({
  page: p,
}) => {
  await launch(p, 15);
  await p.clock.install();
  await roll(p);
  await p.locator(".die").first().click();
  await btn(p, "Ideas").click();
  const time = p.getByRole("timer"),
    hint = p.getByRole("status");
  const before = await time.innerText(),
    idea = await hint.innerText();
  await btn(p, "Another").click();
  expect(await hint.innerText()).not.toBe(idea);
  await p.clock.fastForward(18000);
  expect(await time.innerText()).toBe(before);
  await btn(p, "Close ideas").click();
  await p.clock.fastForward(7000);
  await expect(time).toHaveClass(/warm/);
  await p.clock.fastForward(11000);
  await expect(time).toHaveText("0:00");
  await btn(p, "Done").click();
  await expect(time).toHaveText("0:15");
});
test("multiple laps, undo, retell and no saved story", async ({ page: p }) => {
  await launch(p, 0);
  await expect(p.getByRole("timer")).toHaveAccessibleName("Untimed");
  for (let i = 0; i < 7; i++) {
    await roll(p);
    for (const die of await p.locator(".die").all()) await die.click();
    await p.locator(".die").first().click();
    await btn(p, "Done").click();
    await expect(p.locator("footer .tile")).toHaveCount(4 * (i + 1));
  }
  await btn(p, "Menu").click();
  await btn(p, "Undo last turn").click();
  await expect(p.locator(".die[aria-pressed=true]")).toHaveCount(4);
  await btn(p, "Menu").click();
  await btn(p, "End story").click();
  await btn(p, "End story").click();
  await btn(p, "Retell the story").click();
  await expect(p.locator(".reader .tile")).toHaveCount(4);
  await btn(p, "Next").click();
  await expect(p.locator(".reader h2")).toHaveText(/AND|BUT/);
  await p.reload();
  await expect(btn(p, "Play")).toBeVisible();
  expect(
    await p.evaluate(() => localStorage.getItem("pendingGame")),
  ).toBeNull();
});
test("offline after install", async ({ page: p, context }) => {
  await launch(p);
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await p.reload();
  await btn(p, "Play").click();
  await btn(p, "Start the story").click();
  await roll(p);
  await btn(p, "Ideas").click();
  await expect(p.getByRole("status")).toBeVisible();
});
for (const [width, height] of [
  [320, 568],
  [390, 844],
  [568, 320],
  [667, 375],
  [812, 375],
  [768, 1024],
  [1366, 768],
]) {
  test("fits " + width + "x" + height, async ({ page: p }) => {
    await p.setViewportSize({ width, height });
    await launch(p);
    await roll(p);
    await p.locator(".die").first().click();
    await btn(p, "Done").click();
    await roll(p);
    await p.locator(".die").nth(1).click();
    await p.locator(".die").nth(4).click();
    await btn(p, "Ideas").click();
    await expect(p.getByRole("status")).toContainText(" + ");
    for (const el of await p
      .locator(".die,.label,.prompt button,.hint,.docked,header")
      .all()) {
      await expect(el).toBeInViewport({ ratio: 0.98 });
    }
  });
}
test("share Dot rules and give Dot the last seat", async ({ page: p }) => {
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "share", {
      value: async ({ text }: { text: string }) => {
        document.body.dataset.shared = text;
      },
    }),
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  await btn(p, "Play").click();
  await btn(p, "2").click();
  await p.getByLabel("Turn timer").selectOption("45");
  await p.getByLabel("Include Dot as the last player").check();
  await btn(p, "Invite Dot").click();
  await btn(p, "Share invitation").click();
  const shared = await p.locator("body").getAttribute("data-shared");
  expect(shared).toContain("player 2 of 2");
  expect(shared).toContain("45 seconds");
  expect(shared).toContain("DOT SPEAK");
  expect(shared).toContain("Stay completely silent");
  expect(shared).toContain("share our screen");
  expect(shared).toContain("five big pictures in the tray");
  await btn(p, "Back to setup").click();
  await btn(p, "Start the story").click();
  await roll(p);
  await p.locator(".die").first().click();
  await btn(p, "Done").click();
  await expect(p.locator(".player")).toHaveText("Dot’s turn");
  await roll(p);
  const cue = p.locator(".dot-cue");
  await expect(cue).toHaveText("DOT SPEAK #1");
  await btn(p, "Menu").click();
  await expect(cue).toHaveCount(0);
  await btn(p, "Resume").click();
  await expect(cue).toHaveText("DOT SPEAK #1");
  await p.locator(".die").first().click();
  await expect(cue).toHaveCount(0);
  await btn(p, "Done").click();
  await roll(p);
  await expect(cue).toHaveCount(0);
  await p.locator(".die").first().click();
  await btn(p, "Done").click();
  await roll(p);
  await expect(cue).toHaveText("DOT SPEAK #2");
});
