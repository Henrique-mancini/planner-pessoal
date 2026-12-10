import { expect, test } from "@playwright/test";

test.describe("Autenticação, proteção de rotas e health-check", () => {
  test("GET /api/health confirma conexão com o PostgreSQL", async ({
    request,
  }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe("ok");
    expect(body.database).toBe("connected");
  });

  test("redireciona rotas protegidas para /auth quando deslogado", async ({
    page,
  }) => {
    await page.goto("/hoje");
    await expect(page).toHaveURL(/\/auth\?next=%2Fhoje/);
    await expect(
      page.getByRole("heading", { name: "Meu planner" }),
    ).toBeVisible();
  });

  test("permite alternar entre Entrar, Criar conta e Recuperar senha", async ({
    page,
  }) => {
    await page.goto("/auth");

    await expect(
      page.getByRole("heading", { name: "Bem-vinda de volta" }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Ainda não tem conta? Cadastre-se" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Crie sua conta" }),
    ).toBeVisible();
    await expect(page.getByLabel(/Nome/)).toBeVisible();

    await page.getByRole("button", { name: "Já tem conta? Entrar" }).click();
    await page.getByRole("button", { name: "Esqueci minha senha" }).click();
    await expect(
      page.getByRole("heading", { name: "Recuperar senha" }),
    ).toBeVisible();
  });

  test("/nova-senha sem token exibe aviso de link inválido", async ({
    page,
  }) => {
    await page.goto("/nova-senha");
    await expect(
      page.getByText(/Link de redefinição inválido ou expirado/i),
    ).toBeVisible();
  });
});
