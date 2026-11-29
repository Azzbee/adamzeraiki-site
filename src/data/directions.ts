// Every design direction being explored. The index page lists these.
export type Direction = { slug: string; title: string; by: 'Claude' | 'Codex' | 'ChatGPT Pro' | 'Gemini'; idea: string };

export const directions: Direction[] = [
  { slug: '/studio', title: 'Studio', by: 'Claude', idea: 'Apple-style: photoreal objects burst out of the hero, then a generated fly-through of a room plays as you scroll. Former home page.' },
  { slug: '/', title: 'From A to Z (home page)', by: 'Claude', idea: 'His initials are the first and last letters of the alphabet, so the site is an alphabet: every letter is something he built, ran, researched or loves, and any key on the keyboard jumps to it. Built in his own Frontier brand system.' },
  { slug: '/sentence', title: 'Sentence', by: 'Claude', idea: 'Minimal, in the spirit of Francisco Terpolilli’s site: one object drawn live in glyphs, steered by a sentence (I › build › Alfred), with a Cmd K palette that holds everything. The letters switch between Latin, Arabic and Chinese.' },
  { slug: '/specimen', title: 'Specimen', by: 'Claude', idea: 'A dark-field microscope: particles that become his name, a DNA helix, a network and a globe as you scroll.' },
  { slug: '/paddock', title: 'Paddock', by: 'Claude', idea: 'The site as F1 live timing: a timing tower, sector splits, and a car racing a circuit as you scroll.' },
  { slug: '/liquid', title: 'Liquid type', by: 'Claude', idea: 'Editorial and kinetic: his name melts under the cursor through a WebGL fluid shader.' },
  { slug: '/room', title: 'The room', by: 'Claude', idea: 'An isometric 3D diorama of his desk; the camera flies from object to object as you scroll.' },
  { slug: '/print', title: 'Print run', by: 'Claude', idea: 'A risograph poster studio: a live three-ink halftone print that slips out of register as you move.' },
  { slug: '/codex/switchyard', title: 'Switchyard', by: 'Codex', idea: 'Alfred’s workflow as a 3D conveyor: dispatch a task, it stops at the approval gate until you approve it.' },
  { slug: '/codex/living-patterns', title: 'Living Patterns', by: 'Codex', idea: 'A live reaction-diffusion field you seed by touch, around the virtual-cell research.' },
  { slug: '/codex/knight-moves', title: 'Knight Moves', by: 'Codex', idea: 'A cobalt chess poster you can play: find the shortest knight route.' },
  { slug: '/chatgpt-pro/', title: 'The Working Atlas', by: 'ChatGPT Pro', idea: 'ChatGPT 6 Pro’s recommendation: an editorial page with an explorable object collection (processor, living cell, loop, chess knight) and a short cinematic opening, with its own generated artwork.' },
  { slug: '/chatgpt-pro/minimal/', title: 'In a few words', by: 'ChatGPT Pro', idea: 'ChatGPT 6 Pro’s minimal variant: a first-person sentence picks one of four point-cloud sculptures, with a searchable Cmd K archive of 33 entries.' },
  { slug: '/gemini/v2/', title: 'Living index', by: 'Gemini', idea: 'Gemini 4 Neon, after its own research: one living 3D object in dotted characters, steered by an I > build / research / run / play sentence, with a Cmd K palette.' },
  { slug: '/gemini/v1/', title: 'X-Ray workbench', by: 'Gemini', idea: 'Gemini 4 Neon’s recommendation: an editorial monograph beside a 3D specimen you slice open live, surface on one side, wireframe internals on the other.' },
  { slug: '/v1', title: 'Liquid glass (first version)', by: 'Claude', idea: 'The first build: light glass, clay objects floating over the name.' },
];
