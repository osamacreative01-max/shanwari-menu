import { checkPassword, passwordConfigured, startSession } from "@/lib/server/auth";
import { clerkEnabled } from "@/lib/clerk";

export async function POST(request: Request) {
  if (clerkEnabled) return Response.json({ error: "Sign in with your account." }, { status: 410 });
  const { password } = await request.json().catch(() => ({ password: "" }));
  if (!passwordConfigured()) return Response.json({ error: "Set ADMIN_PASSWORD in Vercel to turn on the dashboard." }, { status: 503 });
  if (!checkPassword(String(password ?? ""))) return Response.json({ error: "Wrong password." }, { status: 401 });
  await startSession();
  return Response.json({ ok: true });
}
