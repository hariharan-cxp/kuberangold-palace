import Image from "next/image";

/** Palace's own logo from public/brand: the full wordmark, or the square KP icon where space is tight. */
export function BrandLogo({ width = 160, priority }: { width?: number; priority?: boolean }) {
  return <Image className="ws-brand-logo" src="/brand/header-footer/header-full-640w.png" alt="Kuberangold Palace"
    width={640} height={115} style={{ width, height: "auto" }} sizes={`${width}px`} priority={priority} />;
}

export function BrandIcon({ size = 36 }: { size?: number }) {
  return <Image className="ws-brand-icon" src="/brand/manifest-icons/any-192.png" alt="" width={192} height={192}
    style={{ width: size, height: size }} sizes={`${size}px`} />;
}
