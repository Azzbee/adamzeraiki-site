# Adam Zeraiki: portfolio

Two connected experiences on the `chatgpt-pro` branch of `Azzbee/adamzeraiki-site`.

- Main portfolio: `/chatgpt-pro/`
- Minimal: `/chatgpt-pro/minimal/`
- Owner preview: https://adam-zeraiki-working-atlas.adamzeraiki.chatgpt.site
- Minimal preview: https://adam-zeraiki-working-atlas.adamzeraiki.chatgpt.site/minimal/

The preview retains its existing owner-only ChatGPT access. The repository's separate homepage on `main` is preserved.

## Current design

After the first Working Atlas was rejected, the main portfolio was rebuilt around the person and four selected pieces of work. The first screen has oversized name typography, a restrained dark canvas and one original live silver-ribbon sculpture. Alfred, ARIADNE Bio, Teaching-style spectra and Paris Builds are the four selected rows. A short introduction and direct contact links complete the page.

This dark main design is a new response to the rejection, not a claim of previous aesthetic approval. The original light/glass direction remains recorded in `SPEC.md`. The earlier warm editorial implementation remains in Git history.

Both main and minimal retain the shared **34-entry collection**. Open the visible index or use Cmd/Ctrl+K. Search, category filters, arrow-key result focus, Enter, Escape, and focus return are supported. Work rows open the matching entry. Minimal retains its I build / research / run / play sentence, four original point-cloud sculptures and shareable entry links.

## Original live sculpture

`assets/sculpture.js` uses Canvas 2D software projection, rounded ribbon geometry, depth sorting and interpolated surface lighting. It needs no WebGL, image generation, external runtime or GPU initialization. Mouse/pen dragging, arrow keys, reset, pause and touch-only tap rotation work alongside normal page scrolling. System reduced motion stops idle rotation. Hidden and offscreen scenes stop scheduling frames.

The previous Higgsfield still life and local Three.js files remain as historical assets but are no longer loaded by the redesigned main page. No new generated-media expense is involved in this revision.

## Run and verify

```bash
npm ci
npm run dev
node --test tests/portfolio.test.mjs tests/sculpture.test.mjs
npm run build
```

Astro serves both variants directly from `public/chatgpt-pro/`. Keep that directory together when copying it to static hosting.

## Files

| Purpose | Path from repository root |
| --- | --- |
| Main structure | `public/chatgpt-pro/index.html` |
| Main design | `public/chatgpt-pro/assets/portfolio.css` |
| Motion controller | `public/chatgpt-pro/assets/portfolio.js` |
| Original renderer | `public/chatgpt-pro/assets/sculpture.js` |
| Collection controller | `public/chatgpt-pro/assets/atlas-search.js` |
| Shared content | `public/chatgpt-pro/assets/archive.js` |
| Minimal experience | `public/chatgpt-pro/minimal/index.html` |
| Typeface license | `public/chatgpt-pro/assets/FONT-LICENSE.txt` |
| Current design and QA | `docs/portfolio-redesign.md` |
| Content evidence | `docs/portfolio-content-review.md` |
| Renderer tests | `tests/sculpture.test.mjs` |

## Content and limits

Retain supplied facts without turning aims into results. ARIADNE is research software, Noura is a safety-aware routing prototype, and Virtual Cell Challenge exploration is not presented as a verified submission. Missing paper and App Store links remain absent.

No phone number, home address, age, family details, third-party logos, invented achievements or em dashes appear in public copy. The minimal reference informed the interaction direction; no hand, copied content, model or ASCII renderer is used.

Browser QA uses the supported browser and same-origin iframe widths. It checks presentation and interactions; it does not establish real-device frame rates, a Lighthouse score or screen-reader certification.
