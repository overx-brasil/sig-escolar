import { test, expect } from "../playwright-fixture";

test.describe("Document Validation (Public)", () => {
  test("should load document validation page", async ({ page }) => {
    await page.goto("/validar-documento");
    await page.waitForLoadState("networkidle");
    
    await expect(page.getByText(/validar|verificar|documento/i)).toBeVisible({ timeout: 10000 });
  });

  test("should load seal validation page", async ({ page }) => {
    await page.goto("/validar-selo");
    await page.waitForLoadState("networkidle");
    
    await expect(page.getByText(/validar|verificar|selo/i)).toBeVisible({ timeout: 10000 });
  });
});

test.describe("Accessibility", () => {
  test("login page should have proper form labels", async ({ page }) => {
    await page.goto("/login");
    
    const emailLabel = page.getByLabel(/e-mail/i);
    await expect(emailLabel).toBeVisible();
    
    const passwordLabel = page.getByLabel(/senha/i);
    await expect(passwordLabel).toBeVisible();
  });

  test("login page should be keyboard navigable", async ({ page }) => {
    await page.goto("/login");
    
    await page.locator("#email").focus();
    await page.keyboard.press("Tab");
    
    // Focus should move to password field
    const focused = page.locator(":focus");
    await expect(focused).toBeVisible();
  });
});
