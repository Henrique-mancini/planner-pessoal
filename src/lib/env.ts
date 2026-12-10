type RequiredEnvKey = "DATABASE_URL" | "DIRECT_URL" | "BETTER_AUTH_SECRET";

function readRequiredEnv(name: RequiredEnvKey): string {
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

export function getAuthSecret(): string {
  return readRequiredEnv("BETTER_AUTH_SECRET");
}

export function getAuthBaseUrl(): string {
  const explicit = process.env.BETTER_AUTH_URL?.trim();
  if (explicit) return explicit;

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl}`;

  return "http://localhost:3000";
}

export function getEmailConfig(): { apiKey: string | null; from: string } {
  return {
    apiKey: process.env.RESEND_API_KEY?.trim() || null,
    from:
      process.env.EMAIL_FROM?.trim() || "Meu planner <onboarding@resend.dev>",
  };
}

export function getGoogleOAuthConfig(): {
  clientId: string;
  clientSecret: string;
} | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    return null;
  }

  return { clientId, clientSecret };
}

export function isGoogleAuthEnabled(): boolean {
  return getGoogleOAuthConfig() !== null;
}
