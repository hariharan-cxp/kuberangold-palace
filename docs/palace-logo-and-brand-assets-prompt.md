# Kuberangold Palace logo and brand assets

## Prompt for Codex

Create a complete pre-approval logo review kit for **Kuberangold Palace**, a standalone Indian gold and silver jewellery brand. Deliver three original identity concepts and the full asset set for each concept before asking me to choose. Use the exact spelling **Kuberangold Palace**, including the lowercase **g** in Kuberangold. Work in the Palace repository.

### References and visual direction

- Refer to [Tanishq’s maroon campaign palette](https://www.titancompany.in/sites/default/files/2023-11/131SEinvestorpresentation.pdf#page=25) for deep wine colour and restrained jewellery presentation.
- Refer to [Malabar’s presentation of Indian jewellery craftsmanship](https://static.malabargoldanddiamonds.com/media/wysiwyg/offer_page/2025/corporate-information/Corporate-Information/Annual-Reports/MGDL-Annual-Report-2024.pdf#page=15) for craft and heritage cues.
- Refer to [CaratLane’s contemporary jewellery direction](https://www.caratlane.com/jewellery/latest%2Bdesigns.html) for a modern, everyday feel.

Use these references for mood and design principles. Draw original symbols and lettering. Keep the identity warm, contemporary, and legible, with enough character for jewellery packaging and enough restraint for a mobile storefront. Avoid crowns, stock diamond silhouettes, ornate filigree, gradients, foil effects, and shadows in the master artwork.

| Role | Colour | Use |
|---|---|---|
| Primary | Deep wine `#512837` | Logo, symbol, and dark brand surfaces |
| Light | Warm ivory `#F8F3E9` | Light surfaces and reversed logo |
| Accent | Antique gold `#796137` | Optional secondary detail |

### Three concepts

1. **Architectural arch**. Create a clear KP monogram within a simplified Indian architectural arch. Keep the outline strong and the internal spacing open.
2. **Serif wordmark**. Build an expressive but readable wordmark around a distinctive P. Design a companion symbol from the same letterform so the icon and wordmark feel related.
3. **Jeweller’s hallmark**. Create a compact KP stamp with sturdy strokes and a silhouette suited to a jewellery tag, engraving, or a tiny favicon.

### Asset checklist for every concept

Export a complete review set for all three directions.

| Group | Deliverables |
|---|---|
| Logo masters | Horizontal wordmark, stacked lockup, standalone symbol, and compact mobile-header lockup in SVG and transparent PNG. Supply wine artwork, ivory artwork for dark backgrounds, and single-colour black artwork. Provide editable masters and portable SVG exports with outlined lettering. |
| Browser | `favicon.svg` and a multi-size `favicon.ico` containing 16, 32, and 48 px frames. Supply individual PNGs at those sizes for review. |
| iOS | Apple touch icon at 180 × 180 px and an opaque iOS app icon master at 1024 × 1024 px. Leave corner rounding to iOS. |
| Android | Separate adaptive icon foreground and background layers, a monochrome layer for themed icons, and a 512 × 512 px Play Store review export. Show the symbol inside round and rounded-square masks. |
| PWA | Regular PNG icons at 192 × 192 and 512 × 512 px, plus a separately composed 512 × 512 px maskable icon. Keep the mark inside the maskable safe area. |
| Social | Square profile image and a 1200 × 630 px Open Graph preview. |
| Packaging | One-colour stamp artwork and mockups on a jewellery box, pouch, and product tag. Include a small engraving preview. Label mockups separately from export-ready artwork. |

Build each icon from the same master geometry and check the variants for consistency. Use generous padding around app icons. Use opaque backgrounds for platform icons that require them and transparent backgrounds for standalone logo PNGs. Keep file names descriptive and put the size in each raster export name where applicable.

### Draft brand guide

Include a short Markdown guide for each concept with:

- Concept rationale and which lockup to use for desktop, mobile, favicon, and packaging.
- Colour values, approved pairings, and guidance on contrast.
- Typeface names, proposed typography roles, font licensing notes, and any custom lettering.
- Clear-space diagram, minimum digital and print sizes, and examples on light and dark backgrounds.
- One-colour printing and engraving guidance. Mark any physical production assumptions that require a vendor proof.
- Incorrect usage examples covering stretching, low contrast, recolouring, rotation, and decorative effects.

### Comparison board and quality checks

Show all three directions at matched sizes on one comparison board. Include the horizontal and stacked lockups, the mark on wine and ivory, and previews in a desktop header, mobile header, browser tab, and mobile home screen. Add actual-size 16, 24, and 32 px previews. Verify the exact spelling, legibility, SVG bounds, transparent PNG edges, raster dimensions, ICO frames, and mask crops. Use a simplified small-size mark if the master loses detail.

Recommend one concept with a short explanation of its readability, distinctiveness, and suitability for web, mobile, and packaging. Include an asset manifest with filenames, dimensions, variants, and intended uses.

### Output and approval

Save the comparison board under `packages/brand/concepts/` and create a folder for each concept with its assets, brand guide, and manifest. Label every kit **Draft for review**. Present the full kits before asking me to choose a logo. Apply the selected identity to the storefront and live favicon only after I approve a concept.
