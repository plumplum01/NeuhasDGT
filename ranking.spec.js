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
  // The character view supplies a special first edition for the three demo members.
  const headline = "당신의 한마디가 모두의 동의를 얻는 날이에요.";
  await expect(p.locator("dialog h2")).toHaveText(headline);
  await p.keyboard.press("Escape");
  await expect(opened.first().getByText("크게 보기")).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(cards.first()).toBeFocused();
  await cards.nth(1).press("Space");
  await expect(opened).toHaveCount(0);
  await expect(cards.locator(".forecast")).toHaveCount(0);
  await expect(cards.first()).not.toContainText(headline);
  await checkRanks(cards.locator(".rank"));
});
test("date navigation, picker, horizontal wheel, mouse drag and today", async ({
  page: p,
}) => {
  const check = async (label) =>
    expect(date(p)).toHaveAttribute("aria-label", label);
  await p.getByLabel("전날").click();
  await check("2026년 12월 1일 화요일");
  await p.getByLabel("날짜 선택").click();
  await p.getByLabel("이전 달").click();
  await p.getByLabel("2026년 11월 11일 수요일").click();
  await check("2026년 11월 11일 수요일");
  await p.getByRole("button", { name: "오늘로 이동", exact: true }).click();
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
  await p.getByLabel("다음 날").click();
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
  await p.getByRole("button", { name: /내 별자리 설정/ }).click();
  await expect(p.locator(".sign-picker strong")).toHaveText("내 별자리 설정");
  await p.locator(".signs button").first().click();
  await p.reload();
  await expect(p.locator(".sign-picker>button")).toHaveText("양자리");
  await expect(date(p).locator(".me")).toHaveText("나");
  await expect(p.locator(current + " [data-highlight]")).toContainText(
    "양자리",
  );
  await p.getByLabel("전날").click();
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
  await expect(date(p)).not.toContainText(rows[0].forecast);
  await notes(p).first().click();
  await expect(date(p).locator(".advice:visible")).toContainText(
    rows[0].advice,
  );
  await date(p).getByRole("button", { name: "크게 보기" }).click();
  await expect(p.locator("dialog")).toContainText(rows[0].forecast);
  expect(
    await p.evaluate(() => localStorage.getItem("neuhas.times.demo.v1")),
  ).toBe(record);
});

const days = (p) => p.locator(".date-notes:not([inert])");
const slider = (p) => p.getByRole("slider", { name: "표시 일수" });

async function checkRanks(ranks) {
  const larger = await ranks.evaluateAll((els) =>
    els.map(
      (el) =>
        parseFloat(getComputedStyle(el).fontSize) -
        parseFloat(getComputedStyle(el.querySelector("small")).fontSize),
    ),
  );
  expect(larger).toHaveLength(12);
  expect(larger.slice(0, 3).every((n) => n > 0)).toBe(true);
  expect(larger.slice(3)).toEqual(Array(9).fill(0));
}

test("Drag and keyboard switch between today, three and seven days", async ({
  page: p,
}) => {
  const bar = slider(p);
  await expect(bar).toHaveAttribute("aria-valuetext", "오늘");
  const rect = await bar.boundingBox();
  await p.mouse.move(rect.x + 25, rect.y + 20);
  await p.mouse.down();
  for (const count of [3, 7]) {
    await p.mouse.move(
      rect.x + (count === 3 ? rect.width / 2 : rect.width - 25),
      rect.y + 20,
    );
    await expect(bar).toHaveAttribute("aria-valuetext", count + "일");
    await expect(days(p)).toHaveCount(count);
    await expect(days(p).last().locator("time")).toHaveAttribute(
      "datetime",
      "2026-12-02",
    );
  }
  await p.mouse.up();
  await expect(days(p).first().locator("time")).toHaveAttribute(
    "datetime",
    "2026-11-26",
  );
  await expect(p).toHaveURL(/days=7/);
  await p.reload();
  await expect(days(p)).toHaveCount(7);
  await bar.press("ArrowLeft");
  await expect(days(p)).toHaveCount(3);
  await bar.press("Home");
  await expect(notes(p)).toHaveCount(12);
  await bar.press("End");
  await expect(days(p)).toHaveCount(7);
  await days(p).nth(1).locator(".day-label").click();
  await expect(date(p)).toHaveAttribute(
    "aria-label",
    "2026년 11월 27일 금요일",
  );
  await expect(bar).toHaveAttribute("aria-valuetext", "1일");
  await bar.press("End");
  await bar.press("Home");
  await expect(date(p)).toHaveAttribute("aria-label", "2026년 12월 2일 수요일");
});

test("Week aligns all twelve ranks even after advice expands, and the detail uses its own date", async ({
  page: p,
}) => {
  await slider(p).press("End");
  const board = p.locator(".period-board");
  const checkRows = async () => {
    const aligned = await board.evaluate((el) => {
      const refs = Array.from(el.querySelectorAll(".position"));
      const center = (node) => {
        const r = node.getBoundingClientRect();
        return r.top + r.height / 2;
      };
      const cols = Array.from(el.querySelectorAll(".date-notes:not([inert])"));
      return (
        cols.length === 7 &&
        refs.length === 12 &&
        refs.every(
          (label, i) =>
            label.textContent === i + 1 + "위" &&
            cols.every((col) => {
              const tile = col.querySelectorAll(".reading-row")[i];
              return (
                tile.querySelector(".member").dataset.rank === String(i + 1) &&
                Math.abs(center(label) - center(tile)) < 2
              );
            }),
        )
      );
    });
    expect(aligned).toBeTruthy();
  };
  await p.evaluate(() => document.fonts.ready);
  await checkRows();
  const first = days(p).first();
  await first.locator(".member").first().click();
  await checkRows();
  await first.getByRole("button", { name: "크게 보기" }).click();
  await expect(p.locator("dialog")).toContainText("11월 26일");
  await p.keyboard.press("Escape");
  await expect(board.locator(".rank-scale .day-label")).toBeEmpty();
  await checkRanks(board.locator(".position"));
  await expect(days(p).locator(".me")).toHaveText(Array(7).fill("나"));
  await checkRows();
  await expect(first.locator(".forecast").first()).toBeHidden();
  await first.locator(".member").first().press("ArrowRight");
  await expect(days(p).nth(1).locator(".member").first()).toBeFocused();
  await p.keyboard.press("End");
  await expect(days(p).nth(1).locator(".member").last()).toBeFocused();
  await expect(days(p).nth(1).locator(".day-label")).toBeInViewport();
});

test("Week navigation across months, horizontal gestures and sticky mobile rank labels", async ({
  page: p,
}) => {
  await slider(p).press("End");
  await p.getByLabel("이전 7일").click();
  await expect(days(p).first().locator("time")).toHaveAttribute(
    "datetime",
    "2026-11-19",
  );
  await p.getByRole("button", { name: "오늘로 이동", exact: true }).click();
  await expect(days(p).first().locator("time")).toHaveAttribute(
    "datetime",
    "2026-11-26",
  );
  const board = p.locator(".period-board");
  await board.hover();
  await p.mouse.wheel(-200, 0);
  await expect(days(p).first().locator("time")).toHaveAttribute(
    "datetime",
    "2026-11-25",
  );
  await p.mouse.move(410, 340);
  await p.mouse.down();
  await p.mouse.move(570, 340, { steps: 6 });
  await p.mouse.up();
  await expect(days(p).first().locator("time")).toHaveAttribute(
    "datetime",
    "2026-11-24",
  );
  await expect(board.locator(".advice:visible")).toHaveCount(0);
  for (const width of [320, 390, 1280, 1440, 1920]) {
    await p.setViewportSize({ width, height: 800 });
    await expect(days(p).last().locator("time")).toBeInViewport();
    expect(await p.evaluate(() => document.body.scrollWidth)).toBe(width);
    await expect(board.locator(".position").first()).toBeInViewport();
  }
  await board.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(board.locator(".position").last()).toBeInViewport();
  await expect(days(p).last().locator(".day-label")).toBeInViewport();
});

test("Today restores the last column and top rank after browsing inside a narrow week", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await slider(p).press("End");
  const board = p.locator(".period-board");
  const today = days(p).last();
  await expect(today.locator("time")).toBeInViewport();
  await board.evaluate((el) => {
    el.scrollLeft -= el.clientWidth;
    el.scrollTop = el.scrollHeight;
  });
  await expect(today.locator("time")).not.toBeInViewport();
  await p.getByRole("button", { name: "오늘로 이동", exact: true }).click();
  await expect(today.locator(".member").first()).toBeInViewport({ ratio: 0.9 });
  await expect(board.locator(".position").first()).toBeInViewport();
});

test("Three days show only days and weekdays under a shared month heading", async ({
  page: p,
}) => {
  await slider(p).click();
  await expect(days(p)).toHaveCount(3);
  await expect(p.locator(".month-picker > button")).toHaveText(
    "2026년 11월 – 12월",
  );
  await expect(days(p).locator("time")).toHaveText(["30", "1", "2"]);
  await expect(days(p).locator(".day-label span")).toHaveText([
    "월",
    "화",
    "수",
  ]);
  await expect(days(p).locator(".forecast")).toHaveCount(0);
  await p.goto("/?days=3&times=2026-01-01");
  await expect(p.locator(".month-picker > button")).toHaveText(
    "2025년 12월 – 2026년 1월",
  );
  await expect(days(p).locator("time")).toHaveText(["30", "31", "1"]);
  await p.getByLabel("이전 3일").click();
  await expect(p.locator(".month-picker > button")).toHaveText("2025년 12월");
});

test("Desktop frame and rank positions stay fixed across periods and advice", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.evaluate(() => document.fonts.ready);
  const frame = () =>
    p.evaluate(() =>
      [
        ".heading > button",
        ".period",
        ".today-link",
        ".art",
        "#friends-title",
        ".date > button:last-child",
        ".notes",
        "footer",
      ].map((selector) => {
        const { left, top, width, height } = document
          .querySelector(selector)
          .getBoundingClientRect();
        return [left, top, width, height].map(Math.round);
      }),
    );
  const baseline = await frame();
  for (const count of [1, 3, 7]) {
    if (count > 1) await slider(p).press("ArrowRight");
    const column = count === 1 ? date(p) : days(p).first();
    const cards = column.locator(".member");
    await expect(cards).toHaveCount(12);
    await expect(cards.last()).toBeInViewport({ ratio: 0.99 });
    expect(await frame()).toEqual(baseline);
    const positions = () =>
      cards.evaluateAll((els) =>
        els.map((el) => {
          const { left, top, width, height } = el.getBoundingClientRect();
          return [left, top, width, height].map(Math.round);
        }),
      );
    const initial = await positions();
    for (const card of [cards.first(), cards.last()]) {
      await card.click();
      const advice = column.locator(".advice:visible");
      await expect(advice).toBeInViewport({ ratio: 0.98 });
      expect(await positions()).toEqual(initial);
      expect(await frame()).toEqual(baseline);
      await card.press("Escape");
      await expect(advice).toHaveCount(0);
    }
  }
  await p.getByLabel("이전 7일").click();
  await expect(p.locator(".month-picker > button")).toHaveText("2026년 11월");
  expect(await frame()).toEqual(baseline);
  await p.getByLabel("하또와 대화하기").click();
  await expect(p.locator("#speech")).toBeVisible();
  expect(await frame()).toEqual(baseline);
});
