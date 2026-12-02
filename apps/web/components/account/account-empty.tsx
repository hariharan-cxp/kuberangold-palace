import Link from "next/link";

/** Illustrated empty state for My Palace panels. The drawing is Palace's own: a laptop with a bag and confetti. */
export function AccountEmpty({ title, text, href = "/shop", label = "Shop now" }: { title: string; text: string; href?: string; label?: string }) {
  return <div className="sf-account-empty">
    <svg viewBox="0 0 300 260" width="300" height="260" aria-hidden="true" focusable="false">
      <g opacity=".9">
        <circle cx="70" cy="40" r="3" fill="#d9776b" /><circle cx="196" cy="28" r="2.5" fill="#7aa58a" /><circle cx="250" cy="62" r="3" fill="#e0b34d" />
        <circle cx="22" cy="104" r="3" fill="#c25b7a" /><circle cx="120" cy="96" r="2.5" fill="#7aa58a" /><circle cx="268" cy="142" r="2.5" fill="#7aa58a" />
        <circle cx="24" cy="150" r="3" fill="#c25b7a" /><circle cx="280" cy="76" r="2" fill="#e0b34d" />
        <path d="M134 18h22l2 18h-26Z" fill="#8bbf9a" /><path d="M140 18v-4a5 5 0 0 1 10 0v4" stroke="#6e9f7d" strokeWidth="2" fill="none" />
        <path d="M40 72h16l1.5 14h-19Z" fill="#e8c25a" /><path d="M44 72v-3a4 4 0 0 1 8 0v3" stroke="#c9a23c" strokeWidth="2" fill="none" />
        <rect x="86" y="62" width="22" height="20" rx="3" fill="#e36f4f" /><path d="M97 66c-3-5-9-1-5 3l5 5 5-5c4-4-2-8-5-3Z" fill="#fff" />
        <path d="M190 74h14l1.5 14h-17Z" fill="#cf4f78" /><path d="M193 74v-3a4 4 0 0 1 8 0v3" stroke="#b03c63" strokeWidth="2" fill="none" />
        <rect x="256" y="102" width="16" height="15" rx="2" fill="#e36f4f" transform="rotate(-12 264 110)" />
        <rect x="26" y="122" width="12" height="10" rx="2" fill="#5ea3a3" /><path d="M32 122v10M26 127h12" stroke="#fff" strokeWidth="1.5" />
        <path d="M22 180h18l-2 14H24Z" fill="#e8c25a" /><path d="M25 180l6-8 6 8" stroke="#c9a23c" strokeWidth="2" fill="none" />
        <path d="M262 176h14l-2 10h-10Z" fill="#7fb0d8" /><circle cx="266" cy="189" r="1.6" fill="#7fb0d8" /><circle cx="273" cy="189" r="1.6" fill="#7fb0d8" />
      </g>
      <rect x="66" y="108" width="168" height="112" rx="10" fill="#ececec" />
      <rect x="78" y="120" width="144" height="88" rx="3" fill="#fafafa" />
      <path d="M44 226h212l-8 14a8 8 0 0 1-7 4H59a8 8 0 0 1-7-4Z" fill="#e4e4e4" />
      <rect x="134" y="230" width="32" height="5" rx="2.5" fill="#fafafa" />
      <g fill="none" stroke="#cfcfcf" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M122 146h10l8 30h30l6-22h-41" /><circle cx="145" cy="188" r="3" /><circle cx="166" cy="188" r="3" />
      </g>
    </svg>
    <h2>{title}</h2>
    <p>{text}</p>
    <Link href={href} className="sf-button-gold-outline">{label}</Link>
  </div>;
}
