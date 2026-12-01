# Kuberangold Palace brand guide

## Identity

The interlocking KP is the primary symbol. Its broad diagonal and rounded bowl suggest a sculptural jewellery band. The primary lockup pairs a champagne-gold symbol and PALACE lettering with a deep-wine Kuberangold wordmark. Use **Kuberangold Palace** in running text, with a lowercase **g**.

| Placement | Asset |
| --- | --- |
| Desktop website | Horizontal gold-wine lockup on ivory or white |
| Mobile website | Mobile-header gold-wine lockup, with the complete name and symbol |
| Dark website surfaces | Gold-ivory or single-colour ivory lockup |
| Square and centered layouts | Stacked lockup |
| Browser tab, installed app and social profile | Gold KP symbol on solid deep wine |
| One-colour printing, stamps and engraving | Black KP or full stamp artwork, converted to the vendor's specified ink or engraving process |

## Colour

| Colour | Hex | RGB | Use |
| --- | --- | --- | --- |
| Deep wine | `#512837` | 81, 40, 55 | Primary wordmark and icon backgrounds |
| Champagne gold | `#BB914F` | 187, 145, 79 | KP symbol and PALACE lettering |
| Warm ivory | `#F8F3E9` | 248, 243, 233 | Light surfaces and reverse artwork |
| Black | `#000000` | 0, 0, 0 | One-colour artwork |

Use wine for body text on ivory and ivory for body text on wine. Gold is a brand accent and works best in the logo and large graphic details. On light surfaces that require stronger small-size readability, use the single-colour wine lockup. Proof champagne gold against the actual paper, material or finish before committing to a production run.

![Primary artwork on ivory and reverse artwork on wine](guide/light-dark.svg)

## Typography

The logo lettering is custom outlined artwork digitized from the approved draft. Edit the paths in the master SVG and keep the letterforms together as a wordmark. The logo SVGs have no font dependencies.

Inter is the proposed supporting typeface for storefront headings, body copy and controls. Use 600 for headings and 400 or 500 for body text and controls. Inter is distributed under the SIL Open Font License 1.1. Keep the applicable license with any redistributed font files. The kit does not bundle the font.

## Clear space and minimum size

Keep clear space on all sides equal to at least one-quarter of the KP symbol's height. This measurement starts at the outermost visible artwork. The icon files include their own padding.

![Clear-space diagram](guide/clear-space.svg)

| Artwork | Starting digital minimum | Starting print minimum |
| --- | ---: | ---: |
| Horizontal website lockup | 200 px wide | 40 mm wide |
| Compact website lockup | 160 px wide | 35 mm wide |
| Stacked lockup | 150 px wide | 30 mm wide |
| Standalone KP | 24 px wide | 8 mm wide |

Use the dedicated square favicon at 16 px. Use the separately inset maskable asset for maskable PWA placements. Keep the solid wine background in platform icon files and let the operating system apply its own corners and masks.

## Printing and engraving

Use the black SVG artwork for a single ink, stamp, emboss or engraving. The vendor should map the black shapes to the chosen process and confirm positive and reversed proofs where relevant. The 8 mm mark is a starting point for print, not an engraving tolerance. Confirm minimum strokes and gaps, substrate, burn or tool width, and finish with a physical proof. The box, pouch, tag and engraving images show placement only.

## Incorrect usage

Keep the proportions and orientation of the supplied files. Use the supplied colour pairings, leave clear space, and avoid stretching, rotation, low-contrast recolouring, shadows and decorative effects.

![Examples of stretching, low contrast, recolouring, rotation and effects](guide/incorrect-usage.svg)

## Files

Use editable-master.svg for design changes and the named outlined SVGs for deployment. The transparent PNGs support tools that require raster artwork. The Android folder has separate adaptive foreground, background and monochrome layers. The asset manifest records file sizes, variants and uses.
