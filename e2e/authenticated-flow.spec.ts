import { test, expect } from "../playwright-fixture";

test.describe("Authenticated User Flow", () => {
  test.beforeEach(async ({ page }) => {
    // Setup mock session via JavaScript
    await page.addInitScript(() => {
      sessionStorage.setItem("sig_mock_session", "true");
    });
  });

  test("should access dashboard with mock session", async ({ page }) => {
    await page.goto("/");
    
    // Should be logged in as developer
    await expect(page.getByText(/desenvolvedor local/i)).toBeVisible({ timeout: 10000 });
  });

  test("should navigate to students page", async ({ page }) => {
    await page.goto("/alunos");
    
    // Should see students section
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access schools page", async ({ page }) => {
    await page.goto("/escolas");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access teachers page", async ({ page }) => {
    await page.goto("/professores");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access classes page", async ({ page }) => {
    await page.goto("/turmas");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should redirect to home when accessing root with session", async ({ page }) => {
    await page.goto("/");
    
    // Should NOT redirect to login
    await page.waitForTimeout(2000);
    const currentUrl = page.url();
    expect(currentUrl).not.toContain("/login");
  });

  test("should access attendance page", async ({ page }) => {
    await page.goto("/frequencia");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access grades page", async ({ page }) => {
    await page.goto("/notas");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access reports page", async ({ page }) => {
    await page.goto("/relatorios");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access meal management page", async ({ page }) => {
    await page.goto("/merenda");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access transportation page", async ({ page }) => {
    await page.goto("/transporte");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access library page", async ({ page }) => {
    await page.goto("/biblioteca");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access calendar page", async ({ page }) => {
    await page.goto("/calendario");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should access communications page", async ({ page }) => {
    await page.goto("/comunicados");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });
});

test.describe("Protected Routes Redirect", () => {
  test("should redirect to login when accessing protected route without session", async ({ page }) => {
    // Make sure no mock session exists
    await page.context().clearCookies();
    
    await page.goto("/alunos");
    await page.waitForURL(/\/login/, { timeout: 10000 });
    
    expect(page.url()).toContain("/login");
  });

  test("should redirect to login when accessing admin-dev without session", async ({ page }) => {
    await page.context().clearCookies();
    
    await page.goto("/admin-dev");
    await page.waitForURL(/\/login/, { timeout: 10000 });
    
    expect(page.url()).toContain("/login");
  });
});
