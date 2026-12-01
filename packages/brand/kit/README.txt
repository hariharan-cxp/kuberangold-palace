KUBERANGOLD PALACE - FINAL BRAND ASSETS v1.0.0
Prepared: 1 December 2026 (Asia/Kolkata)

APPROVED COLOURS
Wine #711D3E / RGB 113, 29, 62
Gold #B38C4D / RGB 179, 140, 77
Only these two brand-colour families are supplied. Normal raster tonal variation and antialiasing from AI artwork remain. Full logos use white backgrounds or transparency for white layouts. Wine backgrounds are reserved for short KP icons only. No black/white, silver, green or alternate-colour brand variants are included.

GUIDE PRESENTATION
The guide uses white pages and black text. Gold and wine remain the approved logo colours.

START HERE
- brand-guide/brand-guide.pdf : illustrated brand guide
- brand-guide/brand-guide.html and .txt : editable/readable guide copies
- previews/contact-sheet.png : visual review of the supplied assets
- source/approved-reference.png : your final approved reference, unchanged
- source/ai-masters/ : original AI-created artwork, preserved
- logos/transparent/ : symbol-only gold PNGs and the approved full-logo transparent PNG sizes
- logos/white/ : full-logo exports on white
- logos/webp/ : lossless transparent WebP exports
- logos/pdf-raster/ : clearly labelled raster-in-PDF exports for placement/printing
- icons/rounded/ : gold KP on a wine rounded square, no name
- web/ : favicons, touch icon, manifest icons, header/footer logos and social preview
- mobile/ : native app icons, Android adaptive layers/resources and Expo splash art
- social/ : short profile images and a full-logo cover
- tokens/ : the two-colour CSS/JSON/TypeScript token set
- integration/ : website, React Native and Expo examples
- manifest.json : per-file formats, dimensions, uses, transparency and checksums
- validation-report.json : the package checks and remaining limits

SHORT VS FULL
Short = gold KP symbol only. A short icon = that gold symbol on wine, with no name.
Full = KP symbol + Kuberangold + PALACE.
The primary transparent full logo uses gold KP, wine Kuberangold and gold PALACE.
Full-logo white PNGs and social banners use the same approved gold KP, wine Kuberangold and gold PALACE. No all-gold full logo or full-logo wine background is included.
A transparent background is not a black background: cuts and counters show the receiving surface.

ROUNDED CORNERS AND PLATFORM SOURCES
Use icons/rounded/ for display artwork, social profiles and rounded favicon use. web/favicons/favicon.ico contains actual 16, 32, 48, 64, 128 and 256 px image frames; all use the rounded gold-on-wine short icon.
The native iOS and Android source images are square and opaque because the platform applies its own rounded masks. The web manifest has opaque square any/maskable files separately. This avoids a second rounded edge or transparent band in native icon rendering.

WEBSITE
Copy web/ to public/brand/ in your website project. Merge integration/next-metadata.ts into the App Router layout; set your actual deployment origin as metadataBase. If a default app/favicon.ico overrides the branding, replace/remove that conflicting default. integration/favicon-links.html is the plain HTML equivalent. integration/next-logos.tsx uses full logos for header/footer; both header and footer versions need white behind them.
The included web manifest describes identity only and does not implement offline behaviour.

EXPO / REACT NATIVE
Copy mobile/ into brand-assets/mobile/ at your project root. Merge integration/app.json.example into your real app.json while preserving your bundle/package identifiers and existing settings. It follows the checked Expo SDK 58 schema. Install expo-splash-screen with npx expo install expo-splash-screen using the CLI matched to your project, then build the native app.
Default and dark iOS configurations use the same gold-on-wine art. No alternative branded tinted palette is added. The user-selected OS themed/tinted icon mode can recolour launcher icons independently of the brand; the supplied Android monochrome input uses the existing gold alpha artwork.
The transparent symbol-only splash source is padded; its background comes from the wine config value. Both appearance modes keep wine and gold.
The sample React Native components assume the component file is one level above brand-assets/. Adjust imports to your actual project location.

VERIFIED PLATFORM NOTES - 1 DECEMBER 2026
- Next.js checked reference: v16.4.6. favicon.ico is an app-root convention; icons may use PNG. This package uses explicit public metadata URLs.
- iOS: 1024 px square source supplied; the system rounds it. A compiled optional Icon Composer .icon is not included.
- Android: 108 dp adaptive canvas; exported gold foreground occupies 60 dp width, inside the central 66 dp safe area. Density resources and legacy launcher sizes are included.
- Play listing: separate 512 x 512, 32-bit sRGB PNG, full square without source rounding.
- Maskable web icons: foreground stays within the center circle of radius 40% of canvas width.
- Android splash: the no-background template uses a 288 dp square and 192 dp safe circle. The supplied 44%-width padded symbol fits that circular region.
No website/app source project was supplied, so integration examples are not a claim of app compilation, device testing or store acceptance.

OFFICIAL SOURCES
Next.js app icons
https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons

Expo app configuration
https://docs.expo.dev/versions/latest/config/app/

Expo splash plugin
https://docs.expo.dev/versions/latest/sdk/splash-screen/

Android adaptive icons
https://developer.android.com/develop/ui/compose/system/icon_design_adaptive

Android splash sizing
https://developer.android.com/develop/ui/views/launch/splash-screen

Google Play listing icon
https://developer.android.com/distribute/google-play/resources/icon-design-specifications

Apple app icons
https://developer.apple.com/design/human-interface-guidelines/app-icons

Web maskable safe zone
https://web.dev/articles/maskable-icon

WCAG contrast
https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html

AI ARTWORK AND NO PYTHON LOGO GENERATION
All logo artwork masters were produced using the built-in AI image skill, referencing the final approved design. Python was not used to create, draw, trace, regenerate or export your logo. Node tools performed only noncreative output operations: transparent-margin cropping, proportional size exports, image encoding, standard platform padding, colour-profile metadata, document layout and ZIP packaging.
The AI source files are preserved. Source instructions and provenance are recorded in source/AI-ARTWORK-RECORD.json. Small generative raster differences from the reference can remain; no pixel-identical claim is made.

RASTER FORMAT LIMITS - EXACT MISSING DELIVERABLES
This AI image workflow produces bitmap artwork. True editable SVG, EPS, Adobe Illustrator source, outlined-font vector master and compiled Apple Icon Composer .icon are NOT included. No bitmap is disguised inside a claimed vector SVG. The supplied logo PDFs contain embedded raster images and are named as such. An editable HTML/text brand guide is included; the artwork itself remains raster.
Files marked -upscaled are larger interpolated copies of the same AI master and do not add new detail. Keep native originals for archive use. Large signage, engraving, foil tooling and press-specific CMYK/PDF-X conversion need a specialist production master and proof.

TYPOGRAPHY AND RIGHTS
The logo name is fixed approved artwork; an exact font family is not asserted and the wordmark must not be retyped. Interface examples use OS-provided system sans-serif fonts; no font software is bundled. No third-party brand logo, stock illustration or photograph is included. Trademark clearance is outside this package.

CONTRAST
Gold on wine measures 3.479:1 using solid sRGB tokens. It passes 3:1 for large text but fails 4.5:1 for ordinary small text. Logo artwork has a logo exception. For body copy, use wine on a sufficiently light receiving page and verify contrast. Do not introduce extra brand-colour logo variants to communicate status; use clear labels and icons.

VALIDATION
Images were decoded and checked for dimensions, alpha/opacity, app-safe regions and favicon frames. Example file references, token consistency, inventory hashes and ZIP CRC integrity were checked. All guide pages and the contact sheet were visually reviewed before delivery. Native release-device and store checks remain project-side work.
