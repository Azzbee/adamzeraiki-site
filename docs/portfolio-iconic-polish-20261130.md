# Playable poster: continuation and interaction polish (30 November 2026)

## Scope and coordination

- Base: `chatgpt-pro` at `e50a7df6b0da05bf4f7eaab2431c25d32f595320`, the existing playable poster (PR #3).
- Working branch: `portfolio-iconic-polish-20261130`. A separate PR targets `chatgpt-pro` rather than `main`, keeping the user's existing draft PR intact.
- Another independent media PR (#2, `ai-media`) is open. None of its files were changed.
- No edits to the default Astro homepage, existing board engine, archive, or the minimal variant.

## Independent critique

The playable poster has a distinct initial composition: Anton name, warm ivory, red knight, tactile tilted board. It is not generic SaaS design. The existing board handles real knight legality, focus, history, and reduced motion. The prior 29-test suite and browser dimensions were documented by the previous iteration, not rerun here.

The first-run interaction still asks a visitor to understand knight moves before discovering the entire narrative. The large four-project list helps, but the board initially lacks a demonstrative path. On phones the project panel is below the board: a selected project is easy to miss after moving. The poster uses the knight as a strong identity motif, but its project previews remain deliberately brief and its art direction is not yet demonstrated at an award-gallery level by independent visual testing. That bar is subjective and should not be claimed from unit tests.

## Changes in this branch

1. An optional **Play the route / Stop the tour / Replay the route** control guides the existing knight across c3, d5, f6, and e4, without modifying `move-board.js`. It waits for the existing animation when appropriate, obeys reduced motion, resets before replay, and never starts without a visitor click. Tour progress shows four slim red segments.
2. **Manual board pointer or keyboard input stops the tour**. Opening project details or the full collection also stops it; hiding the document stops it. Timers and observers are cleared on page exit.
3. **Mobile project context** appears immediately below the board, with a synchronized title and direct link. It mirrors the live selected project by observing its text, not a separate invented content source. This avoids forcing visitors to scroll to the lower project panel to identify what the knight just reached.
4. Work rows have a stronger active marker and larger focus/hover affordance. A second keyboard skip link lets visitors bypass the chessboard directly.

## Verified in this pass

- Inspected remote `SPEC.md`, `CODEX_BRIEF.md`, current `index.html`, `portfolio.js`, `move-board.js`, `portfolio.css`, `archive.js`, and the existing move-board test suite.
- Checked the actual remote PR and branch head before writing.
- Parsed the new shipped JavaScript successfully with the JavaScript compiler.
- Executed the enhancement using an instrumented DOM/timer harness. Verified that the guided route is **c3 → d5 → f6 → e4**, that replay resets to move one, and that manual pointer input cancels remaining scheduled moves. The script initialized without exceptions.
- Verified that the new HTML references both additional assets, anchors the skip link to the project index, and preserves the existing script ordering.
- Neither the existing 29-test suite nor an Astro production build was rerun: the connected GitHub environment exposes source operations but not the original repository's runnable workspace in this session.

## Explicit limits / release gate

The current owner-private Sites deployment returns HTTP 401 to unauthenticated inspection, and the connected browser session was unavailable during this pass. Fresh pixel screenshots, CSS/layout checks at 390px / 1440px, physical touch testing, and accessibility verification therefore **remain unverified**. No production deployment was made. Before merging or publishing the branch, execute the existing tests and production build in a working checkout and inspect screenshots at 320, 390, 768, 1366×768, and 1440×900. Confirm the guided-tour bar and mobile selection do not cause vertical crowding or overflow on short screens. Preserve existing Site owner-only permissions.

The changes intentionally add no claims, payments, external assets, or contact details. All project data stays in the already-reviewed shared archive.
