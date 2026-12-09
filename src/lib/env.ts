function readRequiredEnv(name: "DATABASE_URL" | "DIRECT_URL"): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(
      `Variável de ambiente "${name}" não configurada. ` +
        `Preencha-a em ".env.local" (local) ou nas Environment Variables da Vercel (produção).`,
    );
  }

  return value;
}

export function getDatabaseUrl(): string {
  return readRequiredEnv("DATABASE_URL");
}

export function getDirectDatabaseUrl(): string {
  return process.env.DIRECT_URL?.trim() || readRequiredEnv("DATABASE_URL");
}
