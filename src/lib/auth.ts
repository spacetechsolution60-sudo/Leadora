import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "@/lib/db";

const trustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS || ["http://localhost:3000", process.env.NEXT_PUBLIC_APP_URL].filter(Boolean).join(","))
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const auth = betterAuth({
  database: pool,
  secret: process.env.BETTER_AUTH_SECRET || "local-development-only-secret-change-before-deploy",
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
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
