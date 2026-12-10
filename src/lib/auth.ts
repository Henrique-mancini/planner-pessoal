import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { sendPasswordResetEmail } from "@/lib/email";
import {
  getAuthBaseUrl,
  getAuthSecret,
  getGoogleOAuthConfig,
} from "@/lib/env";

function createAuth() {
  const db = getDb();
  const googleOAuth = getGoogleOAuthConfig();

  return betterAuth({
    appName: "Meu planner",
    baseURL: getAuthBaseUrl(),
    secret: getAuthSecret(),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
      autoSignIn: true,
      async sendResetPassword({ user, url }) {
        await sendPasswordResetEmail({
          to: user.email,
          userName: user.name,
          resetUrl: url,
        });
      },
    },
    ...(googleOAuth
      ? {
          socialProviders: {
            google: {
              clientId: googleOAuth.clientId,
              clientSecret: googleOAuth.clientSecret,
            },
          },
        }
      : {}),
    databaseHooks: {
      user: {
        create: {
          after: async (createdUser) => {
            await db
              .insert(schema.userSettings)
              .values({ userId: createdUser.id })
              .onConflictDoNothing();
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

export type AuthInstance = ReturnType<typeof createAuth>;
export type AuthSession = AuthInstance["$Infer"]["Session"];

const globalForAuth = globalThis as unknown as {
  __plannerAuth?: AuthInstance;
};

export function getAuth(): AuthInstance {
  if (!globalForAuth.__plannerAuth) {
    globalForAuth.__plannerAuth = createAuth();
  }

  return globalForAuth.__plannerAuth;
}
