# Spec: adamzeraiki-site

Personal portfolio for Adam Zeraiki. Built with the workflow from the "vibecoded site to polished portfolio" tutorial: interview, spec, build, generate assets, hill-climb against references, ship.

## Decisions from the interview (28 Nov 2026)

| Question | Decision |
|---|---|
| Media | Live 3D objects modelled in code (three.js) now. Every object has a Higgsfield prompt ready in `higgsfield/prompts.json`, so renders can replace or sit beside the code models once the Higgsfield account is topped up (balance was 0.25 credits). |
| Aesthetic | Light liquid glass, Apple-like: cool mist background, frosted glass surfaces, soft clay-coloured 3D objects, crisp type. No Inter, no purple gradients, no side tabs. |
| Objects | Hackathon trophy and laptop, cell and DNA strand, chess knight, F1 car, plus objects for the rest of Adam's world: event badge (hackathons organised), agent robot (things built with Claude and other models), chat bubble (Alfred), phone (Peakly), map pin (Noura), knowledge graph (Lattice), paper stack (LLM teaching-style research), Mandarin tile, globe (Paris, Dubai, London). |
| Hosting | New public repo `Azzbee/adamzeraiki-site`, deployed on Vercel at a free `.vercel.app` address. Custom domain later. |

## Stack

- Astro (static output) for pages and content.
- three.js for WebGL: one fixed canvas, one scene per object or group, each drawn into the screen rectangle of its DOM slot with scissor tests (the "multiple views, one renderer" pattern). Only views on screen are drawn.
- Schibsted Grotesk Variable, self-hosted via Fontsource.
- No UI framework, no Tailwind.

## Design tokens

- Mist `#EEF1F5` (page), Ink `#16233A` (text), Slate `#5B6577` (secondary text), Glass `rgba(255,255,255,.55)` + 24px blur + 1px white edge.
- Object clay colours: lilac `#B7A6FF`, mint `#95E0C4`, peach `#FFBFA3`, sky `#A6D3FF`, butter `#FFE38F`.
- Type: one family. Name in the hero at about 15vw, weight 800, tight tracking. Body 17–18px, line length under 70ch.
- Radii follow hierarchy: nav pill fully round, glass wells 28px, inline chips 10px.

## Page structure

1. Glass nav pill: name, Built, Research, Events, Elsewhere, Contact.
2. Hero: the name, huge, with objects floating in front of the letters. They lean towards the cursor and spin when clicked or tapped. A one-line description of what Adam does, and a small "Now" glass panel.
3. Built: rows (not identical cards), each with its own object in a glass well.
4. Research: the teaching-style paper with its numbers, SkinPerturb, weight-editing agents.
5. Events: roles at Unaite and UTOPIA, Paris Builds, HackEurope, Hack Voodoo, Paper Club.
6. Elsewhere: chess, F1, Mandarin, Paris / Dubai / London.
7. Contact: email, LinkedIn, GitHub.

## Behaviour

- Desktop: objects lean towards the cursor; clicking one spins it and shows its label.
- Mobile (no hover): objects drift on their own; tapping one spins it; labels are always visible under the section objects. Hero objects are fewer and smaller so the name stays readable.
- `prefers-reduced-motion`: objects hold still, posed at a flattering angle; no drifting.
- WebGL unavailable: wells fall back to a plain glass panel and the text still carries the page.

## Content rules

- Every claim comes from what Adam has stated. No invented wins, numbers or titles.
- Events are attributed to the organisation that owns them (Unaite or UTOPIA).
- No phone number, home address, age or family details on the public site.
- No em dashes anywhere in the copy.
- No third-party logos or brand marks drawn in 3D.

## Goal (definition of done)

The site meets the bar of the reference set (Apple product pages for glass and type, award-gallery personal sites for the interactive hero):
1. The hero reads instantly at 1440px and 390px, and the name is never hidden by objects.
2. Every object is recognisable in under a second.
3. Glass surfaces read as glass: blurred objects show through the nav as you scroll.
4. No layout overflow on mobile, visible keyboard focus, Lighthouse-level basics (titles, meta, alt text, contrast).
5. Screenshots at both widths are reviewed and every issue found is fixed before shipping.
