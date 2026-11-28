// Every design direction being explored. The index page lists these.
export type Direction = { slug: string; title: string; by: 'Claude' | 'Codex'; idea: string };

export const directions: Direction[] = [
  { slug: '/', title: 'Studio (home page)', by: 'Claude', idea: 'Apple-style: photoreal objects burst out of the hero, then a Blender-rendered flythrough of his room plays as you scroll.' },
  { slug: '/specimen', title: 'Specimen', by: 'Claude', idea: 'A dark-field microscope: particles that become his name, a DNA helix, a network and a globe as you scroll.' },
  { slug: '/paddock', title: 'Paddock', by: 'Claude', idea: 'The site as F1 live timing: a timing tower, sector splits, and a car racing a circuit as you scroll.' },
  { slug: '/liquid', title: 'Liquid type', by: 'Claude', idea: 'Editorial and kinetic: his name melts under the cursor through a WebGL fluid shader.' },
  { slug: '/room', title: 'The room', by: 'Claude', idea: 'An isometric 3D diorama of his desk; the camera flies from object to object as you scroll.' },
  { slug: '/print', title: 'Print run', by: 'Claude', idea: 'A risograph poster studio: a live three-ink halftone print that slips out of register as you move.' },
  { slug: '/v1', title: 'Liquid glass (first version)', by: 'Claude', idea: 'The first build: light glass, clay objects floating over the name.' },
];
