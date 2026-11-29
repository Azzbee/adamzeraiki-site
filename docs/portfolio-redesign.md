# Portfolio redesign after first review

29 November 2026.

Historical status: this document records the rejected dark silver-sculpture variant; the current light playable-poster direction and its verification are documented in `docs/portfolio-playable-poster.md`.

## Reason for the change

The user rejected the deployed Working Atlas design. This revision prioritizes a recognizable person, a strong initial composition and a short selection of work. Passing functional tests alone did not establish the visual quality of the earlier page.

## Decisions

- Lead with Adam Zeraiki's name, using the existing licensed Instrument Sans.
- Use a restrained near-black surface and neutral silver/ice-blue object lighting. No purple gradient or stock hero image.
- Replace the still-life-first hero with an original Canvas 2D sculpture that works in the browser where WebGL was unavailable.
- Present four selected rows and move the complete collection behind an index.
- Keep descriptions short, attribution intact and all 34 entries reachable.
- Remove repeated slogans, the On the desk strip, decorative panels, long research/events sections and oversized contact treatment.
- Retain the separate minimal sentence/object experience.
- Use explicit SVG/CSS arrows after screenshots revealed missing font glyphs.
- Preserve the current Site audience and the repository's separate homepage.

The dark main page is a new design choice in response to the rejection. It is not represented as an earlier approved requirement; the original main-page brief in `SPEC.md` used light glass.

## Browser evidence

Managed Sites preview, inspected through CUA. Same-origin iframes exercise layout media queries, but do not emulate a physical phone's touch hardware.

| Main-page viewport | Document client width | Document scroll width |
| ---: | ---: | ---: |
| 320 | 305 | 305 |
| 390 | 375 | 375 |
| 768 | 753 | 753 |
| 1440 | 1425 | 1425 |

Classic scrollbars account for the 15px difference. Visual review covered the name/sculpture composition, mobile navigation, selected work and dialog styling. The sculpture is live Canvas drawing, not a static fallback.

Observed interactions include opening ARIADNE from its row, searching for the teaching-style paper, ArrowDown focus, Enter opening the paper, close/focus return, and sculpture pause/reset. A tablet adjustment keeps the sculpture inside its intended view.

## Automated verification

```bash
node --test tests/portfolio.test.mjs tests/sculpture.test.mjs
npm run build
git diff --check
```

The 14 portfolio tests and 9 renderer tests pass. The renderer checks finite projection and gradient coordinates, reduced-motion scheduling, pause/visibility, input behavior and cleanup. They do not measure actual device frame rate. The Astro build passes with an unrelated existing chunk-size advisory.

The previous implementation record, content review and media provenance remain historical evidence. This document describes the redesigned main page.
