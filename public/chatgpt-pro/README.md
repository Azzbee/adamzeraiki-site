# Adam Zeraiki: playable portfolio

Two connected experiences on the `chatgpt-pro` branch of `Azzbee/adamzeraiki-site`.

- Main portfolio: `/chatgpt-pro/`
- Minimal: `/chatgpt-pro/minimal/`
- Owner preview: https://adam-zeraiki-working-atlas.adamzeraiki.chatgpt.site/
- Minimal preview: https://adam-zeraiki-working-atlas.adamzeraiki.chatgpt.site/minimal/

The preview retains its existing owner-only ChatGPT access. The repository's separate homepage on `main` is preserved.

## Current design

The main page is a light playable poster: Adam Zeraiki's name across the top, an original vermilion knight on a chessboard, and an editorial project readout alongside it. Self-hosted Anton supplies the display type and Schibsted Grotesk supplies the reading and interface type. Ivory, dark ink and vermilion form the main palette.

The board begins on b1. The legal path b1 → c3 → d5 → f6 → e4 visits Alfred, ARIADNE Bio, Paris Builds and the teaching-style research. Alfred is visible before the first move; arriving on c3 gives the readout its first activation. Every selected project also has an ordinary link, so playing is optional. A short introduction and direct contact links complete the main page.

Both main and minimal retain the shared **34-entry collection**. Open All work or use Cmd/Ctrl+K. Search, category filters, arrow-key result focus, Enter, Escape, and focus return are supported. The minimal experience retains its I build / research / run / play sentence, four original point-cloud sculptures and shareable entry links.

The earlier warm Working Atlas and dark silver-sculpture portfolio are historical variants. The repository also contains a distinct blue/yellow chess puzzle at `src/pages/codex/knight-moves.astro`; this revision is not the first chess direction in the repository. The original light/glass brief remains in `SPEC.md`.

## Board and interaction

`assets/move-board.js` builds a DOM/CSS board and draws an original SVG knight. It uses no chess engine, WebGL, external runtime or generated media. Legal knight moves are marked; project destinations select the matching readout. Undo, reset, keyboard navigation and reduced motion are supported. Revisited squares are allowed, and there is no score or win condition.

`assets/portfolio.js` connects board state to the project readout. `assets/atlas-search.js` supplies the shared collection dialog. Backdrop dismissal requires a pointer gesture that starts and ends outside the dialog, avoiding accidental dismissal from the opening gesture.

Short desktop viewports have a compact layout at heights of 950px or less. The main page's fonts and their licenses are included locally. The previous sculpture, Higgsfield still life and Three.js files remain historical assets and are not loaded by the current main page. This revision incurs no new generated-media expense.

## Run and verify

```bash
npm ci
npm run dev
node --test tests/portfolio.test.mjs tests/move-board.test.mjs
npm run build
git diff --check
```

Astro serves both variants directly from `public/chatgpt-pro/`. Keep that directory together when copying it to static hosting.

The current automated verification passes all 29 tests: 14 portfolio checks and 15 board checks. The Astro build passes with 13 generated routes and an existing chunk-size advisory. Current browser evidence, including complete opening compositions at 1440×900 and 1366×768, is tracked in `docs/portfolio-playable-poster.md`.

## Files

| Purpose | Path from repository root |
| --- | --- |
| Main structure | `public/chatgpt-pro/index.html` |
| Main design | `public/chatgpt-pro/assets/portfolio.css` |
| Project readout controller | `public/chatgpt-pro/assets/portfolio.js` |
| Board controller and original SVG knight | `public/chatgpt-pro/assets/move-board.js` |
| Board styling | `public/chatgpt-pro/assets/move-board.css` |
| Collection controller | `public/chatgpt-pro/assets/atlas-search.js` |
| Shared content | `public/chatgpt-pro/assets/archive.js` |
| Minimal experience | `public/chatgpt-pro/minimal/index.html` |
| Anton license | `public/chatgpt-pro/assets/ANTON-LICENSE.txt` |
| Schibsted Grotesk license | `public/chatgpt-pro/assets/SCHIBSTED-LICENSE.txt` |
| Current design and QA | `docs/portfolio-playable-poster.md` |
| Historical dark redesign | `docs/portfolio-redesign.md` |
| Content evidence | `docs/portfolio-content-review.md` |
| Portfolio checks | `tests/portfolio.test.mjs` |
| Board checks | `tests/move-board.test.mjs` |

## Content and verification limits

Retain supplied facts without turning aims into results. ARIADNE is research software, Noura is a safety-aware routing prototype, and Virtual Cell Challenge exploration is not presented as a verified submission. Missing paper and App Store links remain absent. The teaching-style preprint retains its coauthor and support attribution, and Paris Builds remains attributed to Unaite.

No phone number, home address, age, family details, third-party logos, invented achievements or em dashes appear in public copy. The minimal reference informed its interaction direction; no hand, copied content, model or ASCII renderer is used.

Browser QA uses the supported browser, native accessibility controls and same-origin iframe widths. It checks presentation and interactions; it does not establish real-device frame rates, a Lighthouse score, physical-phone behavior or screen-reader certification. Automated board tests execute the shipped controller with controlled DOM events and timers; they do not replace browser layout review.
