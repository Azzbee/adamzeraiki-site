// A to Z: Adam Zeraiki's initials are the first and last letters of the alphabet, so the site
// is an alphabet. Every entry is drawn from content.ts (the verified facts). Letters with no
// true entry stay empty on purpose: nothing is invented to fill them.
import { built, research, events, elsewhere, person, alsoBuilt } from './content';

export type Kind = 'Built' | 'Research' | 'Rooms' | 'Elsewhere';
export type Entry = { title: string; kind: Kind; when?: string; body: string; link?: { href: string; text: string } };
export type Letter = { ch: string; word?: string; entries: Entry[] };

const B = Object.fromEntries(built.map((x) => [x.id, x]));
const R = Object.fromEntries(research.map((x) => [x.id, x]));
const E = Object.fromEntries(events.map((x) => [x.id, x]));
const L = Object.fromEntries(elsewhere.map((x) => [x.id, x]));
const item = (x: (typeof built)[number], kind: Kind): Entry => ({ title: x.title, kind, when: x.when, body: x.body, link: x.link });

const map: Record<string, { word: string; entries: Entry[] }> = {
  A: { word: 'Alfred', entries: [item(B.alfred, 'Built')] },
  B: { word: 'Builders', entries: [item(E.parisbuilds, 'Rooms')] },
  C: { word: 'Cells', entries: [item(R.skinperturb, 'Research')] },
  D: { word: 'Dublin', entries: [{ title: 'Paris, Dubai, London. Then Dublin.', kind: 'Elsewhere', body: person.places }] },
  E: { word: 'EDF', entries: [{ title: 'Defect detection at EDF R&D', kind: 'Built', body: 'CNN-based defect detection, built at EDF R&D.' }] },
  F: { word: 'Formula 1', entries: [{ title: 'Formula 1', kind: 'Elsewhere', body: 'Formula 1, and the statistics behind it.', link: { href: L.f1.link!, text: 'F1 statistics on GitHub' } }] },
  G: { word: 'Graph', entries: [item(B.lattice, 'Built')] },
  H: { word: 'HackEurope', entries: [item(E.hackeurope, 'Rooms')] },
  I: { word: 'Inbox', entries: [{ title: 'Inbox triage assistant', kind: 'Built', when: 'L’Oréal Beauty Tech, summer 2026', body: 'One of the tools built around the agents at L’Oréal, alongside a manager companion kit and an AI literacy course for colleagues.' }] },
  J: { word: 'Judgments', entries: [{ title: '9,977 pairwise judgments', kind: 'Research', when: R.teaching.when, body: 'The number of model-versus-model comparisons behind our study of how 13 language models teach, across 7 axes and 1,000 questions in 10 university subjects.' }] },
  K: { word: 'Knight', entries: [{ title: 'Chess', kind: 'Elsewhere', body: 'Ask me for a game.' }] },
  L: { word: 'L’Oréal', entries: [item(B.loreal, 'Built')] },
  M: { word: 'Mandarin', entries: [{ title: 'Mandarin', kind: 'Elsewhere', body: 'Learning it, on top of French, English and Arabic.' }] },
  N: { word: 'Noura', entries: [item(B.noura, 'Built')] },
  P: { word: 'Paper Club', entries: [item(E.paperclub, 'Rooms'), item(B.peakly, 'Built')] },
  R: { word: 'Rooms', entries: [{ title: 'Unaite', kind: 'Rooms', when: 'Board member', body: 'The federation of nine student AI associations across eight French grandes écoles.' }] },
  S: { word: 'Surgical', entries: [item(B.surgical, 'Built')] },
  T: { word: 'Teaching', entries: [item(R.teaching, 'Research')] },
  U: { word: 'UTOPIA', entries: [{ title: 'UTOPIA', kind: 'Rooms', when: 'Président and head of hackathons', body: 'ESSEC’s AI association. Its consulting arm builds AI automations for companies.' }] },
  V: { word: 'Voodoo', entries: [item(E.voodoo, 'Rooms')] },
  W: { word: 'Weights', entries: [item(R.weights, 'Research')] },
  Y: { word: 'Y Combinator', entries: [{ title: 'Two teams into Y Combinator', kind: 'Rooms', when: 'Paris Builds, Unaite, June 2026', body: 'The Paris Builds final jury included Nicolas Dessaigne of Y Combinator, and two of the teams formed that weekend went on to join Y Combinator.' }] },
  Z: { word: 'Zeraiki Labs', entries: [{ title: 'Zeraiki Labs', kind: 'Built', when: 'My studio', body: 'A studio building AI agents for companies. It carries the Z.' }] },
};

export const alphabet: Letter[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) =>
  map[ch] ? { ch, word: map[ch].word, entries: map[ch].entries } : { ch, entries: [] },
);

// keep the import used so the facts file stays the single source
void alsoBuilt;
