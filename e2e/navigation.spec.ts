import { test, expect } from "../playwright-fixture";

test.describe("Navigation & Layout", () => {
  test("should redirect unauthenticated users to login", async ({ page }) => {
    await page.goto("/alunos");
    await page.waitForLoadState("networkidle");
    
    // Should redirect to login
    await expect(page.url()).toContain("/login");
  });

  test("should redirect unauthenticated users from dashboard", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    
    await expect(page.url()).toContain("/login");
  });

  test("should redirect unauthenticated from admin page", async ({ page }) => {
    await page.goto("/admin-dev");
    await page.waitForLoadState("networkidle");
    
    await expect(page.url()).toContain("/login");
  });
});
