import Link from "next/link";
import { SectionHeading } from "@/components/home/section-heading";
import { shopCategories, storefrontImage } from "@/content/home-merchandising";

export function CategoryShowcase() {
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-cat-title">
      <SectionHeading id="sf-cat-title" title="Shop by Category" text="Find the piece you are looking for." />
      <ul className="sf-circles">
        {shopCategories.map((category) => (
          <li key={category.slug}>
            <Link href={`/shop?category=${category.slug}`}>
              <span className="sf-circle"><img src={storefrontImage(category.image)} alt="" loading="lazy" /></span>
              <span>{category.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
