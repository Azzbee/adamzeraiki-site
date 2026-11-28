# Brief for Codex: make Adam Zeraiki's personal site unforgettable

## The job

Adam has a working personal site in this repo (Astro + three.js, light "liquid glass" style). He finds it bland: it lacks taste, ambition and a wow moment. Your job is to build **one new, complete, bold direction** for the site, with its own concept, not a reskin.

Build it as a new Astro page at `src/pages/codex/<your-slug>.astro` (pick a short slug that names your concept). Everything the page needs (styles, scripts, assets) should live in or beside that page; you may add files under `src/codex/<your-slug>/` and `public/codex/<your-slug>/`. Do **not** modify or delete existing files outside those folders, except adding your page to the list in `src/data/directions.ts` if that file exists.

## Content: use only what is in `src/data/content.ts`

That file holds every fact Adam has verified: who he is, what he has built, his research, the events, his roles and his links. Import it (`import { person, built, research, events, elsewhere, meta } from '../../data/content'`). You can cut, reorder and reframe, but:

- Do not invent wins, numbers, job titles, testimonials or links.
- Events belong to the organisation named in `when` (Unaite or UTOPIA). Do not say Adam personally organised every event.
- No phone number, home address, age or family details.
- No em dashes anywhere in the copy. Use commas, colons or full stops.

## What "wow" means here

- One unforgettable idea taken from Adam's world: AI agents, AI x biology (cells, DNA, virtual cells), hackathons and rooms full of builders, chess, Formula 1, Paris / Dubai / London, Mandarin. Commit to it.
- A first screen that makes people stop: a real interaction, a shader, a simulation or a piece of motion design. Not a heading, an intro paragraph and some cards.
- Award-gallery level craft (think Awwwards site of the day): considered typography (not Inter, not Roboto), a committed palette, and smooth 60fps motion with `prefers-reduced-motion` respected.
- Works on a phone (390px wide) as well as on a 1440px desktop. No horizontal overflow.

Avoid: purple gradients, Inter, generic SaaS cards, glassmorphism everywhere, emoji icons, "01 / 02 / 03" numbering, an all-caps eyebrow above every heading.

## Tech

- Astro 7 and three.js are already installed. You may add npm packages if they earn their place (for example GSAP, Lenis, postprocessing), and keep the bundle reasonable.
- `npm run build` must pass.

## Already taken by Claude's own directions (do something different)

1. Specimen: particles morphing between his name, a DNA helix, a network and a globe.
2. Paddock: the site as F1 live timing.
3. Liquid type: editorial site with a WebGL fluid distortion on his name.
4. The room: an isometric 3D diorama of his desk.
