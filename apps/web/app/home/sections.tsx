import Link from "next/link";
import { Icon, type IconName } from "../storefront/icons";
import { ProductCard } from "../storefront/product-card";
import { categories, heritage, metals, stock, storyBanner, toCard, underBudget } from "../storefront/stock";
import { Rail } from "./rail";

function Heading({ id, eyebrow, title, text }: { id: string; eyebrow?: string; title: string; text?: string }) {
  return (
    <header className="sf-heading">
      {eyebrow && <p className="sf-eyebrow">{eyebrow}</p>}
      <h2 id={id}>{title}</h2>
      {text && <p>{text}</p>}
    </header>
  );
}

export function CategoryCircles() {
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-cat-title">
      <Heading id="sf-cat-title" title="Shop by Category" text="Find the piece you are looking for." />
      <ul className="sf-circles">
        {categories.map((category) => (
          <li key={category.slug}>
            <Link href={`/shop?category=${category.slug}`}>
              <span className="sf-circle"><img src={stock(category.image)} alt="" loading="lazy" /></span>
              <span>{category.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MetalTiles() {
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-metal-title">
      <Heading id="sf-metal-title" eyebrow="Collections" title="Shop by Metal" />
      <div className="sf-tiles">
        {metals.map((metal) => (
          <Link key={metal.name} href={metal.href} className="sf-tile">
            <img src={stock(metal.image)} alt="" loading="lazy" />
            <span className="sf-tile-copy"><strong>{metal.name}</strong><span>{metal.text}</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function StoryBanner() {
  return (
    <section className="sf-story" aria-labelledby="sf-story-title">
      <img src={stock(storyBanner.image)} alt={storyBanner.alt} loading="lazy" />
      <div className="sf-story-copy">
        <p className="sf-eyebrow">The Heritage Edit</p>
        <h2 id="sf-story-title">Craft that carries a story</h2>
        <p>Collar, fringe and link necklaces that draw on temple-jewellery traditions, finished for today.</p>
        <Link href="/shop?category=necklaces" className="sf-button">Shop necklaces</Link>
      </div>
    </section>
  );
}

export function BudgetRail() {
  return (
    <section className="sf-section sf-section--tint" aria-labelledby="sf-budget-title">
      <div className="sf-width">
        <Heading id="sf-budget-title" eyebrow="Gifts within reach" title="Under ₹25,000" text="Fine jewellery to give, or to keep." />
        <Rail label="jewellery under ₹25,000">
          {underBudget.map((item) => <ProductCard key={item.image} product={toCard(item)} />)}
        </Rail>
        <div className="sf-center"><Link href="/shop?price=15000-30000" className="sf-button sf-button--outline">Shop by price</Link></div>
      </div>
    </section>
  );
}

export function HeritageGrid() {
  return (
    <section className="sf-section sf-width" aria-labelledby="sf-heritage-title">
      <Heading id="sf-heritage-title" eyebrow="Statement pieces" title="Heirlooms in the Making" text="Pieces to wear on the big days and pass on after." />
      <div className="sf-grid sf-grid--6">
        {heritage.map((item) => <ProductCard key={item.image} product={toCard(item)} />)}
      </div>
    </section>
  );
}

const occasions: readonly [IconName, string, string, string][] = [
  ["gem", "Wedding", "Bridal sets, bangles and rings", "/shop?metal=gold"],
  ["heart", "Anniversary", "Solitaires and diamond pendants", "/shop?category=rings"],
  ["gift", "Birthday", "Everyday earrings and chains", "/shop?category=earrings"],
  ["certificate", "Festive", "Traditional gold for every celebration", "/shop?category=bangles"],
];

export function Gifting() {
  return (
    <section className="sf-section sf-width" id="gifting" aria-labelledby="sf-gift-title">
      <Heading id="sf-gift-title" eyebrow="Gifting" title="What Are We Celebrating?" />
      <ul className="sf-occasions">
        {occasions.map(([icon, name, text, href]) => (
          <li key={name}>
            <Link href={href}>
              <Icon name={icon} size={34} />
              <strong>{name}</strong>
              <span>{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const faqs = [
  ["How do I sign in to Kuberangold Palace?", "Use your mobile number. We send a one-time code to verify it, so there is no password to remember."],
  ["Can I pay with my KuberanGold INR Wallet?", "If your Palace account is linked to a KuberanGold account with the same verified mobile number, you will be able to use available wallet funds for eligible purchases once wallet payment is ready. Everyone else pays through our secure payment gateway."],
  ["How do I find the right ring size?", "Each ring lists the sizes it is made in. Choose your size on the product page to see its exact price, weight and availability."],
  ["How is the price of a piece worked out?", "Product pages show the price for each size. Where available, open the price breakdown to see metal, making, stone and tax charges."],
] as const;

export function AboutAndFaq() {
  return (
    <section className="sf-section sf-width sf-about" aria-labelledby="sf-about-title">
      <div>
        <h2 id="sf-about-title">Buy Gold and Silver Jewellery Online at Kuberangold Palace</h2>
        <p>Kuberangold Palace brings gold, diamond and silver jewellery to your door. Browse rings, earrings, necklaces, chains, pendants and bangles, compare sizes and prices on every product, and sign in with your mobile number to keep track of what you love.</p>
      </div>
      <div>
        <h2 className="sf-faq-title">Frequently Asked Questions</h2>
        {faqs.map(([question, answer]) => (
          <details key={question} className="sf-faq">
            <summary>{question}<Icon name="chevronDown" size={18} /></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
