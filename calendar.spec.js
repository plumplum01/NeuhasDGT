import { test, expect } from "@playwright/test";
const storageKey = "orbit.local.events.v1";
const read = (page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)), storageKey);
for (const [width, height] of [
  [1280, 800],
  [1440, 940],
  [1920, 1080],
]) {
  test("CRUD, undo, navigation " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height });
    await p.goto("/");
    const title = p.locator("[name=title]");
    const card = (t) => p.locator(".card").filter({ hasText: t });
    const key = (k) => p.keyboard.press(k);
    await p.locator(".chosen .slots").click({ position: { x: 30, y: 460 } });
    await expect(title).toBeFocused();
    await title.fill("기록 테스트");
    await key("Enter");
    await expect(card("기록 테스트")).toHaveCount(1);
    await p.reload();
    await card("기록 테스트").click();
    await title.fill("수정한 일정");
    await key("Enter");
    await card("수정한 일정").click();
    await p.click("#remove");
    await expect(card("수정한 일정")).toHaveCount(0);
    await p.click("#undo");
    await card("수정한 일정").click();
    await p.click("#remove");
    await p.reload();
    await expect(p.locator(".card")).toHaveCount(17);
    await key("n");
    await expect(title).toBeFocused();
    await key("Escape");
    await expect(p.locator("#editor")).toBeHidden();
    const start = await p.locator("#grid").evaluate((g) => g.scrollLeft);
    await p.locator("#grid").hover();
    await p.mouse.wheel(480, 0);
    await expect
      .poll(() => p.locator("#grid").evaluate((g) => g.scrollLeft))
      .toBeGreaterThan(start + 100);
    await p.click("#today");
    await expect
      .poll(() =>
        p
          .locator("#grid")
          .evaluate((g, origin) => Math.abs(g.scrollLeft - origin), start),
      )
      .toBeLessThan(2);
    await key("3");
    await expect(p.locator("#view [aria-pressed=true]")).toHaveText("3일");
    await key("ArrowDown");
    await key("Enter");
    await expect(title).toBeFocused();
  });
}
test("drag keeps duration and click context", async ({ page: p }) => {
  await p.goto("/");
  const card = p.locator(".card").filter({ hasText: "주간 팀 미팅" });
  const pos = await card.boundingBox();
  await p.mouse.move(pos.x + 20, pos.y + 20);
  await p.mouse.down();
  await p.mouse.move(pos.x + pos.width + 26, pos.y + 84, { steps: 8 });
  await expect(p.locator(".ghost")).toBeVisible();
  await p.mouse.up();
  await expect(p.locator("#editor")).toBeHidden();
  await expect
    .poll(
      async () => (await read(p)).find((e) => e.title === "주간 팀 미팅").start,
    )
    .toBe("10:00");
  expect((await read(p)).find((e) => e.title === "주간 팀 미팅").end).toBe(
    "11:00",
  );
  const old = await p.locator("#grid").evaluate((g) => g.scrollLeft);
  await p.mouse.move(420, 185);
  await p.mouse.down();
  await p.mouse.move(840, 185, { steps: 10 });
  await p.mouse.up();
  await expect(p.locator("#editor")).toBeHidden();
  await expect
    .poll(() => p.locator("#grid").evaluate((g) => g.scrollLeft))
    .toBeLessThan(old - 250);
});
test("v1 persistence, dense days, search, filters and private fields", async ({
  page: p,
}) => {
  await p.goto("/");
  const saved = (await read(p))[0];
  const data = Array.from({ length: 12 }, (_, i) => ({
    ...saved,
    title: "긴 제목".repeat(12) + "번호 " + i,
    id: "old" + i,
    extra: 123,
  }));
  await p.evaluate(
    ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
    [storageKey, data],
  );
  await p.reload();
  await p.click(".bundle");
  await expect(p.locator("#results button")).toHaveCount(12);
  await p.locator("#results button").first().click();
  await p.fill("[name=title]", "수정");
  await p.click("#save");
  expect((await read(p))[0]).toEqual({ ...data[0], title: "수정" });
  await p.keyboard.press("/");
  await p.fill("#query", "수정");
  await expect(p.locator("#results button")).toHaveCount(1);
  await p.keyboard.press("Escape");
  await p.locator("#filters label.social").click();
  await expect(p.locator("#empty")).toBeVisible();
});
test("failed save keeps draft and storage", async ({ page: p }) => {
  await p.goto("/");
  const initial = await read(p);
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("full");
    };
  });
  await p.click("#add");
  await p.fill("[name=title]", "임시");
  await p.click("#save");
  await expect(p.locator("output")).toContainText("저장 실패");
  await expect(p.locator("[name=title]")).toHaveValue("임시");
  expect(await read(p)).toEqual(initial);
});
test("keyboard, short overlap, reduced motion, invalid time and resize", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("/");
  await p.keyboard.press("n");
  await p.fill("[name=title]", "마감");
  await p.fill("[name=end]", "08:00");
  await p.click("#save");
  await expect(p.locator("output")).toContainText("종료 시간");
  await p.fill("[name=end]", "09:20");
  await p.keyboard.press("Enter");
  await expect.poll(async () => (await read(p)).length).toBe(18);
  await p.keyboard.press("/");
  await p.fill("#query", "마감");
  await p.keyboard.press("Escape");
  await expect(p.locator("#panel")).toBeHidden();
  await p.setViewportSize({ width: 390, height: 824 });
  await expect(p.locator("#view [aria-pressed=true]")).toHaveText("3일");
  await p.click("#today");
  await p.setViewportSize({ width: 1440, height: 900 });
  await expect(p.locator("#view [aria-pressed=true]")).toHaveText("주");
  await p.click("#next");
  await expect(p.locator("#empty")).toBeVisible();
  await p.click("#empty");
  await expect(p.locator("[name=title]")).toBeFocused();
});
test("other tab changes do not overwrite a draft", async ({
  page: p,
  context,
}) => {
  await p.goto("/");
  const second = await context.newPage();
  await second.goto("/");
  await p.click("#add");
  await p.fill("[name=title]", "초안");
  await second.click("#add");
  await second.fill("[name=title]", "다른 탭");
  await second.click("#save");
  await p.click("#save");
  await expect(p.locator("output")).toContainText("다른 탭");
  expect((await read(p)).at(-1).title).toBe("다른 탭");
});
test("empty local calendar, keyboard-only creation and undo", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.evaluate((k) => localStorage.setItem(k, "[]"), storageKey);
  await p.reload();
  await expect(p.locator("#empty")).toBeVisible();
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Enter");
  await p.keyboard.insertText("키보드 일정");
  await p.keyboard.press("Enter");
  await expect(p.locator(".card")).toHaveCount(1);
  await p.keyboard.press("/");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await expect(p.locator("#editor")).toBeVisible();
  await p.click("#remove");
  await p.keyboard.press("Control+z");
  await expect(p.locator(".card")).toHaveCount(1);
});
