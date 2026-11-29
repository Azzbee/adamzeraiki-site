# Adam Zeraiki: The Working Atlas

Two connected portfolio experiences, maintained on the `chatgpt-pro` branch of `Azzbee/adamzeraiki-site`.

- **Working Atlas:** `/chatgpt-pro/`
- **Minimal:** `/chatgpt-pro/minimal/`
- **Owner preview:** https://adam-zeraiki-working-atlas.adamzeraiki.chatgpt.site
- **Minimal owner preview:** https://adam-zeraiki-working-atlas.adamzeraiki.chatgpt.site/minimal/

The owner preview keeps its existing ChatGPT sign-in requirement. The repository's newer main homepage and its audience are preserved.

## What ships

The main page introduces Adam through an editorial portfolio, a sculptural opening, projects, research, communities and interests. The minimal page uses the sentence **I build / research / run / play**, each with an original procedural point-cloud sculpture and corresponding copy.

Both now use the same **34-entry collection**. Search covers projects, research, roles, events, interests and contact links. Open it with the visible search/archive button or **Cmd/Ctrl+K**. Arrow keys focus a result, Enter opens its notes, Escape closes the dialog, and focus returns to the opener. Filters and an empty-search reset also work by touch. Minimal project notes have shareable links such as `minimal/?entry=ariadne`.

The main 3D scene retains the original processor, cell, loop and knight. Its pinned Three.js 0.170.0 runtime and RoomEnvironment are served locally, and load only after a WebGL2 context is available. Browsers without WebGL use the original Higgsfield still life while all text, navigation and topic controls remain available. The minimal renderer uses Canvas 2D and needs no WebGL or third-party runtime.

## Visual assets

A new still life was generated through Higgsfield using GPT Image 2.6 at a quoted cost of **zero credits**, under the account's existing unlimited allowance. It represents four facets of the portfolio: a processor, a glass cell, an aluminium connecting loop and a ceramic chess knight. It is an artistic illustration, not a photograph of Adam's possessions or a scientific result.

The source render was inspected, then exported as optimized 1536px and 768px WebP files. Shared fonts and the previous artwork were extracted from base64 into cacheable local files. Typeface license notices remain in the HTML; Three's MIT notice is in `assets/THREE-LICENSE.txt`.

Asset hashes and provenance: `assets/manifest.json` and `../../docs/portfolio-media.json` from the repository root's documentation directory.

## Run and verify

From the repository root:

```bash
npm ci
npm run dev
node --test tests/portfolio.test.mjs
npm run build
```

Astro serves both variants directly from `public/chatgpt-pro/`. Keep the complete directory together when copying it to static hosting; the pages now intentionally share local assets instead of embedding everything in one HTML file.

## Files to edit

| Purpose | Path from repository root |
| --- | --- |
| Main page, baseline styles, 3D scene | `public/chatgpt-pro/index.html` |
| Main collection controller | `public/chatgpt-pro/assets/atlas-search.js` |
| Main responsive/collection styles | `public/chatgpt-pro/assets/atlas-enhancements.css` |
| Minimal page and procedural renderer | `public/chatgpt-pro/minimal/index.html` |
| Shared 34-entry content | `public/chatgpt-pro/assets/archive.js` |
| Asset manifest | `public/chatgpt-pro/assets/manifest.json` |
| Content evidence and limits | `docs/portfolio-content-review.md` |
| Media provenance | `docs/portfolio-media.json` |
| Build decisions and browser verification | `docs/portfolio-build-spec.md` |
| Regression checks | `tests/portfolio.test.mjs` |

When editing the shared collection, update the minimal page's no-JavaScript archive as well. The main editorial summaries are deliberate selections from the collection. Do not turn research aims into results or invent missing paper/App Store links.

## Verification on 29 November 2026

- **14 automated tests pass.** They validate script syntax, same-origin asset/import closure, link and ARIA targets, unique archive IDs, reviewed URLs, content exclusions, and actual Canvas projection/lifecycle behavior in a Node VM.
- **Astro production build passes.** Its existing unrelated routes still emit a chunk-size advisory.
- Main page visually reviewed at 320px, 390px, 768px and 1440px iframe viewport widths in the real cloud browser. Final document scroll width equals client width at all four sizes. Classic scrollbars reduce the main document's usable width by 15px.
- Minimal page visually reviewed at 390px and 1440px, including all four original sculptures, archive search and detail views. No horizontal overflow at those widths.
- Actual browser interactions verified: mobile menu, project notes, search and category recovery, keyboard result focus, Enter, Escape and focus restoration, motion pause, and direct ARIADNE detail loading.
- The main browser's WebGL renderer is disabled. The still-life fallback was visually verified; GPU materials, GPU picking and frame rate were **not** visually verified in this environment. The minimal Canvas renderer was observed working.

No Lighthouse score, screen-reader certification or real-device GPU performance claim is made.

## Design origin and constraints

The user's Jonathan Mo workflow transcript informed the spec, personal media, implementation, responsive polish, verification and delivery process. Prior portfolio decisions supplied the content and two directions. Francisco Terpolilli's actual portfolio, https://frankterpo-portfolio.pages.dev/, informed the minimal interaction through the user's description and the earlier build's reference review. No hand, copied content, copied models or copied ASCII renderer is included.

Retained constraints: no phone number, home address, age, family details, third-party logos, invented achievements or em dashes. Event outcomes remain attributed to their organization. ARIADNE is research software; Noura is a safety-aware routing prototype; Virtual Cell Challenge exploration is not presented as a verified submission.
