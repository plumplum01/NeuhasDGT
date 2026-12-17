import { test, expect } from "@playwright/test";
import { dailyRanking } from "./fortune.js";

test("같은 날의 열두 별자리 순위는 모두 고유하고 동일하다", () => {
  const today = dailyRanking("2026-12-16");
  expect(new Set(today.map((r) => r.sign)).size).toBe(12);
  expect(today).toEqual(dailyRanking("2026-12-16"));
});
const click = (page, action, i) =>
  page
    .locator(
      `[data-action="${action}"]` +
        (i === undefined ? "" : `[data-index="${i}"]`),
    )
    .filter({ visible: true })
    .first()
    .click({ timeout: 4500 });
const change = async (page, i) => {
  await page.locator("#profile").click();
  await click(page, "switch", i);
};
const submit = (page) => page.click("dialog .submit", { timeout: 3000 });
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 16, 10));
  await page.goto("/character/");
  await expect(page.locator("#start")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("모두의 동의");
  await expect(page.locator("#team")).toBeHidden();
});
const read = async (page) => {
  await click(page, "start");
  await expect(page.locator("[data-step=mood],#reading")).toBeVisible();
  if (await page.locator("[data-step=mood]").count())
    await click(page, "answer", 0);
  await expect(page.locator("#reading")).toBeVisible();
};
const team = async (page) => {
  await read(page);
  await click(page, "team");
};
for (const [width, height] of [
  [1440, 900],
  [1280, 720],
  [390, 844],
  [320, 568],
]) {
  test(`${width} 첫 화면과 하또 동작`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: info.outputPath("scene.png"),
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await expect(page.locator("#start")).toBeInViewport({ ratio: 1 });
    await page.click("#hatto");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "오늘은 기분이 어때?",
    );
    await expect(page.locator("body")).not.toContainText("모두의 동의");
    await page.screenshot({
      path: info.outputPath("mood.png"),
      fullPage: true,
    });
    await click(page, "answer", 2);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "천천히",
    );
    await expect(page.locator("#reading")).toContainText("모두의 동의");
    await expect(page.locator("#hatto .heart")).toHaveCSS("opacity", "1");
    await page.screenshot({
      path: info.outputPath("result.png"),
      fullPage: true,
    });
    await click(page, "ranking");
    await expect(page.locator(".zodiac")).toHaveCount(12);
    await click(page, "zodiac", 10);
    await expect(page.locator("#dialog-title")).toContainText("물병자리");
    await click(page, "close");
    await click(page, "team");
    await expect(page.locator("#team")).toBeVisible();
    await expect(page.locator(".forecast")).toHaveCount(3);
    await expect(page.locator(".forecast").last()).toBeInViewport({ ratio: 1 });
    await page.screenshot({
      path: info.outputPath("team.png"),
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}
test("답을 건너뛰거나 재방문해도 순위는 유지되고 클릭 전에는 결과가 없다", async ({
  page,
}) => {
  await click(page, "start");
  await page.getByText("바로 운세 보기").click();
  const result = await page.locator("#reading").textContent();
  await page.reload();
  await expect(page.locator("#start")).toContainText("다시");
  await expect(page.locator("body")).not.toContainText("모두의 동의");
  await click(page, "start");
  await expect(page.locator("#reading")).toHaveText(result);
  await change(page, 2);
  await expect(page.locator("#reading")).toHaveCount(0);
  await click(page, "start");
  await click(page, "answer", 1);
  await expect(page.locator("#reading")).toContainText("든든한 지원군");
  await page.clock.setFixedTime(new Date(2026, 11, 17, 10));
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(page.locator("#start")).toBeVisible();
  await expect(page.locator("#reading")).toHaveCount(0);
});
test("키보드로 다시 선택하면 하또의 반응만 바뀐다", async ({ page }) => {
  await page.locator("#start").press("Enter");
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "50",
  );
  await page.getByRole("button", { name: "기대돼" }).press("Space");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "궁금하네",
  );
  const first = await page.locator("#reading").textContent();
  await page.getByRole("button", { name: "기분 다시 선택하기" }).press("Enter");
  await page.getByRole("button", { name: "좀 지쳤어" }).press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("천천히");
  await expect(page.locator("#reading")).toHaveText(first);
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
});
test("하또를 쓰다듬어도 운세는 아직 열리지 않는다", async ({ page }) => {
  const box = await page.locator("#hatto").boundingBox();
  await page.mouse.move(box.x + 100, box.y + 120);
  await page.mouse.down();
  await page.mouse.move(box.x + 165, box.y + 120, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "쓰다듬어",
  );
  await expect(page.locator("#reading")).toHaveCount(0);
});
test("기존 알림과 리뷰의 용어만 갱신하고 메모 원문은 유지한다", async ({
  page,
}) => {
  await page.evaluate(() => {
    const key = "neuhas.times.demo.v1";
    const data = JSON.parse(localStorage.getItem(key));
    const issue = data.issues["2026-12-16"];
    issue.notes[0].text = "석간과 조간";
    issue.alerts.push({
      action: "note",
      index: 0,
      target: 0,
      text: "이름이 접힌 기고가 왔어요.",
      read: false,
    });
    data.issues["2026-12-15"].articles[0].verdict = "정정 요청";
    localStorage.setItem(key, JSON.stringify(data));
  });
  await page.reload();
  await click(page, "inbox");
  await expect(page.locator("dialog")).toContainText("새 익명 메모가 있어요.");
  await click(page, "alert");
  await expect(page.locator("dialog")).toContainText("석간과 조간");
  await click(page, "close");
  await read(page);
  await click(page, "archive");
  await click(page, "weekly");
  await page.locator("dialog").getByText("저녁 메뉴 만장일치").click();
  await expect(page.locator(".final")).toContainText("빗나감");
});
test.describe("우리 팀", () => {
  test.beforeEach(async ({ page }) => team(page));
  test("세 사람의 운세를 한 번에 읽고 각자 조언을 펼친다", async ({
    page,
  }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const lines = page.locator("#members .forecast");
    const forecasts = [
      "당신의 한마디가 모두의 동의를 얻는 날이에요.",
      "익숙한 곳에서 새로운 도전을 하게 됩니다.",
      "뜻밖의 순간에 든든한 지원군이 나타나요.",
    ];
    await expect(lines).toHaveText(forecasts);
    await expect(page.locator(".member .rank")).toHaveText([
      "4위",
      "5위",
      "2위",
    ]);
    await expect(page.locator(".advice:visible")).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    const seoyeon = page.getByRole("button", { name: /서연.*쌍둥이자리/ });
    await seoyeon.press("Enter");
    await expect(seoyeon).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#advice-2")).toContainText("혼자 고민하던 일");
    await page.screenshot({ path: info.outputPath("friends-open.png") });
    await click(page, "member", 1);
    await expect(page.locator(".advice:visible")).toHaveCount(2);
    await expect(lines).toHaveText(forecasts);
    await seoyeon.press("Space");
    await expect(page.locator("#advice-2")).toBeHidden();
    await expect(page.locator("#advice-1")).toBeVisible();
    await click(page, "prev");
    await expect(page.locator(".advice:visible")).toHaveCount(0);
    await click(page, "prev");
    await expect(lines.nth(1)).toHaveText("몸도 마음도 잠깐 쉴 때예요.");
    await change(page, 2);
    await expect(lines.first()).toHaveText(
      "작은 변화로 기분이 한결 가벼워져요.",
    );
    await expect(page.locator(".member").first()).toContainText("서연");
    await expect(page.locator(".member .me")).toHaveCount(1);
  });
  test("메모는 일정 선택 없이 오늘 하루와 내 운세 전체로 시작한다", async ({
    page,
  }) => {
    await click(page, "write");
    await expect(page.locator("select[name=event]")).toHaveValue("3");
    await expect(page.locator("input[name=quote]:checked")).toHaveValue(
      await page.locator(".forecast").first().textContent(),
    );
    await page.fill("[name=text]", "오늘은 집에서 쉬어야지.");
    await submit(page);
    await expect(page.locator("#notes")).toContainText("오늘 하루");
    await expect(page.locator("#events")).not.toContainText("오늘은 집에서");
  });
  test("운세를 일정에 붙이고 세 역할로 결과와 코멘트 작성 후 아카이브 확인", async ({
    page,
  }, info) => {
    await click(page, "pin");
    await page.fill("[name=prediction]", "시안 확정");
    await submit(page);
    await click(page, "article");
    await expect(page.getByRole("option", { name: "코멘트" })).toHaveCount(1);
    await click(page, "verdict", 1);
    await page.locator("dialog [data-action=profile]").click();
    await click(page, "switch", 1);
    await page.fill("[name=text]", "저녁 메뉴 만장일치");
    await submit(page);
    await page.locator("dialog [data-action=profile]").click();
    await click(page, "switch", 2);
    await page.selectOption("[name=kind]", "footnotes");
    await page.fill("[name=text]", "표결 3초, 회의 2시간.");
    await submit(page);
    await page.locator("dialog [data-action=profile]").click();
    await click(page, "switch", 0);
    await click(page, "publish");
    await page.check("[name=memory]");
    await submit(page);
    await expect(page.locator(".final h3")).toHaveText("저녁 메뉴 만장일치");
    await expect(page.locator(".final .footnote")).toContainText("표결 3초");
    await page.screenshot({ path: info.outputPath("edition.png") });
    await page.reload();
    await team(page);
    await expect(page.locator("#edition")).toHaveText("하루 요약");
    await click(page, "archive");
    await expect(page.locator("#dialog-title")).toHaveText("아카이브");
    await expect(page.getByRole("button", { name: "위클리" })).toBeVisible();
    await click(page, "past", "2026-12-15");
    await expect(page.locator("#press")).toContainText("저녁 메뉴");
    await click(page, "next");
    await team(page);
    await expect(page.locator("#press")).toContainText("시안 확정");
  });
  test("익명 메모 작성자 추측은 사용자별로 분리한다", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "익명 메모" }),
    ).toBeVisible();
    await click(page, "write");
    await page.fill("[name=text]", "<b>메뉴</b>는 제육!");
    await submit(page);
    await change(page, 2);
    await click(page, "inbox");
    await click(page, "alert");
    await expect(page.locator(".signed")).toHaveCount(0);
    await click(page, "guess", 4);
    await expect(page.locator(".signed")).toContainText("지영");
    await expect(page.locator("dialog h3")).toContainText("<b>");
    await click(page, "close");
    await change(page, 1);
    await click(page, "inbox");
    await click(page, "alert");
    await expect(page.locator(".signed")).toHaveCount(0);
  });
  test("약속 제안 수락 시에만 캘린더에 리허설을 하나 추가하고 후기를 보낸다", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "운세 공유", exact: true }).click();
    await page.check("[name=help]");
    await page.fill("[name=task]", "발표 리허설");
    await submit(page);
    await expect(page.locator("#events")).not.toContainText("리허설");
    await change(page, 2);
    await click(page, "inbox");
    await click(page, "alert");
    await click(page, "accept");
    await page.getByText("캘린더에서 확인").click();
    await expect(
      page.locator(".card").filter({ hasText: "발표 리허설" }),
    ).toHaveCount(1);
    await page.locator(".card").filter({ hasText: "발표 리허설" }).click();
    await page.locator('dialog [data-action="loan"]').click();
    await page.fill("[name=reply]", "첫 문장 안 떨었어!");
    await submit(page);
    await change(page, 0);
    await click(page, "inbox");
    await click(page, "alert");
    await expect(page.locator("dialog")).toContainText("첫 문장 안 떨었어!");
    await click(page, "close");
    await change(page, 1);
    await team(page);
    await expect(page.locator("#events")).not.toContainText("리허설");
    await page.goto("/");
    await expect(page.locator("[data-story]")).toHaveCount(0);
  });
  test("하또의 귀를 걷어 작성자를 보고 위클리에서 다시 읽는다", async ({
    page,
  }, info) => {
    await click(page, "note", 0);
    const ear = page.locator(".folded");
    const box = await ear.boundingBox();
    await page.screenshot({ path: info.outputPath("note.png") });
    await page.mouse.move(box.x + 60, box.y + 50);
    await page.mouse.down();
    await page.mouse.move(box.x + 130, box.y + 50, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator(".signed")).toContainText("우성");
    await click(page, "close");
    await click(page, "archive");
    await click(page, "weekly");
    await expect(page.locator("dialog")).toContainText("제육");
    await page.locator("dialog").getByText("저녁 메뉴 만장일치").click();
    await expect(page.locator("dialog .final")).toContainText("표결 3초");
  });
  test("밑줄 친 구절을 일정에 끌어 놓으면 그 일정으로 운세를 공유한다", async ({
    page,
  }) => {
    await page.locator("mark").dragTo(page.locator("#events button").first());
    await expect(page.locator("select[name=event]")).toHaveValue("0");
    await submit(page);
    await expect(page.locator("#events button").first()).toContainText("공유");
  });
  test("하또가 기억한 하루 요약을 열고 진행 중인 운세 리뷰를 안내한다", async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click("#editor");
    await page.locator("#speech button").click();
    await expect(page.locator(".final")).toContainText("저녁 메뉴");
    await click(page, "close");
    await click(page, "home");
    await team(page);
    await click(page, "pin");
    await page.fill("[name=prediction]", "프로토타입 공개");
    await submit(page);
    await page.click("#editor");
    await expect(page.locator("#speech")).toContainText("프로토타입 공개");
    await page.locator("#speech button").click();
    await expect(page.locator("#dialog-title")).toHaveText("운세 리뷰");
  });
  test("다른 시간에 합의하고 다음 날 하또와 같은 제안을 준비한다", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "운세 공유", exact: true }).click();
    await page.check("[name=help]");
    await page.fill("[name=task]", "리허설");
    await page.check("[name=memory]");
    await submit(page);
    await change(page, 2);
    await team(page);
    await page.click("#editor");
    await page.locator("#speech button").click();
    await click(page, "reschedule");
    await submit(page);
    await expect(page.locator("dialog")).toContainText("14:45");
    await click(page, "close");
    await change(page, 0);
    await team(page);
    await page.click("#editor");
    await page.locator("#speech button").click();
    await click(page, "accept");
    await click(page, "close");
    await expect(page.locator("#events")).toContainText("14:45");
    await change(page, 1);
    await team(page);
    await click(page, "event", 1);
    await expect(page.locator("dialog [data-action=loan]")).toHaveCount(0);
    await click(page, "close");
    await change(page, 0);
    await page.clock.setFixedTime(new Date(2026, 11, 17, 10));
    await page.reload();
    await team(page);
    await page.click("#editor");
    await page.locator("#speech button").click();
    await expect(page.locator("[name=task]")).toHaveValue("리허설");
    await expect(page.locator("[name=help]")).toBeChecked();
  });
});
