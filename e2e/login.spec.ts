import { test, expect } from "../playwright-fixture";

test.describe("Login Page", () => {
  test("should render login form with all fields", async ({ page }) => {
    await page.goto("/login");

    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(page.getByRole("button", { name: /entrar/i })).toBeVisible();
  });

  test("should show password toggle", async ({ page }) => {
    await page.goto("/login");

    const passwordInput = page.locator("#password");
    await expect(passwordInput).toHaveAttribute("type", "password");

    // Click the password toggle button
    await page.locator("button").filter({ has: page.locator("svg") }).nth(0).click();

    // After toggle, type should change to text
    await expect(passwordInput).toHaveAttribute("type", "text");

    // Toggle again to hide password
    await page.locator("button").filter({ has: page.locator("svg") }).nth(0).click();
    await expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("should show forgot password form", async ({ page }) => {
    await page.goto("/login");

    await page.getByRole("button", { name: /esqueci minha senha/i }).click();
    await expect(page.getByText(/redefinir senha/i)).toBeVisible();
  });

  test("should show error for invalid credentials", async ({ page }) => {
    await page.goto("/login");

    await page.locator("#email").fill("invalid@test.com");
    await page.locator("#password").fill("wrongpassword");
    await page.getByRole("button", { name: /entrar/i }).click();

    // Should show error toast
    await expect(page.getByText(/erro ao entrar/i)).toBeVisible({ timeout: 10000 });
  });

  test("should have gov.br login button", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByText(/gov\.br/i)).toBeVisible();
  });

  test("should have privacy policy link", async ({ page }) => {
    await page.goto("/login");

    const link = page.getByRole("link", { name: /política de privacidade/i });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "/privacidade");
  });
});
