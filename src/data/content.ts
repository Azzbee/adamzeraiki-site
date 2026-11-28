// Single source of truth for the site's copy. Every claim here comes from what Adam has
// stated. Do not add wins, numbers, titles or links that are not listed here.

export const person = {
  name: 'Adam Zeraiki',
  first: 'Adam',
  last: 'Zeraiki',
  oneLiner:
    'I build AI systems people actually use, run hackathons with Unaite and UTOPIA, and do research on how language models teach and how cells respond.',
  school: 'AIDAMS student at CentraleSupélec and ESSEC, Paris',
  email: 'adamzeraiki@gmail.com',
  links: {
    linkedin: 'https://www.linkedin.com/in/adam-zeraiki/',
    github: 'https://github.com/Azzbee',
  },
  now: [
    'Preparing the Paris hub of HackEurope 2027',
    'A pilot on whether weight-editing agents understand what they edit',
    'An entry for the Arc Virtual Cell Challenge 2026',
  ],
  roles: [
    'Board member, Unaite: the federation of nine student AI associations across eight French grandes écoles',
    'Président and head of hackathons, UTOPIA: ESSEC’s AI association, whose consulting arm builds AI automations for companies',
  ],
  languages: ['French', 'English', 'Arabic', 'learning Mandarin'],
  places: 'Paris, Dubai, London. Exchange at UCD, Dublin, in spring 2027.',
};

export type Item = {
  id: string;
  object: string;
  title: string;
  when: string;
  body: string;
  link?: { href: string; text: string };
  stats?: [string, string][];
  big?: string;
  tags?: string[];
};

export const built: Item[] = [
  {
    id: 'loreal',
    object: 'robot',
    title: 'Multi-agent orchestration at L’Oréal',
    when: 'Summer 2026, AI engineering intern, L’Oréal Beauty Tech',
    body: 'Built multi-agent orchestration systems for the IT supply chain team, plus the tools around them: an inbox triage assistant, a manager companion kit, and an AI literacy course for colleagues.',
    tags: ['Agents', 'Enterprise'],
  },
  {
    id: 'alfred',
    object: 'chat',
    title: 'Alfred',
    when: 'Production assistant on WhatsApp and WeCom',
    body: 'A multilingual assistant that works in French, English, Arabic and Mandarin. It plans, executes and renders each request, with policy and approval gates in between, and is covered by 347+ automated tests.',
    tags: ['Agents', 'Production'],
  },
  {
    id: 'surgical',
    object: 'scalpel',
    title: 'Surgical-tool recognition',
    when: 'Deployed at a hospital in Lviv, Ukraine',
    body: 'A computer vision system, built on YOLOv8, that recognises surgical instruments. It was delivered to and deployed at the hospital.',
    tags: ['Vision', 'Healthcare'],
  },
  {
    id: 'lattice',
    object: 'graph',
    title: 'Lattice',
    when: 'Scientific literature as a knowledge graph',
    body: 'Parses papers with GROBID and Docling, extracts structured claims with Claude, stores them in Neo4j and pgvector, and answers questions through agentic GraphRAG.',
    link: { href: 'https://github.com/Azzbee/Builddddd', text: 'Code on GitHub' },
    tags: ['GraphRAG', 'Research tools'],
  },
  {
    id: 'peakly',
    object: 'phone',
    title: 'Peakly',
    when: 'iOS app, live on the App Store',
    body: 'A productivity app for iPhone, built and shipped to the App Store.',
    tags: ['iOS'],
  },
  {
    id: 'noura',
    object: 'pin',
    title: 'Noura',
    when: 'Safer walking routes in Paris',
    body: 'A maps app that gives women the safest walking path, not just the fastest one.',
    link: { href: 'https://github.com/Azzbee/noura-safe-city-walks', text: 'Code on GitHub' },
    tags: ['Maps', 'Safety'],
  },
];

export const alsoBuilt =
  'Also: CNN-based defect detection at EDF R&D, and Zeraiki Labs, my studio building AI agents for companies.';

export const research: Item[] = [
  {
    id: 'teaching',
    object: 'paper',
    title: 'Mapping Teaching-Style Spectra in LLMs',
    when: 'Preprint, April 2026. With Lucas Jung (lead) and Rina Badariotti, supported by Inria',
    body: 'How do language models teach? We compared 13 models from OpenAI, Anthropic, Google, Mistral and others on seven pedagogical axes, using 1,000 questions across 10 university subjects and an LLM-as-judge setup validated with a second judge.',
    stats: [
      ['13', 'models'],
      ['7', 'teaching axes'],
      ['9,977', 'pairwise judgments'],
    ],
  },
  {
    id: 'skinperturb',
    object: 'cell',
    title: 'SkinPerturb',
    when: 'Solo project, entry for the Arc Virtual Cell Challenge 2026',
    body: 'A benchmark for predicting how skin cells respond to perturbations. Alongside it, I’m working towards a foundation model of how cells respond to stimuli, with the long-term aim of testing drugs in silico instead of on animals and tailoring treatment to a patient’s own cells.',
  },
  {
    id: 'weights',
    object: 'sliders',
    title: 'Do weight-editing agents understand what they edit?',
    when: 'In progress',
    body: 'An agent changes another model’s parameters for a target task, and we measure performance before and after. The pilot plants known faults to see whether the agent finds them. The aim is to make language models less of a black box.',
  },
];

export const events: Item[] = [
  {
    id: 'parisbuilds',
    object: 'trophy',
    title: 'Paris Builds',
    when: 'Unaite, 27–28 June 2026',
    body: 'A 36-hour hackathon for AI and robotics builders. Over 350 applications for 150 places. The final jury included Nicolas Dessaigne of Y Combinator, and two of the teams formed that weekend went on to join Y Combinator.',
    big: '36 teams, 36 hours',
    stats: [
      ['350+', 'applications'],
      ['150', 'builders'],
      ['36', 'teams'],
      ['2', 'teams into Y Combinator'],
    ],
  },
  {
    id: 'hackeurope',
    object: 'badge',
    title: 'HackEurope',
    when: 'Unaite, Paris hub',
    body: 'Over 1,000 builders across Paris, Dublin and Stockholm, with the Paris hub at CentraleSupélec. I’m now preparing the Paris hub for the 2027 edition.',
    stats: [['1,000+', 'builders, three cities']],
  },
  {
    id: 'voodoo',
    object: 'laptop',
    title: 'Hack Voodoo',
    when: 'Unaite with Anthropic and Voodoo, April 2026',
    body: '30 hours at Voodoo’s Paris headquarters, in teams of three, with every participant given access to Anthropic’s latest models.',
    stats: [['30', 'hours']],
  },
  {
    id: 'paperclub',
    object: 'microphone',
    title: 'Paper Club',
    when: 'Unaite talk series',
    body: 'Long-form sessions with one researcher at a time. For Emmanuel Ameisen of Anthropic, 176 people applied for 115 seats.',
    stats: [['176', 'applied for 115 seats']],
  },
];

export const elsewhere = [
  { id: 'chess', object: 'knight', title: 'Chess', body: 'Ask me for a game.' },
  { id: 'f1', object: 'f1', title: 'Formula 1', body: 'And the statistics behind it.', link: 'https://github.com/Azzbee/f1-statistical-analysis' },
  { id: 'mandarin', object: 'tile', title: 'Mandarin', body: 'Learning it, on top of French, English and Arabic.' },
  { id: 'places', object: 'globe', title: 'Paris, Dubai, London', body: 'Where my people are. Dublin next: exchange at UCD in spring 2027.' },
];

export const meta = {
  site: 'https://adamzeraiki.vercel.app',
  description:
    'Adam Zeraiki builds AI systems, runs student hackathons with Unaite and UTOPIA, and does research on language models and virtual cells. CentraleSupélec x ESSEC, Paris.',
};
