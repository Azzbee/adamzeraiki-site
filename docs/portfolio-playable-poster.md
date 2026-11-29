# Portfolio: the playable poster

29 November 2026.

## Reason for the change

The user rejected both the warm Working Atlas and the subsequent dark page with a silver sculpture, asking for something iconic. This revision gives the main portfolio one personal, usable visual idea: a knight moves through selected work. The page leads with Adam Zeraiki's name and actual projects, while the board provides an optional way to explore them.

This is the current direction for `public/chatgpt-pro/`. The dark redesign is recorded in `docs/portfolio-redesign.md`. The repository's existing blue/yellow `src/pages/codex/knight-moves.astro` is a separate chess-puzzle variant. The new direction does not claim to introduce chess to the repository for the first time.

## Composition and identity

The first composition is a full-width name, followed by a large board on the left and an editorial project readout on the right. On narrow screens these elements stack. The name uses self-hosted Anton; body copy and controls use self-hosted Schibsted Grotesk. Their licenses ship beside the font files.

Ivory, ink and vermilion establish the main palette. The knight is an original SVG profile drawn in `assets/move-board.js`, with a restrained side edge and base. The board is rendered with DOM elements and CSS. There is no WebGL requirement, image-generation request, external chess engine or new generated-media expense. Previous media assets remain available as historical files but are not loaded by the main page.

The opening line is “AI systems. Research. Rooms full of builders.” The instruction is “Move the knight. Follow the work.” A compact desktop treatment applies at viewport heights of 950px or less so the name, board and controls can share shorter screens. The About section uses a right-angle route glyph related to the board's movement.

## Interaction and access to work

The knight starts on b1. The four destinations form a continuous legal route:

| Destination | Board code | Selected work | Display summary |
| --- | --- | --- | --- |
| c3 | AI | Alfred | A multilingual assistant with policy and approval gates. |
| d5 | BIO | ARIADNE Bio | A biomedical knowledge graph and evidence workbench. |
| f6 | IRL | Paris Builds | Unaite's 36-hour AI and robotics hackathon. |
| e4 | LLM | How models teach | Research on teaching styles across 13 language models. |

Alfred appears in the readout before play. The first arrival on c3 activates that readout even though the project is already visible. Subsequent project arrivals change the title, summary, coordinate and project link. All four projects also have direct links. Visitors can use the portfolio without moving the knight.

Legal destinations are marked. The board supports pointer input, arrow-key exploration, Enter or Space to move, undo and reset. Squares may be revisited. It has no score, timer, completion requirement or win condition. Reduced motion removes movement transitions and selects a project without waiting for an animation.

The complete 34-entry collection remains shared with the minimal experience. All work and Cmd/Ctrl+K open the dialog. Search, category filters, arrow-key result navigation, Enter, Escape, and return focus are retained. A backdrop dismissal requires both the pointerdown and click to occur outside the dialog bounds, preventing the opening gesture from immediately closing it.

The separate minimal experience retains its sentence navigation, original point-cloud objects and shareable entry links. The repository's separate homepage is preserved, and the existing hosted Site audience remains owner-only.

## Content boundaries

This is a presentation change, not a revision of the underlying achievements. The shared archive remains the content source. The teaching-style preprint retains its full title, Lucas Jung's lead attribution, Rina Badariotti's coauthorship and Inria support. Paris Builds is attributed to Unaite. ARIADNE Bio remains research software without clinical validation. Noura remains a safety-aware routing prototype, and Virtual Cell Challenge research exploration is not promoted into a verified submission.

Missing paper and App Store destinations remain absent. Public copy excludes phone number, home address, age, family details, third-party logos, invented achievements and em dashes.

## Browser verification

The following observations were made in the supported browser. Responsive-width measurements used same-origin iframes. Native accessibility controls were also used to activate the header collection control. These checks do not emulate a physical phone's touch hardware or certify screen-reader output.

| Check | Observed result |
| --- | --- |
| Four-project route | b1 → c3 → d5 → f6 → e4 moved the knight and selected each matching project readout. |
| Board keyboard access | Native arrow-key input moved focus b1 → b2 → b3 → c3; Enter moved the knight to c3 and selected Alfred. |
| Project details | Direct project links opened the correct collection detail. The teaching-style detail retained its preprint and contributor attribution. |
| Undo and reset | Board position and controls responded correctly. |
| Collection search | Searching for Noura found its entry. |
| Collection keyboard access | Ctrl+K opened the collection; Enter activated the header collection control. |
| Header collection control | Native accessibility activation opened the collection. |
| Outside dismissal | Clicking the backdrop closed the collection after the pointerdown-and-click guard was added. |

### Responsive widths

| Requested fixture width | Document client width | Document scroll width | Result |
| ---: | ---: | ---: | --- |
| 320px | 305px | 305px | No horizontal overflow. |
| 390px | 375px | 375px | No horizontal overflow. |
| 768px | 753px | 753px | No horizontal overflow. |

Classic scrollbars account for the 15px difference between fixture and document client width. These measurements establish horizontal fit at the stated widths; they are not physical-device tests. A final screenshot at 390px was also visually inspected with no layout issue observed.

### Final desktop composition checks

| Viewport | Final composition and height check | Client / scroll width |
| --- | --- | --- |
| 1440×900 | Initial board, controls and full-index link visible. The controls and full-index bottom measured 845.953px, inside the 900px viewport. | 1425px / 1425px |
| 1366×768 | Compact opening composition, including the initial knight and controls, visible. The controls bottom measured 744.8125px, inside the 768px viewport. | 1351px / 1351px |

## Automated verification

```bash
node --test tests/portfolio.test.mjs tests/move-board.test.mjs
npm run build
git diff --check
```

All 29 tests pass: 14 portfolio checks and 15 board checks. The portfolio checks cover shipped assets and scripts, content and link constraints, and the preserved minimal renderer. The board checks execute the shipped controller using controlled DOM events and browser timers. They cover legal moves at board boundaries, the four-project path, illegal selections, undo/reset, revisits, keyboard navigation, reduced motion, lifecycle cleanup and remount behavior.

The Astro build completes successfully with 13 generated routes. The existing chunk-size advisory remains. Neither the build nor the controlled-DOM tests establish visual quality, physical-device performance, a Lighthouse score or assistive-technology certification. Browser verification supplies the interaction and layout evidence listed above.

## Files introduced or used by this direction

| Purpose | File |
| --- | --- |
| Main page | `public/chatgpt-pro/index.html` |
| Poster layout and responsive treatment | `public/chatgpt-pro/assets/portfolio.css` |
| Project readout and board integration | `public/chatgpt-pro/assets/portfolio.js` |
| Original board and knight | `public/chatgpt-pro/assets/move-board.js` |
| Board appearance | `public/chatgpt-pro/assets/move-board.css` |
| Shared collection behavior | `public/chatgpt-pro/assets/atlas-search.js` |
| Shared 34-entry content | `public/chatgpt-pro/assets/archive.js` |
| Anton font and license | `public/chatgpt-pro/assets/anton-latin.woff2`, `public/chatgpt-pro/assets/ANTON-LICENSE.txt` |
| Schibsted Grotesk font and license | `public/chatgpt-pro/assets/schibsted-grotesk-latin.woff2`, `public/chatgpt-pro/assets/SCHIBSTED-LICENSE.txt` |
| Board verification | `tests/move-board.test.mjs` |
| Portfolio verification | `tests/portfolio.test.mjs` |
