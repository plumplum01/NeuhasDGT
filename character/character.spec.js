import { test, expect } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

const phase = (page) => page.locator(".stage");
const waitFor = (page, name, timeout = 15000) =>
  expect(phase(page)).toHaveAttribute("data-phase", name, { timeout });

/** 도착 → 종이 3번 당기기 → 보따리 → 무중력 → 붙임 → 여백까지 한 번에 진행 */
async function playToMargin(page) {
  await waitFor(page, "onPaper");
  for (let i = 0; i < 3; i++) await page.locator(".corner").click();
  await waitFor(page, "revealed");
  await page.getByRole("button", { name: "보따리 풀기" }).click();
  await waitFor(page, "margin", 25000);
}

test.beforeEach(async ({ page }) => {
  // 매 테스트를 빈 저장소에서 시작하되, 새로고침 때는 지우지 않는다.
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/character/");
});

test("종이를 세 번 당겨야 공문서가 공개되고 보따리의 행운 물품이 붙임 칸에 놓인다", async ({
  page,
}) => {
  await waitFor(page, "onPaper");
  await expect(page.locator(".hint")).toContainText("귀퉁이를 당겨 보세요");
  await page.locator(".corner").click();
  await page.locator(".corner").click();
  await expect(phase(page)).toHaveAttribute("data-phase", "onPaper");
  await page.locator(".corner").click();
  await waitFor(page, "revealed");
  await expect(page.getByRole("button", { name: "보따리 풀기" })).toBeEnabled();

  await page.getByRole("button", { name: "보따리 풀기" }).click();
  await waitFor(page, "placed", 25000);
  await expect(page.locator(".attach-line")).toContainText("근처에서 주운", {
    timeout: 10000,
  });
  await expect(page.locator(".slot-item")).toBeVisible();
  await waitFor(page, "margin", 10000);
  await expect(page.locator(".cat")).toHaveCount(0);
});

test("첫 장은 표지가 덮고 있어서 붙임 칸이 보이지 않으며, 당기면 표지가 치워진다", async ({
  page,
}) => {
  await waitFor(page, "onPaper");
  const coveredAtSlot = await page.evaluate(() => {
    const r = document.querySelector(".slot").getBoundingClientRect();
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!top?.closest(".cover");
  });
  expect(coveredAtSlot).toBe(true);
  await expect(page.locator(".cover")).toContainText("오늘의 지침");

  for (let i = 0; i < 3; i++) await page.locator(".corner").click();
  await waitFor(page, "revealed");
  // 표지가 무대 왼쪽 밖으로 완전히 빠져나간다
  const stageLeft = (await page.locator(".stage").boundingBox()).x;
  await expect
    .poll(async () => {
      const box = await page.locator(".cover").boundingBox();
      return box.x + box.width - stageLeft;
    })
    .toBeLessThan(1);
});

test("보따리를 열 차례에는 고양이가 자지 않고 보따리를 건드린다", async ({ page }) => {
  await waitFor(page, "onPaper");
  for (let i = 0; i < 3; i++) await page.locator(".corner").click();
  await waitFor(page, "revealed");
  await expect(page.locator(".cat")).toHaveAttribute("data-pose", /^(tend|reach)$/);
  const cat = await page.locator(".cat").boundingBox();
  const bundle = await page.getByRole("button", { name: "보따리 풀기" }).boundingBox();
  // 보따리는 고양이 바로 옆에 있다
  expect(cat.x - (bundle.x + bundle.width)).toBeLessThan(cat.width * 0.25);
  expect(cat.x).toBeGreaterThan(bundle.x);
  await page.getByRole("button", { name: "보따리 풀기" }).click();
  await expect(page.locator(".cat")).toHaveAttribute("data-pose", /^(float|bat)$/);
});

test("공문서는 12별자리와 취소선이 그어진 13번째 줄을 보여 준다", async ({
  page,
}) => {
  await expect(page.locator(".rank li")).toHaveCount(12);
  await expect(page.locator(".rank li.is-me")).toHaveCount(1);
  await expect(page.locator(".row13 s")).toHaveText("고양이자리");
  await expect(page.locator(".quote")).not.toBeEmpty();
});

test("같은 날 같은 별자리는 항상 같은 공문서이고, 별자리를 바꾸면 순위는 그대로 두고 내 지침만 바뀐다", async ({
  page,
}) => {
  const ranking = await page.locator(".rank").textContent();
  const quote = await page.locator(".quote").textContent();
  await page.reload();
  await expect(page.locator(".rank")).toHaveText(ranking);
  await expect(page.locator(".quote")).toHaveText(quote);

  await page.getByLabel("내 별자리").selectOption("pisces");
  await expect(page.locator(".rank li.is-me")).toContainText("물고기자리");
  await expect(page.locator(".rank")).toHaveText(ranking);
  await expect(page.locator(".is-mine .sign-mark")).toHaveText("물고기자리");
  await expect(page.locator(".quote")).not.toHaveText(quote);
  const myNo = await page.locator(".rank li.is-me .rank-no").textContent();
  await expect(page.locator(".is-mine .doc-scope")).toHaveText(`오늘 ${myNo}위`);

  await page.reload();
  await expect(page.getByLabel("내 별자리")).toHaveValue("pisces");
});

test("고양이는 말하지 않는다: 말풍선이 없고 안내 문구만 있다", async ({ page }) => {
  await waitFor(page, "onPaper");
  await expect(page.locator(".cat")).toBeVisible();
  await expect(page.locator("[class*=bubble], [class*=speech]")).toHaveCount(0);
  await expect(page.locator(".cat")).not.toContainText(/\S/);
});

test("여백에 남긴 손글씨는 브라우저에 저장되고 두 번 눌러 지운다", async ({
  page,
}) => {
  await playToMargin(page);
  await page.locator(".margin-layer").click({ position: { x: 120, y: 160 } });
  await page.getByPlaceholder("끄적끄적").fill("그래도 점심은 제육");
  await page.keyboard.press("Enter");
  await expect(page.locator(".note")).toHaveText("그래도 점심은 제육");

  const saved = await page.evaluate(() =>
    Object.entries(localStorage).filter(([k]) => k.startsWith("zcf:notes:")),
  );
  expect(saved).toHaveLength(1);
  expect(saved[0][1]).toContain("그래도 점심은 제육");

  await page.locator(".note").dblclick();
  await expect(page.locator(".note")).toHaveCount(0);
});

for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [320, 568],
]) {
  test(`${width}px에서 가로로 넘치지 않고 무대가 화면 안에 들어온다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await waitFor(page, "onPaper");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const box = await page.locator(".stage").boundingBox();
    expect(box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
  });
}

test("달력의 오늘의 운세 링크로 들어오고 개발 바에서 달력으로 돌아간다", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "오늘의 운세" }).click();
  await expect(page).toHaveURL(/\/character\/$/);
  await waitFor(page, "onPaper");
  await page.getByRole("link", { name: "공동 캘린더로 돌아가기" }).click();
  await expect(page).toHaveURL(/localhost:5180\/$/);
});
