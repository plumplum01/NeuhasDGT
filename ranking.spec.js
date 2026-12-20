import { test, expect } from "@playwright/test";
import { dailyRanking, signs } from "./character/fortune.js";

const grid = ".ranking-grid";
const current = ".edition:last-child";
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-02T01:00Z"));
  await page.goto("/");
  await expect(page.locator(current + " button")).toHaveCount(12);
});
test("12 unique zodiac cards, edition archive, rank axis and detail", async ({
  page: p,
}) => {
  const rows = dailyRanking("2026-12-02");
  await expect(p.locator(".position")).toHaveText(
    rows.map((r) => r.rank + "위"),
  );
  const cards = p.locator(current + " .fortune");
  await expect(
    cards.locator("span:first-child").filter({ hasText: /자리/ }),
  ).toHaveText(rows.map((r) => signs[r.sign][0]));
  await expect(p.locator(".edition").last().locator("time")).toHaveAttribute(
    "datetime",
    "2026-12-02",
  );
  await expect(p.locator(".edition").nth(-3).locator("time")).toHaveText(
    "11/30",
  );
  await cards.last().click();
  await expect(p.locator("dialog")).toContainText("12위");
  await expect(p.locator("dialog")).toContainText(
    await cards.last().locator("span").last().textContent(),
  );
  await p.keyboard.press("Escape");
  await expect(cards.last()).toBeFocused();
  await expect(p.locator(".rank-axis .date-head")).toBeInViewport();
  await p.getByText("순위만 보기").click();
  await expect(cards.first()).toBeInViewport();
  await expect(cards.last()).toBeInViewport();
  await expect(cards.first().locator("span").last()).toBeHidden();
  await p.getByText("운세 요약 보기").click();
  await expect(cards.first().locator("span").last()).toBeVisible();
});
test("date navigation, choice, drag and return to today", async ({
  page: p,
}) => {
  const g = p.locator(grid);
  const offset = () => g.evaluate((el) => el.scrollLeft);
  const start = await offset();
  await p.getByLabel("이전 날짜").click();
  await expect.poll(offset).toBeLessThan(start - 700);
  await p.getByLabel("날짜 선택").click();
  await p.getByLabel("2026년 11월 11일 수요일").click();
  await expect(p.locator('time[datetime="2026-11-11"]')).toBeInViewport();
  await p.getByRole("button", { name: "오늘", exact: true }).click();
  await expect.poll(offset).toBe(start);
  await g.hover();
  await p.mouse.wheel(-500, 0);
  await expect.poll(offset).toBeLessThan(start - 300);
  await p.waitForTimeout(500);
  const left = await offset();
  await p.mouse.move(410, 340);
  await p.mouse.down();
  await p.mouse.move(670, 340, { steps: 8 });
  await p.mouse.up();
  await expect.poll(offset).toBeLessThan(left - 150);
  await expect(p.locator("dialog")).toHaveCount(0);
});
test("highlight setting, keyboard and untouched records", async ({
  page: p,
}) => {
  const stored = await p.evaluate(() => {
    const data = { signs: [4, 0, 2], me: 0, issues: {} };
    localStorage.setItem("neuhas.times.demo.v1", JSON.stringify(data));
    localStorage.setItem("orbit.local.events.v1", "[]");
    return JSON.stringify(data);
  });
  await p.reload();
  await expect(p.locator(".sign-picker>button")).toHaveText("사자자리");
  await p.locator(".sign-picker>button").click();
  await p.locator(".signs button").first().click();
  await p.reload();
  await expect(p.locator(".sign-picker>button")).toHaveText("양자리");
  await expect(p.locator(current + " [data-highlight]")).toContainText(
    "양자리",
  );
  await p.locator(".fortune[tabindex='0']").focus();
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Enter");
  await expect(p.locator("dialog")).toContainText("12월 1일");
  await expect(p.locator("dialog .poster-rank")).toHaveText("2위");
  await p.keyboard.press("Escape");
  expect(
    await p.evaluate(() => localStorage.getItem("neuhas.times.demo.v1")),
  ).toBe(stored);
  expect(
    await p.evaluate(() => localStorage.getItem("orbit.local.events.v1")),
  ).toBe("[]");
});
test("small screen and resizing preserve the selected day", async ({
  page: p,
}) => {
  await p.goto("/?times=2026-11-05");
  for (const width of [1440, 390, 320, 1280, 1920]) {
    await p.setViewportSize({ width, height: 800 });
    await expect(p.locator('time[datetime="2026-11-05"]')).toBeInViewport();
    expect(await p.evaluate(() => document.body.scrollWidth)).toBe(width);
  }
});

test("saved edition overrides the demo without changing its stored content", async ({
  page: p,
}) => {
  const rows = dailyRanking("2026-12-02");
  rows[0].forecast = "저장해 둔 오늘의 운세";
  rows[0].advice = "오늘의 조언 원문";
  const record = JSON.stringify({
    me: 0,
    signs: [10, 4, 2],
    issues: { "2026-12-02": { rows, articles: [], alerts: [] } },
  });
  await p.evaluate(
    (value) => localStorage.setItem("neuhas.times.demo.v1", value),
    record,
  );
  await p.reload();
  await p.getByText(rows[0].forecast, { exact: true }).click();
  await expect(p.locator("dialog")).toContainText(rows[0].advice);
  expect(
    await p.evaluate(() => localStorage.getItem("neuhas.times.demo.v1")),
  ).toBe(record);
});
