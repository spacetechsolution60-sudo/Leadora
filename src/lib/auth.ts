import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "@/lib/db";

const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;

const baseURL =
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  vercelProdUrl ||
  vercelUrl ||
  "http://localhost:3000";

const trustedOrigins = Array.from(
  new Set(
    (
      process.env.BETTER_AUTH_TRUSTED_ORIGINS ||
      [
        "http://localhost:3000",
        "https://*.vercel.app",
        process.env.NEXT_PUBLIC_APP_URL,
        process.env.BETTER_AUTH_URL,
        vercelUrl,
        vercelProdUrl,
      ]
        .filter(Boolean)
        .join(",")
    )
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  ),
);

export const auth = betterAuth({
  database: pool,
  secret: process.env.BETTER_AUTH_SECRET || "local-development-only-secret-change-before-deploy",
  baseURL,
  trustedOrigins,
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes local signed cookie cache -> eliminates session DB round-trips
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
  },
  plugins: [nextCookies()],
});
