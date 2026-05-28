import { test, expect } from "../playwright-fixture";

test.describe("Public Pages", () => {
  test("should load landing/login page", async ({ page }) => {
    await page.goto("/");
    // Should redirect to login or show dashboard
    await page.waitForLoadState("networkidle");
    const url = page.url();
    expect(url).toMatch(/\/(login)?$/);
  });

  test("should load privacy page", async ({ page }) => {
    await page.goto("/privacidade");
    await expect(page.getByText(/privacidade/i)).toBeVisible({ timeout: 10000 });
  });

  test("should load pre-enrollment page", async ({ page }) => {
    await page.goto("/pre-matricula");
    await page.waitForLoadState("networkidle");
    // Should render without errors
    await expect(page.locator("body")).not.toHaveText(/error/i);
  });

  test("should show 404 for unknown routes", async ({ page }) => {
    await page.goto("/pagina-que-nao-existe");
    await expect(page.getByText(/404|não encontrada/i)).toBeVisible({ timeout: 10000 });
  });
});
