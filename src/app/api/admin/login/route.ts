import { checkPassword, passwordConfigured, startSession } from "@/lib/server/auth";

export async function POST(request: Request) {
  const { password } = await request.json().catch(() => ({ password: "" }));
  if (!passwordConfigured()) return Response.json({ error: "Set ADMIN_PASSWORD in Vercel to turn on the dashboard." }, { status: 503 });
  if (!checkPassword(String(password ?? ""))) return Response.json({ error: "Wrong password." }, { status: 401 });
  await startSession();
  return Response.json({ ok: true });
}
