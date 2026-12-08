# Mangrooveblast 2027: Ian Mangubat's portfolio

Astro site built from the Figma file "Mangrooveblast 2027 Portfolio Update" (Home and Project Detail frames).

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

## What's where

| What | File |
| --- | --- |
| Name, email, hover photos | `src/data/site.ts` |
| Projects (strip order, colors, case-study text) | `src/data/site.ts` |
| Homepage | `src/pages/index.astro` |
| Project page (fixed left column, scrolling right column) | `src/pages/work/[slug].astro` |
| Header: email copy + light/dark toggle | `src/components/Header.astro`, `src/scripts/email-copy.ts`, `src/scripts/theme.ts` |
| Printed-ink text filter | `src/components/InkFilters.astro` (`.ink`, `.ink-sm` classes) |
| Custom cursor | `src/components/Cursor.astro`, `src/scripts/cursor.ts` |
| Photos on "Ian." hover | `src/scripts/name-photos.ts` |
| Project strip (scroll, drag, drift) | `src/scripts/strip.ts` |
| WebGL: strip curve, edge ripple, hover ripple, page transition | `src/scripts/gl/` (tune everything in `config.ts`) |

## Still placeholders

- **Card images** in `public/projects/`: Shipguy, House of Plant Lovers and Bruce Superfood came from Figma at 1x. The other six are stand-ins. Export each card frame from the Figma "Strips" frame as PNG @2x and save it over the file with the same name.
- **Your two photos** in `public/photos/` (`ian-1.jpg`, `ian-2.jpg`). Portrait photos work best.
- **Case-study text** (overview, what I did, intro) in `src/data/site.ts`, and the gray image boxes on each project page.

## Stacki

Open this folder in Stacki ("Open from folder"). Inside Stacki's editor frame the WebGL effects switch off (`disableInFrames` in `src/scripts/gl/config.ts`), so the real images show and you can select them. Check the effects in the browser preview.

## Credits for the effects

Email copy box and ink filter after nithinaruswamy.com · strip curve, edge ripple, hover ripple and photo hover motion after jesperlandberg.com · page transition after davidfaure.eu · cursor after lucasmuro.com.au.
