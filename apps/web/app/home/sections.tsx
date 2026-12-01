import { CampaignCarousel } from "./campaign-carousel";
import { bestPicks, bestPicksMobile, collection, curated, media, trending, type Product } from "./content";
import { Rail } from "./rail";
import styles from "./home.module.css";

const categories = ["Chains", "Nosepins", "Necklaces", "Earrings", "Rings", "Bangles", "Pendants"] as const;

export function CategoryShowcase() {
  return (
    <section className={styles.categories} id="collections" aria-labelledby="category-heading">
      <div className={styles.categoryContent}>
        <h2 id="category-heading">Jewellery categories</h2>
        <div className={styles.mosaic}>
          {categories.map(category => (
            <div key={category} id={category.toLowerCase()}>
              <img src={media(`${category}.jpeg`)} width={526} height={638} alt="" loading="lazy" />
              <span>{category}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

type Campaign = { title: string; subtitle: string; image: string; mobile?: string };
const madeForYou: Campaign = { title: "Made For You", subtitle: "Minimal", image: "demifine-v2.jpeg", mobile: "demifineRes-v2.jpeg" };
const yetStriking: Campaign = { title: "Yet Striking", subtitle: "Subtle", image: "palace-demi-fine-chain.webp" };

function CampaignPanel({ campaign }: { campaign: Campaign }) {
  return (
    <section className={styles.banner} id={campaign === madeForYou ? "gold-jewellery" : undefined} aria-label={campaign.title}>
      <picture>
        {campaign.mobile && <source media="(max-width: 575px)" srcSet={media(campaign.mobile)} />}
        <img src={media(campaign.image)} alt="" width={3840} height={1580} loading="lazy" />
      </picture>
      <div className={styles.bannerCopy}>
        <p>{campaign.subtitle}</p>
        <h2>{campaign.title}</h2>
        <a className={styles.cta} href={collection()}>Explore gold jewellery</a>
      </div>
    </section>
  );
}

function ProductCard({ product, isNew }: { product: Product; isNew?: boolean }) {
  const [name, image, query, price, originalPrice] = product;
  return (
    <article className={styles.product}>
      <a href={collection(query)}>
        <img src={media(image)} alt="" width={640} height={562} loading="lazy" />
        {isNew && <span className={styles.newBadge}>New</span>}
        <h3>{name}</h3>
        <p>{price} {originalPrice && <del>{originalPrice}</del>}</p>
      </a>
    </article>
  );
}

function ProductRail({ label, title, subtitle, products, mobile, isNew }: {
  label: string; title: string; subtitle?: string; products: readonly Product[];
  mobile?: readonly Product[]; isNew?: boolean;
}) {
  return (
    <section className={styles.section} aria-label={title}>
      <SectionHeading label={label} title={title} subtitle={subtitle} />
      {mobile && <div className={styles.mobileRail}>
        <Rail label="products">{mobile.map((product, index) => <ProductCard key={index} product={product} />)}</Rail>
      </div>}
      <div className={mobile ? styles.desktopRail : undefined}>
        <Rail label="products">{products.map((product, index) => <ProductCard key={index} product={product} isNew={isNew} />)}</Rail>
      </div>
    </section>
  );
}

function SectionHeading({ label, title, subtitle }: {label?: string; title: string; subtitle?: string}) {
  return <header className={styles.sectionHeading}>
    {label && <p>{label}</p>}
    <h2>{title}</h2>
    {subtitle && <p>{subtitle}</p>}
  </header>;
}

type Tile = readonly [title: string, image: string, query?: string, mobile?: string];
const gifts: readonly Tile[] = [
  ["Women", "perfect-women.jpeg", "Gold", "perfect-womenRes.jpeg"],
  ["Men", "perfect-men.jpeg", "Gold", "perfect-menRes.jpeg"],
  ["Kids", "perfect-kids.jpeg", "", "perfect-kidsRes.jpeg"],
];
const silver: readonly Tile[] = [
  ["Pendant With Chain", "loveofsilver1.jpeg", "Necklaces", "loveofsilverRes1.jpeg"],
  ["Discover Rings", "loveofsilver2.jpeg", "Rings", "loveofsilverRes2.jpeg"],
];
const savings: readonly Tile[] = [
  ["Gift Card", "futuresavings-1.jpeg"],
  ["Save Small. Celebrate Big.", "futuresavings-2.jpeg"],
  ["A smart way to save.", "futuresavings-3.jpeg"],
  ["Your bright future begins with the right choice.", "futuresavings-4.jpeg"],
];

function EditorialTile({ tile, caption }: { tile: Tile; caption?: boolean }) {
  const [title, image, query, mobile] = tile;
  const content = <>
    <picture>
      {mobile && <source media="(max-width: 575px)" srcSet={media(mobile)} />}
      <img src={media(image)} alt={caption ? "" : title} loading="lazy" width={640} height={640} />
    </picture>
    {caption && <span>{title}</span>}
  </>;
  return query === undefined ? <div className={styles.tile}>{content}</div>
    : <a className={styles.tile} href={collection(query)}>{content}</a>;
}

function EditorialCollections({ label, title, subtitle, tiles, carousel, caption, className, id }: {
  label?: string; title: string; subtitle?: string; tiles: readonly Tile[]; carousel?: boolean; caption?: boolean; className?: string; id?: string;
}) {
  const items = tiles.map(tile => <EditorialTile key={tile[0]} tile={tile} caption={caption} />);
  return <section className={className ? `${styles.section} ${className}` : styles.section} id={id} aria-label={title}>
    <SectionHeading title={title} label={label} subtitle={subtitle} />
    {carousel ? <Rail label="collections">{items}</Rail> : <div className={styles.tiles}>{items}</div>}
  </section>;
}

export function HomeSections() {
  return (
    <>
      <CategoryShowcase />
      <CampaignPanel campaign={madeForYou} />
      <ProductRail label="TRENDING NOW" title="What's Catching The Light"
        subtitle="It's one season with so many reasons to give" products={trending} />
      <section className={styles.featured} aria-label="Featured campaigns">
        <div><p>Go Ahead</p><h2>Take The Spotlight</h2><a className={styles.cta} href={collection()}>View Our Collection</a></div>
        <div><p>Because Some Moments</p><h2>Deserve Diamonds</h2><a className={styles.cta} href={collection()}>Explore Now</a></div>
      </section>
      <EditorialCollections title="Find the Perfect Present" subtitle="It's One Season With So Many Reasons To Give" tiles={gifts} className={styles.gifts} caption />
      <CampaignPanel campaign={yetStriking} />
      <ProductRail label="BEST PICKS UNDER ₹25K" title="Effortless Luxury, Accessible Always." products={bestPicks} mobile={bestPicksMobile} />
      <CampaignCarousel />
      <section className={styles.mobileFeature} aria-label="Try First">
        <img src={media("tryon-bg-v1.avif")} alt="" width={640} height={800} loading="lazy" />
        <div><h2>Try First</h2><p>Fall In Love Later</p></div>
      </section>
      <EditorialCollections title="For The Love Of Silver" tiles={silver} className={styles.silver} id="silver-jewellery" />
      <ProductRail label="CURATED FOR YOU" title="Hand-Picked, Just For Today." products={curated} isNew />
      <section className={styles.custom} aria-label="Product Customization">
        <img src={media("Star-1.png")} width={28} height={28} alt="" loading="lazy" />
        <p>Every Detail, Every Curve,</p>
        <h2>Every Sparkle - Custom-Crafted</h2>
        <p>To Celebrate Your Individuality</p>
      </section>
      <section className={styles.occasion} id="occasion-title">
        <SectionHeading title="What's the Occasion ?" subtitle="What Are We Celebrating Today?" />
        <div className={styles.occasionLinks}>
          {[["Anniversary", "♥"], ["Birthdays", "✧"], ["Festive", "❀"]].map(([name, symbol]) => (
            <a key={name} href={collection("Gold")}><span aria-hidden="true">{symbol}</span>{name}</a>
          ))}
        </div>
      </section>
      <EditorialCollections label="INVEST & SAVE" title="For Your Future Savings" subtitle="Smart Choices For Lasting Value That Grows With You" tiles={savings} className={styles.savings} carousel />
      <section className={styles.mobileFeature} aria-label="Digi Gold">
        <img src={media("Invest-save.AVIF")} alt="" width={640} height={800} loading="lazy" />
        <div><p>INVEST &amp; SAVE</p><h2>Digi Gold</h2><p>Smart Choices For Lasting Value.</p></div>
      </section>
      <section className={styles.about} id="about-palace">
        <h2>About Kuberangold Palace</h2>
        <p>Explore our gold and silver jewellery collections.</p>
        <a href={collection()}>Browse jewellery</a>
      </section>
    </>
  );
}
