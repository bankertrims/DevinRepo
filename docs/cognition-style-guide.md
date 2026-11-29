# Cognition AI brand style guide

Extracted from https://cognition.com/ (November 2026) for use in pitch materials and internal artifacts. Use for anything customer-facing that should look like Cognition made it.

## Logos

- **Cognition logomark**: geometric knot glyph, single-color (ink on light, cream on dark). SVG source: `docs/assets/cognition-logomark.svg` (captured from cognition.com). Render `currentColor` so it inherits the slide/section ink color.
- **Cognition wordmark**: set in the heading font, tight tracking, lowercase "cognition" or capitalized "Cognition AI" — the site uses a clean sans wordmark beside the logomark.
- **Devin wordmark**: `docs/assets/devin-wordmark.svg` (captured from cognition.com/devin nav) — full "Devin" type lockup, `currentColor`. Pair with the Cognition logomark separated by a hairline rule.

## Typography

| Role | Font stack |
|---|---|
| Headings | `"NB International Pro", "Helvetica Neue", system-ui, sans-serif` — tight letter-spacing (-0.02em), large sizes, medium weight |
| Body / editorial | `"STK Bureau Serif", Georgia, serif` — the distinctive editorial voice of the site |
| UI labels / captions | heading font, small size, uppercase, wide tracking (0.08em), gray |
| Code / data | `ui-monospace, "Geist Mono", Menlo, monospace` |

The licensed fonts aren't redistributable; the fallbacks (Georgia + Helvetica Neue/system-ui) preserve the feel in generated artifacts.

## Color palette

| Token | Hex | Use |
|---|---|---|
| Ink | `#191919` | Primary text, dark surfaces |
| Gold | `#B9A07A` | Signature accent — rules, small labels, highlights (Cognition's bronze/gold) |
| Cream | `#f7f6f5` | Light background wash |
| White | `#ffffff` | Primary surface |
| Slate | `#4a5565` | Secondary text |
| Slate light | `#99a1af` | Captions, metadata |
| Border | `#e5e7eb` | Hairline rules |
| Blue | `#317cff` | Interactive accent only (links, active states) — used sparingly |
| Green | `#16a34a` | Positive/approved states |

## Design principles (as observed)

1. **Editorial restraint.** Generous whitespace, hairline dividers, no gradients, no decorative blobs, no emoji.
2. **Serif carries the argument.** Long-form copy in the serif face; sans for structure (headlines, labels, navigation).
3. **One accent.** Gold appears in small doses — section numbers, rules, key figures. Blue only for interaction.
4. **Density through typography, not chrome.** Cards are flat with hairline borders; shadows are absent or whisper-light.
5. **Motion is minimal.** Static artifacts should feel inevitable, not decorated.

## Pitch-deck direction (customer-chosen)

For the Power Apps replacement pitch: strictly monochrome — ink, white, and grays only. No gold, no blue. Dark ink slides for the title and the ask; white/off-white slides between. Logos white on dark, ink on light.

## Slide-deck application

- 16:9 slides, cream or white background, ink text.
- Top-left: Cognition logomark + wordmark small; top-right: slide number in gold mono.
- Section labels uppercase gold; headlines in heading sans; body in serif.
- Tables: hairline borders, no zebra striping, gold header labels.
- One idea per slide; a single emphasized figure per slide in large serif.
