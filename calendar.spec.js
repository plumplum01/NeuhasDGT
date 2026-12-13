import { test, expect } from "@playwright/test";
test("겹치는 일정도 독립적으로 저장, 수정, 삭제한다", async ({ page }) => {
  await page.goto("/");
  const title = page.locator("[name=title]");
  for (const name of ["첫 일정", "둘째 일정"]) {
    await page.click("#add");
    await title.fill(name);
    await page.click("form .primary");
  }
  await page.reload();
  await page.getByText("첫 일정").click();
  await title.fill("수정한 일정");
  await page.click("form .primary");
  await page.reload();
  await page.getByText("수정한 일정").click();
  page.once("dialog", (d) => d.accept());
  await page.click("#remove");
  await page.reload();
  await expect(page.getByText("둘째 일정")).toBeVisible();
  await expect(page.getByText("수정한 일정")).toHaveCount(0);
});
test("가로 스크롤 후 오늘 복귀", async ({ page }) => {
  await page.goto("/");
  const selected = page.locator("#mini .selected").first();
  const before = await selected.textContent();
  await page.locator("#grid").hover();
  await page.mouse.wheel(500, 0);
  await expect(selected).not.toHaveText(before);
  await page.click("#today");
  await expect(selected).toHaveText(before);
});
