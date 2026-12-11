import { isAdmin, unauthorized } from "@/lib/server/auth";
import { uploadImage } from "@/lib/server/db";

const MAX = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a photo to upload." }, { status: 400 });
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return Response.json({ error: "Use a JPG, PNG, WebP or AVIF photo." }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: "Photo is over 5 MB. Please use a smaller one." }, { status: 400 });
  try {
    return Response.json({ url: await uploadImage(file) });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
