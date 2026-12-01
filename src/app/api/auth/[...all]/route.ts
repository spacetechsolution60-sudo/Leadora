import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";
const handlers = toNextJsHandler(auth);

function unavailable() {
	return Response.json({ message: "Authentication is not configured. Add DATABASE_URL and BETTER_AUTH_SECRET to the service environment." }, { status: 503 });
}

export async function GET(request: Request) {
	if (!process.env.DATABASE_URL) return unavailable();
	return handlers.GET(request);
}

export async function POST(request: Request) {
	if (!process.env.DATABASE_URL) return unavailable();
	return handlers.POST(request);
}