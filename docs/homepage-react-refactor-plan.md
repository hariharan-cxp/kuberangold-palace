# Kuberangold Palace homepage React refactor

## Implementation prompt

Rebuild the Kuberangold Palace homepage currently served at http://127.0.0.1:3001 as a single Next.js App Router page composed entirely of React and TypeScript components. Match the existing Palace presentation from top to bottom using the running homepage as the baseline and the supplied desktop screenshot as the above-the-fold reference. Use approved Palace assets and design references. Keep only the homepage as a user-facing page after securing a restorable backup and resolving its link destinations. Run the resulting app at the same address.

## Current implementation

- The listener on port 3001 runs from `kuberangold-palace/apps/web`. Its package already specifies Next.js 16.4.6 and React 19.3.0. Use a fresh component structure inside this app and retain its package and runtime setup.
- `apps/web/app/layout.tsx` renders the existing React `SiteHeader` and `SiteFooter` and imports `palace.css`. `app/page.tsx` renders `TemplateHome`.
- `app/template-home.tsx` loads `/storefront-reference/home-sections.html?v=20` in an iframe after hydration and uses a same-origin message to size it. The static document references campaign, product rail and hero styles under `apps/web/public/storefront-reference/`.
- Other page routes currently include `/collections`, `/account/sign-in` and `/staff/sign-in`. Existing homepage links use collection queries and the `#collection` anchor. Audit global navigation and footer links as well as links inside the iframe.
- Repository HEAD at inspection was `9e03b5c` (`Refine Palace storefront and navigation`). Record the actual baseline again before implementation.

## 1. Back up and capture the baseline

1. Record the current commit, working-tree status, app versions and startup command. Protect tracked changes with a dedicated Git backup ref and preserve any required untracked source/assets separately in a private local archive. Exclude credentials, customer data, dependency directories and generated build output. Document the backup location and restore steps, then verify that the backed-up revision can start in an isolated checkout.
2. Capture the current page at the screenshot viewport and representative desktop, tablet and mobile widths, using full-page screenshots and captures of active UI states. Record browser, viewport, device scale and scroll position. Capture interaction behavior for navigation, search, action icons, campaign controls and product rails. Inventory DOM section order, headings, copy, local media, fonts, responsive breakpoints and destinations.
3. Build and compare the replacement on another port so the existing 3001 baseline remains available during comparison. Use the attached screenshot to check the logo, centered search, cart/wishlist/profile icons, category navigation and full-width hero. Match hero cropping, gradient, typography, placement and copy including “GOLD FOR EVERY DAY” and “EXPLORE GOLD JEWELLERY”. Treat the circular Next.js developer indicator as development tooling.

## 2. Build the React homepage

| Owner | Responsibility |
| --- | --- |
| Root layout | Document language, metadata, global design tokens, header and footer placement |
| SiteHeader | Palace logo, search and shopping actions. Reuse the existing React implementation where its behavior and presentation match the baseline |
| PrimaryNav | Desktop category links and the corresponding responsive navigation |
| HomePage | Main landmark and composition of sections in baseline order |
| Hero | Responsive hero media, overlay, heading, supporting text and CTA |
| CategoryShowcase | Chains, Nosepins, Necklaces, Earrings, Rings, Bangles and Pendants in their current order |
| CampaignPanel and CampaignCarousel | Reusable layouts for the Made For You and Yet Striking panels and the featured campaigns |
| ProductRail and ProductCard | Product content, card layout and responsive rail controls |
| EditorialCollections | Collection tile groups and any remaining sections found in the baseline inventory |
| SiteFooter | Existing footer groups, links, spacing and responsive behavior |

- Keep static sections as Server Components. Use Client Components for interactive controls that need state or browser APIs. Implement behavior in React handlers and state, using native links, buttons, forms and CSS scroll snap where appropriate.
- Define typed content for repeated nav items, categories, campaign panels and product cards. Preserve baseline content order and destination mapping. Use the narrowest component boundaries that separate layout, content and interactive behavior clearly.
- Recreate the styling with scoped CSS Modules and shared Palace tokens. React owns the rendered markup and behavior, and CSS owns layout and visual styling. Use local media with explicit dimensions or aspect ratios and responsive sizing. Give hero media appropriate load priority and lazy-load below-the-fold imagery.
- Retire the iframe, height-message handler and runtime dependence on the static page, its scripts and its template styles. Keep any approved image or font still referenced by React. Audit references before deleting assets.
- Preserve landmarks, accessible names, focus visibility, keyboard operation and reduced-motion behavior. Match mobile layouts without unintended horizontal overflow.

## 3. Reduce the web app to one page

1. Inventory all homepage links and controls before route deletion. For categories, the gold hero CTA and search, reuse the existing collection browser on the homepage if those interactions need to survive the removal of `/collections`. Preserve meaningful filter values and anchor behavior. Treat this on-page collection browser as a proposed route replacement and include it in visual and interaction review.
2. Record an explicit disposition for each cart, wishlist, profile and footer destination. Use approved on-page behavior or a valid existing destination. Any control with a retired destination or unavailable workflow needs a product decision before the route cleanup is accepted. Avoid dummy anchors, invented commerce workflows and broken links.
3. After parity review and backup verification, remove the other user-facing page routes from the Palace web app and prune their exclusively used web code. Check whether legacy URLs should return 404 or redirect to a verified successor, including query preservation where applicable. Retain required framework metadata and asset endpoints. Scope this cleanup to the Palace web app. The sibling Kuberangold project, backend, database and deployment configuration are outside this homepage refactor.
4. Remove the live static HTML entry points after confirming that React owns all homepage rendering. Verify direct requests to retired HTML paths and keep the originals in the backup for rollback.

## 4. Verify and cut over

- Run a production build and the repository’s applicable checks. Confirm the homepage renders with HTML content before client hydration, and verify that the browser reports no hydration errors, missing assets or failed homepage requests.
- Compare before-and-after screenshots at matched viewports from the header through the footer. Review typography, alignment, image crop, colors, responsive wrapping and section order. Capture and resolve visible regressions and document any intentional differences for review.
- Exercise navigation, search, hero CTA, category cards, campaign and rail controls, icons and footer with keyboard and touch where applicable. Check full-page scrolling and the handling of retired URLs.
- Run the verified React build on port 3001. Confirm that `/` shows the rebuilt homepage and that iframe and static-template document requests are absent. Deliver before-and-after captures, the route disposition list, verification results, and the backup and rollback instructions.
- If cutover fails, restart the original build from the verified backup checkout using the 3001 startup command and check the homepage against the saved baseline.

## Implementation and review status

The baseline is commit `9e03b5c0d6af8b38318db0bb2690d278fa2afba0`. The only untracked file at baseline was this plan. The baseline app uses Next.js 16.4.6, React and React DOM 19.3.0, and Node 24.18.0 locally. The package scripts bind `npm run dev` and `npm start` to `127.0.0.1:3001`.

The local backup ref is `backup/palace-homepage-baseline`. The private backup directory is `/private/tmp/palace-homepage.wDvr32`. It contains a detached checkout and a copy of the original untracked plan. The checkout uses a development dependency symlink and was verified on port 3004 with Webpack. Turbopack could not resolve dependencies through the symlink. For a fresh checkout, restore the ref with `git worktree add --detach <private-path> backup/palace-homepage-baseline`, use `npm ci` in `apps/web`, and run `npm run dev` once port 3001 is available. The verified checkout can also be started with `npm run dev -- --webpack`. Check the hero and the same-origin template request following a rollback.

The current production preview runs on port 3005 with `PALACE_BUILD_DIR=.next-react-review`. Build with `PALACE_BUILD_DIR=.next-react-review npm run build` and launch with `PALACE_BUILD_DIR=.next-react-review node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3005` from `apps/web`. The production build and TypeScript checks passed.

Chrome captures are in the private backup directory as `before-<width>-viewport.png`, `after-<width>-viewport.png`, and corresponding `-full.png` files. Viewports were 1440×900, 820×1180 and 390×844 at device scale 1 and scroll position 0, with reduced motion enabled to keep the initial hero slide visible. The independent desktop screenshot named in the prompt was not available, so the desktop baseline capture was used. The React homepage sends HTML with the hero already rendered and uses local media. The original template produces missing font and image-optimizer requests.

### Destination review

| Control or destination | Preview behavior | Cleanup disposition |
| --- | --- | --- |
| Logo and footer brand | `/` | Retain |
| Primary navigation and footer category browse | `/#collections` | Retain |
| Search, hero, category tiles, product cards and campaign links | Existing `/collections` page with `q` and `#collection` | Retain during current review |
| Primary navigation and footer occasion links | `/collections#occasion-title` | Retain |
| Bag, wishlist, profile sign-in and account footer | Existing customer sign-in placeholder | Product decision pending |
| Staff footer sign-in | Existing staff sign-in placeholder | Product decision pending |
| `/collections` | Existing browser route | Retain while the homepage collection preview is deferred |
| Static HTML entry points and template scripts | Available to the baseline, independent of React rendering | Retire after comparison and cutover approval |

The first preview preserves section order. Differences still requiring parity review include product-card bag and wishlist controls, trending and curated filter chips, rail spacing and mobile editorial layouts. The React preview omits unavailable try-on, customization and investing actions. The single-page route cleanup and port 3001 cutover remain pending the destination decision and parity review.

The collection browser was removed from the homepage at the user’s request. Search and shopping links use the existing collections page.

## Homepage-only cutover

The final scope is a single statically prerendered user-facing page at `/`. The collections, customer sign-in and staff sign-in pages and the two legacy public HTML entry points were retired. Homepage navigation uses section anchors. Search, bag, wishlist and sign-in controls were removed with their destination pages. The production build runs on port 3001 using `npm start`.
