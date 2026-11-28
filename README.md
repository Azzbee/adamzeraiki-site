# adamzeraiki-site

Adam Zeraiki's personal site. Astro for the page, three.js for the 3D objects that float out of the hero and sit in the glass wells.

Every object is modelled in code (`src/scripts/objects.ts`), so the site ships no model files. One WebGL canvas draws all of them, each into the on-screen rectangle of its slot (`src/scripts/stage.ts`).

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
```

## Where things live

| What | File |
|---|---|
| Copy and page structure | `src/pages/index.astro` |
| Styles and design tokens | `src/styles/global.css` |
| 3D object models | `src/scripts/objects.ts` |
| Renderer, hero layout, interaction | `src/scripts/stage.ts` (`HERO` sets which objects float in the hero, where, and how big) |
| Decisions and definition of done | `SPEC.md` |
| Higgsfield prompts for every object | `higgsfield/prompts.json` |

## Swapping in Higgsfield renders

Each object has a ready prompt in `higgsfield/prompts.json`. With the Higgsfield connector in Claude:

1. Ask Claude to generate the objects you want from that file and remove their backgrounds.
2. Save each one as `public/objects/<id>.webp` (for example `public/objects/trophy.webp`).
3. Build. Any slot with a matching file shows the render instead of the live model; delete the file to switch back.

The hero objects stay live 3D, because they react to the cursor.

## Deploy

Pushed to GitHub and imported into Vercel, which detects Astro and redeploys on every push to `main`.

## Behaviour notes

- Objects lean towards the cursor; clicking or tapping one spins it (hero objects also show a label).
- Phones get fewer, smaller hero objects so the name stays clear.
- `prefers-reduced-motion` freezes all motion.
- Without WebGL, the wells fall back to plain glass panels and the text carries the page.
