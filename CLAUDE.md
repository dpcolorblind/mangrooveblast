# Mangrooveblast 2027: Ian's portfolio

See also `../CLAUDE.md` (my preferences) and `README.md` (layout of the site; note it mentions
`src/pages/work/[slug].astro`, but each project now has its own page file).

## Stack
Astro 7, GSAP, Lenis, three.js (WebGL strip, ripples, page transition), Fraunces + Lato via @fontsource.

## Where things live
- Projects list (order, colours, card image, case-study text): `src/data/site.ts`
- Project pages: `src/pages/work/<slug>.astro`, each wrapping `src/layouts/ProjectLayout.astro`
  - `ProjectLayout` gives the fixed left column, hero and intro line.
  - Pass `cooking` to show the "Still cooking" line instead of a case study (`COOKING_TEXT` in ProjectLayout).
  - Building blocks: `.row`, `.narrow`, `.shot`, `.caption`.
- Project media: `public/projects/<slug>/`
- Videos autoplay muted on a loop while on screen: `src/scripts/project-videos.ts`
  (runs on `astro:page-load`, so it works after client-side navigation too; that was the Shipguy bug).
- WebGL tuning: `src/scripts/gl/config.ts`

## Project pages
| Page | Content |
|---|---|
| shipguy | Videos from `Desktop/Shipguy Videos` |
| legite | 5 videos (`legite-video-1..5`) from `Desktop/Legite Videos` |
| bruce-superfood | 3 videos (`bruce-video-1..3`) from `Desktop/bruce-videos`; video 2 is 1920x1170 (set with `height` in the `videos` list) |
| turnbull-built | 3 videos (`turnbull-built-video-1..3`) from `Desktop/turnbull videos` |
| riseball | One wide image + a pair: `supreme-1.jpg`, `supreme-2.jpg`, `loaded.jpg` |
| house-of-plant-lovers, moxie, william, westerdal | `cooking` (no case study yet) |

## 404 page and mini-game
- Page, styles and all its words (constants at the top): `src/pages/404.astro` (Figma "404", node 192:4)
- Game speeds, UFO feel, volume (constants at the top), sounds: `src/scripts/lost-page.ts`
- Uses `page="lost"` in `Base.astro`. Press and hold = beam; the first press drops the 404; catching all three wins.

## Adding videos to a project page
1. Convert each .mov to 1920-wide MP4 + poster (command in `../CLAUDE.md`), into `public/projects/<slug>/`.
2. Add an entry (`file`, `label`) to the `videos` list at the top of the page; copy `legite.astro` as the pattern.
3. Remove `cooking` from `<ProjectLayout>` if it's there.

## Docs
"How to update the Mangrooveblast portfolio" (my how-to doc): https://claude.ai/artifact/UiH3KbPZ6Ssz5h4VjZyQtW

## Clean-up
`_to_delete/` holds temporary contact sheets; safe to delete.
