"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { PublicProduct } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format/currency";

export function ProductDetails({ product }: { product: PublicProduct }) {
  const [sku, setSku] = useState(product.variants[0]?.sku);
  const [photo, setPhoto] = useState(0);
  const variant = product.variants.find((item) => item.sku === sku);
  const specs = variant?.details;
  const media = product.details.media;
  const current = media[photo];

  return (
    <article className="sf-product">
      <div className="sf-gallery">
        {media.length > 1 && <div className="sf-thumbs" role="group" aria-label="Product photos">
          {media.map((image, index) => (
            <button key={index} type="button" aria-label={`Show photo ${index + 1}`} aria-current={index === photo} onClick={() => setPhoto(index)}>
              <img src={image.url} alt="" />
            </button>
          ))}
        </div>}
        <div className="sf-gallery-main">
          {current ? <img src={current.url} alt={current.alt} /> : <span className="sf-card-placeholder"><Icon name="gem" size={64} /></span>}
        </div>
      </div>

      <div className="sf-buy">
        <p className="sf-eyebrow">{product.details.metal} jewellery</p>
        <h1>{product.details.name}</h1>
        {variant && <p className="sf-sku">SKU {variant.sku}</p>}

        {variant && specs ? <>
          <div className="sf-price-block" aria-live="polite">
            <strong>{formatPrice(variant.price)}</strong>
            <span>Price inclusive of taxes</span>
            <span className={variant.available ? "sf-stock sf-stock--in" : "sf-stock sf-stock--out"}>
              {variant.available ? "In stock" : "Out of stock"}
            </span>
          </div>

          <fieldset className="sf-sizes">
            <legend>Select size <span>{specs.size}</span></legend>
            {product.variants.map((item) => (
              <label key={item.sku} data-unavailable={!item.available}>
                <input type="radio" name="variant" value={item.sku} checked={sku === item.sku} onChange={() => setSku(item.sku)} />
                <span>{item.details.size}</span>
              </label>
            ))}
          </fieldset>

          <div className="sf-buy-actions">
            <button type="button" className="sf-button sf-button--block" popoverTarget="sf-bag-panel" disabled={!variant.available}>
              <Icon name="bag" size={20} />{variant.available ? "Add to bag" : "Out of stock"}
            </button>
            <button type="button" className="sf-button sf-button--outline sf-button--square" popoverTarget="sf-wishlist-panel" aria-label="Add to wishlist">
              <Icon name="heart" size={20} />
            </button>
          </div>

          <div className="sf-delivery">
            <p><Icon name="pin" size={18} /><strong>Check delivery</strong></p>
            <p className="sf-muted">PIN code delivery checks arrive with Palace checkout.</p>
          </div>

          <details className="sf-accordion" open>
            <summary>Product details<Icon name="chevronDown" size={18} /></summary>
            {product.details.description && <p>{product.details.description}</p>}
            <dl className="sf-specs">
              <dt>Metal</dt><dd>{product.details.metal}</dd>
              <dt>Purity</dt><dd>{specs.purity}</dd>
              <dt>Gross weight</dt><dd>{specs.weight} g</dd>
              <dt>Size</dt><dd>{specs.size}</dd>
            </dl>
          </details>
          {specs.metalCharge != null && <details className="sf-accordion">
            <summary>Price breakdown<Icon name="chevronDown" size={18} /></summary>
            <dl className="sf-specs">
              <dt>Metal</dt><dd>{formatPrice(specs.metalCharge)}</dd>
              <dt>Making charges</dt><dd>{formatPrice(specs.makingCharge ?? "0")}</dd>
              <dt>Stone charges</dt><dd>{formatPrice(specs.stoneCharge ?? "0")}</dd>
              <dt>Tax</dt><dd>{formatPrice(specs.tax ?? "0")}</dd>
              <dt className="sf-specs-total">Total</dt><dd className="sf-specs-total">{formatPrice(variant.price)}</dd>
            </dl>
          </details>}
        </> : <p className="sf-muted">This design is not available to order right now.</p>}

        <ul className="sf-promises">
          <li><Icon name="certificate" size={24} />BIS hallmarked</li>
          <li><Icon name="shield" size={24} />Secure payment</li>
          <li><Icon name="returns" size={24} />Easy exchange</li>
        </ul>
      </div>
    </article>
  );
}
