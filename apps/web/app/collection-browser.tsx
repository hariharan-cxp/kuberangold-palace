"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const categories = [
  { name: "Chains", photo: "jos/categories/chains.avif" },
  { name: "Nosepins", photo: "jos/categories/nosepins.avif" },
  { name: "Necklaces", photo: "jos/categories/necklaces.avif" },
  { name: "Earrings", photo: "jos/categories/earrings.avif" },
  { name: "Rings", photo: "jos/categories/rings.avif" },
  { name: "Bangles", photo: "jos/categories/bangles.avif" },
  { name: "Pendants", photo: "jos/categories/pendants.avif" },
] as const;

const pieces = [
  { name: "Chain preview", category: "Chains", metal: "Gold", photo: "jos/categories/chains.avif" },
  { name: "Nosepin preview", category: "Nosepins", metal: "Gold", photo: "jos/categories/nosepins.avif" },
  { name: "Necklace preview", category: "Necklaces", metal: "Gold", photo: "jos/categories/necklaces.avif" },
  { name: "Polished gold band", category: "Rings", metal: "Gold", photo: "gold-band.jpg" },
  { name: "Lotus stud earrings", category: "Earrings", metal: "Gold", photo: "gold-lotus-studs.jpg" },
  { name: "Teardrop pendant", category: "Pendants", metal: "Gold", photo: "gold-teardrop-pendant.jpg" },
  { name: "Classic polished bangle", category: "Bangles", metal: "Gold", photo: "gold-plain-bangle.jpg" },
  { name: "Hammered silver band", category: "Rings", metal: "Silver", photo: "silver-hammered-band.jpg" },
  { name: "Crescent stud earrings", category: "Earrings", metal: "Silver", photo: "silver-crescent-studs.jpg" },
  { name: "North Star pendant", category: "Pendants", metal: "Silver", photo: "silver-star-pendant.jpg" },
  { name: "Oval-link bracelet", category: "Bracelets", metal: "Silver", photo: "silver-link-bracelet.jpg" },
] as const;

type Piece = (typeof pieces)[number];

const edits = [
  { name: "Everyday", photo: "gold-band.jpg", items: ["gold-band.jpg", "silver-hammered-band.jpg", "gold-lotus-studs.jpg", "silver-crescent-studs.jpg"] },
  { name: "Celebrations", photo: "gold-plain-bangle.jpg", items: ["gold-plain-bangle.jpg", "gold-teardrop-pendant.jpg", "gold-lotus-studs.jpg"] },
  { name: "Gifting", photo: "silver-star-pendant.jpg", items: ["silver-star-pendant.jpg", "silver-link-bracelet.jpg", "gold-teardrop-pendant.jpg"] },
] as const;

const historyKey = "palace.recently-viewed.v1";

function PieceGrid({ items, onView }: { items: readonly Piece[]; onView: (piece: Piece) => void }) {
  return (
    <ul className="piece-grid">
      {items.map(piece => (
        <li key={piece.photo}>
          <button type="button" className="piece-button" onClick={() => onView(piece)} aria-label={`Preview ${piece.name}`}>
            <Image src={`/palace/${piece.photo}`} alt="" width={420} height={340} sizes="(max-width: 700px) 48vw, 24vw" />
            <span className="piece-copy">
              <span className="piece-meta">{piece.metal} · {piece.category}</span>
              <strong>{piece.name}</strong>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function ProductPreview({ piece, onClose }: { piece: Piece; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { node?.close(); };
  }, []);
  return (
    <dialog ref={dialog} className="piece-preview" aria-labelledby="piece-preview-title"
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <button className="piece-preview-close" type="button" onClick={onClose} autoFocus aria-label="Close preview">×</button>
      <Image src={`/palace/${piece.photo}`} alt={piece.name} width={640} height={480} sizes="(max-width: 600px) 90vw, 550px" />
      <div className="piece-preview-copy">
        <p className="eyebrow">{piece.metal} · {piece.category}</p>
        <h2 id="piece-preview-title">{piece.name}</h2>
      </div>
    </dialog>
  );
}

export function CollectionBrowser({ query, showEditorial = false }: { query: string; showEditorial?: boolean }) {
  const [search, setSearch] = useState(query);
  const [category, setCategory] = useState<string>();
  const [metal, setMetal] = useState("All metals");
  const [occasion, setOccasion] = useState<(typeof edits)[number]>();
  const [recent, setRecent] = useState<Piece[]>([]);
  const [selected, setSelected] = useState<Piece>();
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(historyKey) ?? "[]");
      if (Array.isArray(saved)) setRecent(
        saved.slice(0, 4).flatMap(photo => pieces.filter(piece => piece.photo === photo)),
      );
    } catch { /* Browsing works without local storage. */ }
  }, []);

  function viewPiece(piece: Piece) {
    setSelected(piece);
    const next = [piece, ...recent.filter(entry => entry.photo !== piece.photo)].slice(0, 4);
    setRecent(next);
    try { localStorage.setItem(historyKey, JSON.stringify(next.map(entry => entry.photo))); }
    catch { /* Keep the current session's history. */ }
  }

  const visible = pieces.filter(piece =>
    (!search || [piece.name, piece.category, piece.metal].join(" ").toLowerCase().includes(search.toLowerCase())) &&
    (!category || piece.category === category) &&
    (metal === "All metals" || piece.metal === metal) &&
    (!occasion || occasion.items.some(photo => photo === piece.photo)),
  );

  function resetCollection() {
    setSearch("");
    setCategory(undefined);
    setOccasion(undefined);
    setMetal("All metals");
  }

  return (
    <>
      <section className="palace-categories" id="collections" aria-labelledby="category-title">
        <h2 id="category-title">Discover jewellery by category</h2>
        <div className="category-grid" aria-label="Jewellery categories">
          {categories.map(({ name, photo }) => (
            <a key={name} href="#collection" aria-current={category === name ? "true" : undefined} onClick={() => {
              resetCollection();
              setCategory(name);
            }}>
              <Image src={`/palace/${photo}`} alt="" width={220} height={180} sizes="(max-width: 700px) 40vw, 16vw" />
              <span>{name}</span>
            </a>
          ))}
        </div>
      </section>
      {showEditorial && (
        <section className="reference-editorial" aria-labelledby="minimal-title">
          <Image src="/palace/jos/demi-fine.avif" alt="Rose gold necklace with a diamond and blue enamel pendant" fill sizes="100vw" />
          <div className="reference-editorial-copy">
            <h2 id="minimal-title">Minimal</h2>
            <p>Made for you</p>
            <a href="/collections?q=Pendants#collection">Explore pendants</a>
          </div>
        </section>
      )}

    <div className="page-width">
      {recent.length > 0 && (
        <section className="palace-collection recent-collection" aria-labelledby="recent-title">
          <h2 id="recent-title">Recently viewed</h2>
          <PieceGrid items={recent} onView={viewPiece} />
        </section>
      )}
      <section className="palace-collection" id="collection" aria-labelledby="collection-title">
        <div className="collection-heading">
          <div>
            <p className="eyebrow">Collection preview</p>
            <h2 id="collection-title">{occasion?.name ?? category ?? (search ? `Results for “${search}”` : "The Palace collection")}</h2>
          </div>
          <div className="metal-filters" role="group" aria-label="Filter by metal">
            {["All metals", "Gold", "Silver"].map(value => (
              <button key={value} type="button" aria-pressed={metal === value} onClick={() => setMetal(value)}>{value}</button>
            ))}
            {(category || occasion || search) && <button type="button" onClick={resetCollection}>Clear filters</button>}
          </div>
        </div>
        {visible.length ? <PieceGrid items={visible} onView={viewPiece} /> : <p role="status">No previews match these filters.</p>}
      </section>
      <section className="palace-collection" aria-labelledby="trending-title">
        <p className="eyebrow">Curated by Palace</p>
        <h2 id="trending-title">The trending edit</h2>
        <PieceGrid items={[pieces[4], pieces[6], pieces[9], pieces[10]]} onView={viewPiece} />
      </section>
      <section className="palace-collection" aria-labelledby="occasion-title">
        <h2 id="occasion-title">Shop by occasion</h2>
        <div className="occasion-grid">
          {edits.map(edit => (
            <a key={edit.name} href="#collection" onClick={() => { resetCollection(); setOccasion(edit); }}>
              <Image src={`/palace/${edit.photo}`} alt="" width={420} height={300} sizes="(max-width: 700px) 90vw, 33vw" />
              <strong>{edit.name} <span aria-hidden="true">→</span></strong>
            </a>
          ))}
        </div>
      </section>
      <section className="palace-collection" aria-labelledby="arrivals-title">
        <p className="eyebrow">Collection preview</p>
        <h2 id="arrivals-title">New arrivals preview</h2>
        <PieceGrid items={[pieces[7], pieces[5], pieces[8], pieces[3]]} onView={viewPiece} />
      </section>
      <section className="palace-edit" aria-labelledby="silver-title">
        <Image src="/palace/silver-link-bracelet.jpg" alt="Oval-link silver bracelet" width={720} height={540} sizes="(max-width: 700px) 90vw, 48vw" />
        <div>
          <h2 id="silver-title">The silver edit</h2>
          <p>Discover silver bands, crescent studs, pendants and bracelets.</p>
          <a className="palace-text-link" href="#collection" onClick={() => { resetCollection(); setMetal("Silver"); }}>Explore silver <span aria-hidden="true">→</span></a>
        </div>
      </section>
      {selected && <ProductPreview piece={selected} onClose={() => setSelected(undefined)} />}
    </div>
    </>
  );
}
