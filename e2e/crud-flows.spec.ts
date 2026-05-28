import { test, expect } from "../playwright-fixture";

test.describe("Student Registration Flow", () => {
  test.beforeEach(async ({ page }) => {
    // Setup mock session for authenticated user
    await page.addInitScript(() => {
      sessionStorage.setItem("sig_mock_session", "true");
    });
  });

  test("should display student list page", async ({ page }) => {
    await page.goto("/alunos");
    
    // Should page render with title
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should have student registration form accessible", async ({ page }) => {
    await page.goto("/alunos");
    
    // Look for "Novo Aluno" or "Adicionar" button
    const addButton = page.getByRole("button", { name: /novo aluno|adicionar|cadastrar/i });
    await expect(addButton).toBeVisible({ timeout: 10000 });
  });

  test("should validate required fields in student form", async ({ page }) => {
    await page.goto("/alunos");
    
    // Click add button
    const addButton = page.getByRole("button", { name: /novo aluno|adicionar|cadastrar/i });
    await addButton.click();
    
    // Try to submit without filling required fields
    const submitButton = page.getByRole("button", { name: /salvar|cadastrar|criar/i });
    if (await submitButton.isVisible()) {
      await submitButton.click();
      
      // Should show validation error or keep form open
      await page.waitForTimeout(1000);
      const formStillOpen = await page.getByRole("dialog").isVisible();
      expect(formStillOpen).toBeTruthy();
    }
  });

  test("should render student form with basic fields", async ({ page }) => {
    await page.goto("/alunos");
    
    // Click add button
    const addButton = page.getByRole("button", { name: /novo aluno|adicionar|cadastrar/i });
    await addButton.click();
    
    // Check for common student fields
    await expect(page.getByText(/nome completo|nome do aluno/i)).toBeVisible({ timeout: 5000 });
  });
});

test.describe("Teacher Registration Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem("sig_mock_session", "true");
    });
  });

  test("should display teachers list page", async ({ page }) => {
    await page.goto("/professores");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should have teacher registration form accessible", async ({ page }) => {
    await page.goto("/professores");
    
    const addButton = page.getByRole("button", { name: /novo professor|adicionar|cadastrar/i });
    await expect(addButton).toBeVisible({ timeout: 10000 });
  });
});

test.describe("School Registration Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem("sig_mock_session", "true");
    });
  });

  test("should display schools list page", async ({ page }) => {
    await page.goto("/escolas");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should have school registration form accessible", async ({ page }) => {
    await page.goto("/escolas");
    
    const addButton = page.getByRole("button", { name: /nova escola|adicionar|cadastrar/i });
    await expect(addButton).toBeVisible({ timeout: 10000 });
  });
});

test.describe("Class Registration Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem("sig_mock_session", "true");
    });
  });

  test("should display classes list page", async ({ page }) => {
    await page.goto("/turmas");
    await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 10000 });
  });

  test("should have class registration form accessible", async ({ page }) => {
    await page.goto("/turmas");
    
    const addButton = page.getByRole("button", { name: /nova turma|adicionar|cadastrar/i });
    await expect(addButton).toBeVisible({ timeout: 10000 });
  });
});
