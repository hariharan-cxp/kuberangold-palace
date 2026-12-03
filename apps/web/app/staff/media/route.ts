import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { staffSessionCookie } from "@/lib/api/palace-api";
import { downloadPhoto, maxBytes, PhotoError, photoKinds, processPhoto, type PhotoKind } from "@/lib/staff/media";

const origin = process.env.PALACE_API_URL ?? "http://127.0.0.1:8081";
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/**
 * Staff photo upload for the image picker: a file (multipart, field "file") or a pasted link (JSON {url}), with the photo
 * kind (product, banner or category). Answers {url} with the stored photo's /media address, or {error} in plain words.
 */
export async function POST(req: Request) {
  const token = (await cookies()).get(staffSessionCookie)?.value;
  if (!token) return fail("Your staff session has ended. Sign in again.", 401);
  let input: Buffer, kind: string;
  try {
    if ((req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) {
      if (Number(req.headers.get("content-length") ?? 0) > maxBytes + 64 * 1024) return fail("That photo is larger than 10 MB.");
      const form = await req.formData();
      const file = form.get("file");
      kind = String(form.get("kind") ?? "");
      if (!(file instanceof File)) return fail("Choose a photo to upload.");
      if (file.size > maxBytes) return fail("That photo is larger than 10 MB.");
      input = Buffer.from(await file.arrayBuffer());
    } else {
      const body = await req.json().catch(() => ({}));
      kind = String(body.kind ?? "");
      input = await downloadPhoto(String(body.url ?? "").trim());
    }
    if (!(kind in photoKinds)) return fail("Unknown photo kind.");
    const photo = await processPhoto(input, kind as PhotoKind);
    const stored = await fetch(origin + "/catalog/staff/media", {
      method: "POST", headers: { "Content-Type": "image/webp", Authorization: "Bearer " + token }, body: new Uint8Array(photo), cache: "no-store",
    }).catch(() => null);
    if (!stored) return fail("The Palace service is unavailable. Try again shortly.", 503);
    if (stored.status === 401) return fail("Your staff session has ended. Sign in again.", 401);
    if (stored.status === 403) return fail("You don't have permission to change the catalog.", 403);
    if (!stored.ok) return fail("The photo couldn't be saved. Try again.", 502);
    return NextResponse.json(await stored.json());
  } catch (error) {
    if (error instanceof PhotoError) return fail(error.message);
    return fail("The photo couldn't be processed. Try another one.", 500);
  }
}
