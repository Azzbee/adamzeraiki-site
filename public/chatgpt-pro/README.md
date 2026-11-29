# Adam Zeraiki: The Working Atlas

Two complete, self-contained portfolio variants:

- Main: `/chatgpt-pro/`
- Minimal: `/chatgpt-pro/minimal/`

Open `index.html` directly, or serve it through the existing Astro project. CSS, application JavaScript, fonts and the original generated artwork are embedded. Three.js 0.170.0 and its RoomEnvironment module load from jsDelivr. Without WebGL or the CDN, the artwork and the entire readable portfolio remain available.

## Design decision

The selected direction is an editorial portfolio with an explorable object collection and a short cinematic opening. The processor represents useful systems; the living cell represents research; the loop represents communities; the chess knight leads to interests beyond the work. Selection changes the spatial composition and opens a factual note with a direct section link. Ordinary document navigation reaches the same content.

The palette uses warm paper, charcoal, olive and vermilion. Instrument Serif and Instrument Sans are embedded with their OFL notices in the HTML. The artwork is an original generated visual study, not a photograph of personal possessions or a scientific illustration. All personal facts are limited to those supplied in the request.

### Directions compared

| Direction | Strength | Tradeoff for this profile | Decision |
| --- | --- | --- | --- |
| Walkable or drivable world | Exploration can become a compelling demonstration of real-time interaction craft | Navigation can delay research and technical evidence, and requires a much larger spatial content system | Keep the sense of discovery without making locomotion compulsory |
| Refined minimal site with one signature object and on-demand archive | A clear personal motif can make a small interface memorable; the visitor chooses what to inspect | Most evidence is hidden until a visitor asks for it | Built as the second variant; its focused interaction informs the main editorial page |
| Scroll-driven cinematic story | Can connect systems, biology and communities through pacing and depth | A long fixed sequence can become tiring or obscure facts | Use for the short opening, then let the document breathe |

### Concrete research and sources

1. **Bruno Simon**: https://bruno-simon.com/ and the creator's account at https://www.awwwards.com/brunos-portfolio-case-study.html. The navigable world demonstrates the author's interactive graphics expertise; it includes project interaction, multiple input methods and extensive mobile/performance work. His official Awwwards listing verifies Site of the Day, 21 January 2026: https://www.awwwards.com/sites/brunos-portfolio.
2. **FWA context**: Bruno's primary announcement reports FWA of the Year and People's Choice for the 2025 awards: https://bsky.app/profile/bruno-simon.bsky.social/post/3mchgaaul522x. The linked official archive was inaccessible during research, so this award statement is attributed to the creator.
3. **Francisco Terpolilli's actual portfolio**, corrected by the user: https://frankterpo-portfolio.pages.dev/. The live page was opened and its breadcrumb dropdown and command palette were tested. It combines a black field, one live rotating ASCII pinch-hand, an identity breadcrumb, and a Cmd/Ctrl+K menu. The served code uses CPU triangle rasterization to ASCII. Its strength is the relationship between a personal motif and an otherwise restrained interface. The separate solar-system demo at https://liard-seven.vercel.app/ was also studied, but is not the personal-portfolio reference for direction (b).
4. **Brandon Yasin**: https://brandonyasin.com/ and the creators' Codrops account at https://tympanus.net/codrops/2026/11/04/brandon-yasin-portfolio/. A book metaphor connects editorial design and the spatial page-navigation interaction.
5. **Podium**: creator-written Codrops case study at https://tympanus.net/codrops/2026/06/23/podium-building-a-website-where-running-becomes-storytelling/. Pacing, directional transitions and typographic restraint preserve the subject's rhythm.
6. **Arnaud Rocca**: https://tympanus.net/codrops/2026/03/31/arnaud-roccas-portfolio-from-a-gsap-powered-motion-system-to-fluid-webgl/. Its documented reduced-motion alternative, keyboard equivalence and no-JavaScript content informed the accessibility approach.
7. **Rauno Freiberg, Designing Depth**: https://rauno.me/craft/depth. Depth and choreography should communicate the subject and relationships rather than add unrelated decoration.

These sources informed the interaction choices. No code, models, design assets, copy or logos were copied from the reference sites.

## Interaction and accessibility

- Native scrolling and persistent chapter navigation.
- Bounded mouse orbit and horizontal-touch orbit; vertical touch remains page scrolling.
- Click/tap the processor, cell, loop or knight to inspect its topic.
- Named topic buttons provide keyboard and touch equivalents.
- Zoom controls and a complete reset for view and selection.
- No wheel interception, custom cursor replacement, autoplay audio or loading gate.
- `prefers-reduced-motion` stops ambient motion, scroll choreography and animated camera changes. Explicit user manipulation applies immediate poses. A manual motion control is also present.
- The WebGL loop pauses while hidden or offscreen. Pixel density is capped.
- Native disclosure rows and a modal dialog with Escape closure and focus return.
- Embedded-artwork fallback, functional document content without JavaScript, visible focus states, copy-email with a selectable-text fallback.

## Verification

- Existing repository `npm run build`: passes. Astro's existing other routes report a chunk-size warning; this new static page does not add a bundled chunk.
- Inline JavaScript syntax, unique IDs and internal fragment destinations: checked.
- Browser-reviewed 1440px and 390px frames: no horizontal document overflow. The browser's classic scrollbar leaves 1425px and 375px of content width respectively, and `scrollWidth` matches `clientWidth` at each.
- Mobile menu and chapter navigation: checked.
- Object selection notes, native project disclosure, project dialog, Escape closure and focus restoration: checked.
- All supplied facts, credits, status qualifiers and event attribution: independently reviewed.
- No em dashes, phone number, fabricated testimonials, invented achievements or third-party logos.
- Actual Three.js geometry/camera/raycast logic was exercised with a stub renderer at desktop and mobile sizes. All four picks, zoom bounds, drag-versus-click filtering, reset and motion-off poses passed.

### Verification limit

The available browser reports `GL_RENDERER = Disabled` and cannot create a WebGL context. The fallback was visually tested, but the GPU-rendered materials, direct GPU interaction and frame rate could not be visually verified in that browser. The same environment also fails to render the solar-system demo. The actual ASCII-hand reference and our software-rendered minimal variant both render in this environment. Source and interaction logic checks do not replace GPU visual QA.

## Deployment scope

Both additions live on the requested `chatgpt-pro` branch, at `public/chatgpt-pro/index.html` and `public/chatgpt-pro/minimal/index.html`. No existing page was replaced and no merge was performed.

## Minimal variant: In a few words

The second page is deliberately sparse. A changing first-person sentence selects one of four original point-cloud sculptures: a processor for build, a cell for research, a gathering of connected figures for run, and a chess knight for play. The sculpture, caption and archive destination change together. All models and rendering code are original; the reference's hand, copy, models and ASCII renderer were not reused.

The visible archive button and Cmd/Ctrl+K shortcut open a searchable native dialog. Its 33 entries cover all supplied projects, research, current work, roles, Unaite events, interests, education and contacts. Search includes descriptions and tags, so a query such as Lviv finds the hospital computer-vision project. Each result opens readable notes with only known links. The L'Oréal inbox assistant, manager companion kit and AI literacy course have their own searchable entries. No paper URL or App Store URL was invented.

The four sculptures use Canvas 2D software projection, directional lighting and depth shading. No WebGL, external library, model or asset request is required. Fonts, data, CSS and JavaScript are embedded in the HTML. Dragging changes the view, the Reassemble button or Space triggers a restrained particle burst, and mode changes morph between objects. System reduced motion and the manual pause control disable idle motion and interpolation; explicit changes render immediately.

### Minimal verification

- Real browser visual review of all four rendered sculptures, including the mobile composition.
- 390px and 1440px frames: document scrollWidth equals clientWidth, with no horizontal overflow.
- Keyboard verb selection, project search, Enter to open a result, native dialog, Escape and focus restoration verified.
- Mobile archive and detail view verified. Manual motion pause verified.
- Full supplied-fact coverage, status qualifiers, event ownership and known links reviewed.
- Renderer coordinate and reduced-motion tests pass; no idle RAF under reduced motion.
- A no-JavaScript archive remains available below the static composition.
