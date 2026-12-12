import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { LoginForm } from "@/components/auth/LoginForm";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage(props: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const searchParams = await props.searchParams;
  const error = searchParams?.error;
  const message = searchParams?.message;

  if (!error && process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("YOUR_PASSWORD")) {
    let hasSession = false;
    try {
      const session = await auth.api.getSession({ headers: await headers() });
      hasSession = Boolean(session?.user);
    } catch {
      // Allow login page to render even if DB is unreachable
    }
    if (hasSession) redirect("/");
  }

  return (
    <div className="glass-auth-bg relative flex min-h-screen w-full items-center justify-center overflow-hidden p-4">
      {/* Ambient Glowing Orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-purple-500/25 blur-3xl" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/25 bg-white/10 shadow-lg backdrop-blur-xl">
            <Logo showText={false} className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Welcome to Leadora</h1>
          <p className="mt-1.5 text-sm text-blue-100/80">
            Unified CRM, ERP, Invoicing & Operations Portal
          </p>
        </div>

        <div className="rounded-3xl border border-white/20 bg-white/12 p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.35)] backdrop-blur-2xl">
          <LoginForm initialError={error} message={message} />
        </div>
      </div>
    </div>
  );
}
