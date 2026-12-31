import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { createPool } from "mysql2/promise";

const dbHost = (process.env.DB_HOST || "localhost").trim().replace(/^['"]|['"]$/g, "");
const dbPort = Number(process.env.DB_PORT || 3307);
const dbUser = (process.env.DB_USERNAME || "ritmoduo_user").trim().replace(/^['"]|['"]$/g, "");
const dbPassword = (process.env.DB_PASSWORD || "ritmoduo_password").trim().replace(/^['"]|['"]$/g, "");
const dbName = (process.env.DB_DATABASE || "ritmoduo").trim().replace(/^['"]|['"]$/g, "");
const useTls = dbHost.includes("tidbcloud.com") || process.env.DB_SSL === "true";

const pool = createPool({
  host: dbHost,
  port: dbPort,
  user: dbUser,
  password: dbPassword,
  database: dbName,
  timezone: "Z",
  waitForConnections: true,
  connectionLimit: 5,
  ssl: useTls
    ? {
        minVersion: "TLSv1.2",
        rejectUnauthorized: true,
      }
    : undefined,
});

const socialProviders = {
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          prompt: "select_account" as const,
        },
      }
    : {}),
  ...(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET
    ? {
        microsoft: {
          clientId: process.env.MICROSOFT_CLIENT_ID,
          clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
          tenantId: process.env.MICROSOFT_TENANT_ID || "common",
          prompt: "select_account" as const,
        },
      }
    : {}),
  ...(process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET
    ? {
        apple: {
          clientId: process.env.APPLE_CLIENT_ID,
          clientSecret: process.env.APPLE_CLIENT_SECRET,
          ...(process.env.APPLE_APP_BUNDLE_IDENTIFIER
            ? { appBundleIdentifier: process.env.APPLE_APP_BUNDLE_IDENTIFIER }
            : {}),
        },
      }
    : {}),
};

export const auth = betterAuth({
  database: pool,
  secret:
    process.env.BETTER_AUTH_SECRET ||
    "ritmoduo-better-auth-dev-secret-min-32-chars",
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  socialProviders,
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  trustedOrigins: [
    "http://localhost:3000",
    "https://ritmoduo.vercel.app",
    "https://*.vercel.app",
    "https://appleid.apple.com",
  ],
  plugins: [nextCookies()],
});
