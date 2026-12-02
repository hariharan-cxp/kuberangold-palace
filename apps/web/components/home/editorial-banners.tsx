import Link from "next/link";
import { editorialBanners, storefrontImage } from "@/content/home-merchandising";

export function EditorialBanners() {
  return (
    <section className="sf-section sf-width sf-editorials" aria-label="Featured edits">
      {editorialBanners.map((banner) => (
        <Link key={banner.image} href={banner.href} className="sf-editorial">
          <img src={storefrontImage(banner.image)} alt={banner.alt} style={{ objectPosition: banner.position }} loading="lazy" />
          <span className="sf-editorial-copy">
            <span className="sf-eyebrow">{banner.eyebrow}</span>
            <strong>{banner.title}</strong>
            <span className="sf-editorial-action">{banner.action}</span>
          </span>
        </Link>
      ))}
    </section>
  );
}
