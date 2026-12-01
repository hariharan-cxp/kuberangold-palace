import { CollectionBrowser } from "../collection-browser";

export default async function Collections({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";

  return (
    <main className="palace-home">
      <CollectionBrowser key={query} query={query} />
    </main>
  );
}
