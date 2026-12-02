// Short photo banner at the top of shop and collection listings.

type PageBannerProps = { image: string; alt: string; position?: string };

export function PageBanner({ image, alt, position = "50% 50%" }: PageBannerProps) {
  return <div className="sf-page-banner">
    <img src={image} alt={alt} style={{ objectPosition: position }} fetchPriority="high" />
  </div>;
}
