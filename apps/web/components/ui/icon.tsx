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
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 22, ...props }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>{paths[name]}</svg>;
}
