import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { SignupForm } from "@/components/auth/SignupForm";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SignupPage(props: { searchParams: Promise<{ error?: string; invite?: string }> }) {
  const searchParams = await props.searchParams;
  const error = searchParams?.error;
  const invitationToken = searchParams?.invite;

  if (!error && !invitationToken && process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("YOUR_PASSWORD")) {
    let hasSession = false;
    try {
      const session = await auth.api.getSession({ headers: await headers() });
      hasSession = Boolean(session?.user);
    } catch {
      // Allow signup page to render even if DB is unreachable
    }
    if (hasSession) redirect("/");
  }

  return (
    <div className="glass-auth-bg relative flex min-h-screen w-full items-center justify-center overflow-hidden p-4 py-10">
      {/* Ambient Glowing Orbs */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-indigo-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />

      <div className="relative z-10 w-full max-w-lg space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-white/10 shadow-lg backdrop-blur-xl">
            <Logo showText={false} className="h-9 w-9" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            {invitationToken ? "Join Your Team" : "Register Your Company"}
          </h1>
          <p className="mt-1.5 text-sm text-blue-100/80">
            {invitationToken
              ? "Create your employee or accounts login to access your company workspace."
              : "Launch your CRM, ERP, Invoicing, Inventory & Operations workspace in 30 seconds."}
          </p>
        </div>

        <div className="rounded-3xl border border-white/20 bg-white/12 p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.35)] backdrop-blur-2xl">
          <SignupForm invitationToken={invitationToken} initialError={error} />
        </div>
      </div>
    </div>
  );
}
