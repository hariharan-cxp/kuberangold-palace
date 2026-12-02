import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";

export const metadata = { title: "Photo credits" };

type Credit = { file: string; title: string; author: string; license: string; source: string };

export default async function PhotoCreditsPage() {
  const credits: Credit[] = await readFile(path.join(process.cwd(), "public/images/storefront/credits.json"), "utf8")
    .then((text) => JSON.parse(text), () => []);
  return <main className="sf-main sf-width sf-credits">
    <nav className="sf-breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Photo credits</span>
    </nav>
    <h1>Photo credits</h1>
    <p className="sf-muted">Storefront photography is used under the licences below from Wikimedia Commons. Photos may have been resized or cropped.</p>
    <ul>
      {credits.map((credit) => <li key={credit.file}>
        <img src={"/images/storefront/" + credit.file} alt="" loading="lazy" />
        <div>
          <a href={credit.source} rel="noreferrer">{credit.title}</a>
          <span>{credit.author === "Unknown" ? "Unknown author" : credit.author} · {credit.license}</span>
        </div>
      </li>)}
    </ul>
  </main>;
}
