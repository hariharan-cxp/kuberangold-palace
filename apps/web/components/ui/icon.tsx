import type { SVGProps } from "react";

// Palace line icons: 24px grid, 1.6 stroke, drawn for this project.
const paths = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" /></>,
  heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z" />,
  bag: <><path d="M5 8h14l-1 12.5H6L5 8Z" /><path d="M9 10V6.5a3 3 0 0 1 6 0V10" /></>,
  phone: <path d="M6.5 3.5h3l1.5 4-2 1.3a10 10 0 0 0 6.2 6.2l1.3-2 4 1.5v3c0 1-.8 1.9-1.9 1.9C10.4 19.4 4.6 13.6 4.6 5.4c0-1.1.9-1.9 1.9-1.9Z" />,
  pin: <><path d="M12 21s-6.5-6.3-6.5-11a6.5 6.5 0 0 1 13 0c0 4.7-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  home: <><path d="M4 10.5 12 4l8 6.5" /><path d="M6 9v11h12V9M10 20v-5.5h4V20" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" /></>,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronLeft: <path d="m15 5-7 7 7 7" />,
  chevronRight: <path d="m9 5 7 7-7 7" />,
  truck: <><path d="M3 6.5h11v10H3zM14 10h3.8l3.2 3.3v3.2h-7" /><circle cx="7" cy="17.5" r="1.7" /><circle cx="17" cy="17.5" r="1.7" /></>,
  shield: <><path d="M12 3.5 19 6v5.6c0 4.3-3 7.6-7 8.9-4-1.3-7-4.6-7-8.9V6l7-2.5Z" /><path d="m9 12 2.2 2.2L15.5 10" /></>,
  returns: <><path d="M4.5 9h11a4.5 4.5 0 0 1 0 9H9" /><path d="M8 5.5 4.5 9 8 12.5" /></>,
  certificate: <><rect x="4" y="3.5" width="16" height="12" rx="1.5" /><path d="M8 8h8M8 11h5" /><path d="m9.5 15.5-1 5 3.5-1.8 3.5 1.8-1-5" /></>,
  gem: <><path d="M7 4h10l4 5-9 11L3 9l4-5Z" /><path d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="1.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="1.5" /><path d="m4 6.5 8 6.5 8-6.5" /></>,
  store: <><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" /><path d="M5.5 12v8.5h13V12M10 20.5v-5h4v5" /></>,
  gift: <><rect x="4" y="9" width="16" height="11.5" rx="1" /><path d="M3 9h18M12 9v11.5M12 9C10.5 5 6.5 5 7.5 7.5 8.2 9 12 9 12 9Zm0 0c1.5-4 5.5-4 4.5-1.5C15.8 9 12 9 12 9Z" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  orders: <><path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3v-17Z" /><path d="M9 8h6M9 11.5h6M9 15h3.5" /></>,
  wallet: <><path d="M4 7.5h14.5a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-11Z" /><path d="M4 7.5 15.5 4l.8 3.5" /><path d="M20 12h-3.5a1.5 1.5 0 0 0 0 3H20" /></>,
  settings: <><circle cx="10" cy="8" r="3.7" /><path d="M3.5 20c.9-3.6 3.4-5.4 6.5-5.4 1.2 0 2.3.3 3.2.8" /><circle cx="17.5" cy="17.5" r="2.2" /><path d="M17.5 13.6v1.7M17.5 19.7v1.7M13.6 17.5h1.7M19.7 17.5h1.7" /></>,
  help: <><path d="M5 13v-1.5a7 7 0 0 1 14 0V13" /><rect x="3.5" y="12.5" width="3.5" height="5.5" rx="1.2" /><rect x="17" y="12.5" width="3.5" height="5.5" rx="1.2" /><path d="M19 18c0 1.7-1.6 2.5-4 2.5h-2" /></>,
  logout: <><path d="M14 4.5H7.5A1.5 1.5 0 0 0 6 6v12a1.5 1.5 0 0 0 1.5 1.5H14" /><path d="M11 12h9.5M17.5 9l3 3-3 3" /></>,
  minus: <path d="M5 12h14" />,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M10 5.8a9.6 9.6 0 0 1 2-.3c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.4 7.4C3.9 9.2 2.5 12 2.5 12S6 18.5 12 18.5c1.9 0 3.5-.6 4.9-1.5" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3.5 3.5l17 17" /></>,
  trash: <><path d="M4.5 7h15M9.5 7V4.5h5V7" /><path d="M6.5 7l1 13h9l1-13" /></>,
  card: <><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 10h18M6.5 15h4" /></>,
  bank: <><path d="M3.5 9.5 12 4.5l8.5 5" /><path d="M5 10v7.5M9.5 10v7.5M14.5 10v7.5M19 10v7.5M3.5 20h17" /></>,
  qr: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 19h1.5M19 14v1.5" /></>,
  transfer: <><path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" /></>,
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 22, ...props }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>{paths[name]}</svg>;
}
