const origin = process.env.PALACE_API_URL ?? "http://127.0.0.1:8081";

/** Photos staff uploaded, served from the Palace API's photo store. Names are random and files never change. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/.test(name)) return new Response("Not found", { status: 404 });
  const photo = await fetch(`${origin}/media/${name}`, { cache: "no-store" }).catch(() => null);
  if (!photo?.ok || !photo.body) return new Response("Not found", { status: photo ? 404 : 503 });
  return new Response(photo.body, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
