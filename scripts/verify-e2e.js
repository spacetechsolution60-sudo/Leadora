require("dotenv").config({ path: ".env.local" });

async function testAll() {
  const signInRes = await fetch("http://localhost:3000/api/auth/sign-in/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Origin": "http://localhost:3000" },
    body: JSON.stringify({ email: "admin@leadora.com", password: "Password123!" })
  });
  console.log("Sign-in status:", signInRes.status);
  const cookie = signInRes.headers.get("set-cookie");
  if (!cookie) throw new Error("No session cookie returned!");

  const routes = [
    "/",
    "/invoices",
    "/invoices/new",
    "/quotations",
    "/quotations/new",
    "/products",
    "/inventory",
    "/bookings",
    "/operations",
    "/followups",
    "/settings",
    "/leads",
    "/pipeline",
    "/contacts",
    "/companies",
    "/tasks",
    "/analytics",
    "/team",
    "/admin",
    "/admin/users",
    "/admin/workspaces",
    "/admin/audit"
  ];

  for (const r of routes) {
    const start = Date.now();
    const res = await fetch("http://localhost:3000" + r, { headers: { Cookie: cookie } });
    const ms = Date.now() - start;
    console.log(r.padEnd(25), "=>", res.status, `(${ms}ms)`);
    if (res.status !== 200) throw new Error("Failed route " + r + " with status " + res.status);
  }
  console.log("✅ ALL 22 ROUTES PASSED 200 OK ON CLEAN SUPABASE!");
}

testAll().catch((e) => {
  console.error("❌ E2E test failed:", e);
  process.exit(1);
});
