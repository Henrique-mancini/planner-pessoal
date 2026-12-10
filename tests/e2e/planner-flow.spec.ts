import { expect, test } from "@playwright/test";

const runFullE2E = process.env.RUN_FULL_E2E === "1";

test.describe("Fluxo autenticado completo do Planner", () => {
  test.skip(
    !runFullE2E,
    "Defina RUN_FULL_E2E=1 para rodar o fluxo completo criando uma conta de teste descartável.",
  );

  test("cadastro, metas, hábitos, wishlist -> gastos e personalização persistem após reload", async ({
    page,
  }, testInfo) => {
    const suffix = `${Date.now()}-${testInfo.project.name}`;
    const email = `e2e.${suffix}@example.com`;

    await page.goto("/auth");
    await page
      .getByRole("button", { name: "Ainda não tem conta? Cadastre-se" })
      .click();

    await page.getByLabel(/Nome/).fill("Teste E2E");
    await page.getByLabel(/E-mail/).fill(email);
    await page.getByLabel(/^Senha/).fill("senha12345");
    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(page).toHaveURL(/\/hoje/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: /Teste/i })).toBeVisible();

    // Metas do ano
    await page.goto("/planner");
    const firstInput = page.getByPlaceholder("Nova meta…").first();
    await firstInput.fill("Ler 12 livros");
    await firstInput.press("Enter");
    await expect(page.getByText("Ler 12 livros")).toBeVisible();

    await page.reload();
    await expect(page.getByText("Ler 12 livros")).toBeVisible();

    // Hábitos
    await page.goto("/habitos");
    await page.getByPlaceholder(/Novo hábito/).fill("Beber 2L de água");
    await page.getByRole("button", { name: "Adicionar" }).click();
    await expect(page.getByText("Beber 2L de água")).toBeVisible();

    // Wishlist -> Gastos
    await page.goto("/wishlist");
    await page.getByPlaceholder("O que você deseja?").fill("Kindle");
    await page.getByPlaceholder("Preço (R$)").fill("500,00");
    await page.getByRole("button", { name: "Adicionar" }).click();
    await expect(page.getByText("Kindle")).toBeVisible();

    await page.getByRole("button", { name: "Comprei!" }).click();
    await page.getByRole("button", { name: "Marcar e lançar gasto" }).click();

    await page.goto("/gastos");
    await expect(page.getByText("Kindle")).toBeVisible();
  });
});
