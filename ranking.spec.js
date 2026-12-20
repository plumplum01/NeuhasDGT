import { test, expect } from "@playwright/test";
import { dailyRanking, signs } from "./character/fortune.js";

const current = ".edition:not([inert])";
const date = (p) => p.locator(current);
const notes = (p) => date(p).locator(".member");
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-02T01:00Z"));
  await page.goto("/");
  await expect(notes(page)).toHaveCount(12);
});
test("twelve independent paper readings, inline advice, keyboard and detail", async ({
  page: p,
}) => {
  const rows = dailyRanking("2026-12-02");
  const cards = notes(p);
  await expect(cards.locator(".rank")).toHaveText(
    rows.map((r) => r.rank + "위"),
  );
  await expect(cards.locator(".meta b")).toHaveText(
    rows.map((r) => signs[r.sign][0]),
  );
  await cards.first().click();
  await cards.nth(1).press("Enter");
  const opened = date(p).locator(".advice:visible");
  await expect(opened).toHaveCount(2);
  await opened.first().getByText("크게 보기").click();
  await expect(p.locator("dialog")).toContainText("1위");
  await expect(p.locator("dialog")).toContainText(
    await cards.first().locator(".forecast").textContent(),
  );
  await p.keyboard.press("Escape");
  await expect(opened.first().getByText("크게 보기")).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(cards.first()).toBeFocused();
  await cards.nth(1).press("Space");
  await expect(opened).toHaveCount(0);
  await p.getByText("순위만 보기").click();
  await expect(cards.first()).toBeInViewport();
  await expect(cards.last()).toBeInViewport();
  await expect(cards.first().locator(".forecast")).toBeHidden();
  await p.getByText("운세 요약 보기").click();
  await expect(cards.first().locator(".forecast")).toBeVisible();
});
test("date navigation, picker, horizontal wheel, mouse drag and today", async ({
  page: p,
}) => {
  const check = async (label) =>
    expect(date(p)).toHaveAttribute("aria-label", label);
  await p.getByLabel("이전 날짜").click();
  await check("2026년 12월 1일 화요일");
  await p.getByLabel("날짜 선택").click();
  await p.getByLabel("이전 달").click();
  await p.getByLabel("2026년 11월 11일 수요일").click();
  await check("2026년 11월 11일 수요일");
  await p.getByRole("button", { name: "오늘", exact: true }).click();
  await check("2026년 12월 2일 수요일");
  await p.mouse.move(480, 340);
  await p.mouse.wheel(-620, 0);
  await check("2026년 12월 1일 화요일");
  await p.mouse.move(410, 340);
  await p.mouse.down();
  await p.mouse.move(670, 340, { steps: 8 });
  await p.mouse.up();
  await check("2026년 11월 30일 월요일");
  await expect(date(p).locator(".advice:visible")).toHaveCount(0);
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.getByLabel("다음 날짜").click();
  await check("2026년 12월 1일 화요일");
  await expect(p.locator(".day-pages")).toBeInViewport();
});
test("Hatto responds to tapping and petting, and sound is optional", async ({
  page: p,
}) => {
  await p.getByLabel("하또와 대화하기").click();
  await expect(p.locator("#speech")).toContainText("물병자리");
  const pos = await p.locator("#editor").boundingBox();
  await p.mouse.move(pos.x + 30, pos.y + 40);
  await p.mouse.down();
  await p.mouse.move(pos.x + 78, pos.y + 40, { steps: 6 });
  await p.mouse.up();
  await expect(p.locator("#editor")).toHaveAttribute("data-mood", "love");
  await expect(p.locator("#speech")).toContainText("잠깐 쉬었다 갈까?");
  const sound = p.getByLabel("효과음");
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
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
  await p.getByLabel("이전 날짜").click();
  await notes(p).first().focus();
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("Enter");
  await expect(notes(p).nth(1)).toHaveAttribute("aria-expanded", "true");
  await date(p).getByRole("button", { name: "크게 보기" }).click();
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
    await expect(date(p)).toHaveAttribute(
      "aria-label",
      "2026년 11월 5일 목요일",
    );
    await expect(notes(p).first()).toBeInViewport({ ratio: 0.95 });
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
  await expect(date(p).locator(".advice:visible")).toContainText(
    rows[0].advice,
  );
  expect(
    await p.evaluate(() => localStorage.getItem("neuhas.times.demo.v1")),
  ).toBe(record);
});
