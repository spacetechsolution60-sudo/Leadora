import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";
const handlers = toNextJsHandler(auth);

function unavailable() {
  return Response.json(
    { message: "Authentication is not configured. Add DATABASE_URL and BETTER_AUTH_SECRET to the service environment." },
    { status: 503 },
  );
}

function isConfigured() {
  return Boolean(process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("YOUR_PASSWORD"));
}

export async function GET(request: Request) {
  if (!isConfigured()) return unavailable();
  try {
    return await handlers.GET(request);
  } catch (err) {
    console.error("Auth GET error:", err);
    return Response.json(
      { message: err instanceof Error ? err.message : "Authentication service error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!isConfigured()) return unavailable();
  try {
    return await handlers.POST(request);
  } catch (err) {
    console.error("Auth POST error:", err);
    return Response.json(
      { message: err instanceof Error ? err.message : "Authentication service error" },
      { status: 500 },
    );
  }
}
