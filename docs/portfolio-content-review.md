# Portfolio content and verification review

Reviewed on 29 November 2026. This document records the evidence boundary for the
Working Atlas and its minimal companion. It does not certify every achievement
appearing in previously supplied personal copy.

## Source of personal content

The existing portfolio's `src/data/content.ts` identifies its copy as facts supplied
by Adam. The prior Working Atlas and minimal archive use that material. Retaining
it preserves the agreed personal scope, but copying a statement between pages is
not an independent check of that statement.

The review used these exact repository sources:

- Existing personal content: <https://github.com/Azzbee/adamzeraiki-site/blob/main/src/data/content.ts>
- Existing design and privacy constraints: <https://github.com/Azzbee/adamzeraiki-site/blob/chatgpt-pro/SPEC.md>
- Previous implementation and its testing limitations: <https://github.com/Azzbee/adamzeraiki-site/blob/chatgpt-pro/public/chatgpt-pro/README.md>
- Public profile: <https://github.com/Azzbee/Azzbee/blob/main/README.md>

The profile supplies the AIDAMS connection to CentraleSupelec and ESSEC, the
GitHub identity, LinkedIn profile and public contact email. It describes AI,
data science and full-stack work. The reviewed contact destinations are:

- <https://github.com/Azzbee>
- <https://www.linkedin.com/in/adam-zeraiki/>
- <mailto:adamzeraiki@gmail.com>

No phone number, home address, age, family details, client secrets, or unpublished
private-repository material is added to these portfolio pages.

## Public project checks

| Item | What the reviewed source supports | Limit |
| --- | --- | --- |
| Lattice | Scientific literature ingestion, structured PaperCards, a knowledge graph, GROBID, Docling, Neo4j, pgvector and conversational retrieval. | README claims about production readiness or test completeness were not independently executed in this content review. |
| Noura | A public frontend repository exists; the public profile describes safety-aware walking routes. | The frontend README is boilerplate. A route cannot be described as guaranteed safe or objectively the safest based on this evidence. |
| ARIADNE | Biological evidence exploration, a fixed ranking model, a bounded research agent and replayable evidence audits. | The repository explicitly separates evidence sensitivity from clinical efficacy or biological causality. |
| Formula 1 analysis | Statistics and machine-learning coursework, including hypothesis tests and regression. | The README explicitly says the race data are simulated. This is not evidence of real-world race prediction performance. |

Exact project sources:

- Lattice: <https://github.com/Azzbee/Builddddd/blob/claude/lattice-knowledge-graph-xtb761/README.md>
- Noura: <https://github.com/Azzbee/noura-safe-city-walks/blob/main/README.md>
- ARIADNE: <https://github.com/Azzbee/ariadne-bio/blob/main/README.md>
- F1 coursework: <https://github.com/Azzbee/f1-statistical-analysis/blob/master/README.md>

## Corrections and retained claims

**Virtual Cell Challenge:** describe SkinPerturb as research exploration or a
research benchmark associated with cellular perturbations. Earlier copy called it
a challenge entry. No final submission receipt or successfully packaged `.vcc`
artifact was established in this review, and earlier project context recorded a
rejected pilot. The updated portfolio must not imply a submitted or scored entry.

**Noura:** use safety-aware routing or exploration of safer walking routes. Avoid
the absolute phrase "the safest walking route" and any suggestion that the
portfolio itself verifies a safety guarantee.

**Research outcomes:** distinguish work in progress and long-term aims from
demonstrated results. Biological research here is not a claim of clinical
capability, validated treatment selection or a proven replacement for animal
testing. Weight-editing work remains an ongoing pilot.

**Retained user-supplied material:** L'Oreal and EDF work descriptions, the surgical
deployment in Lviv, Alfred's deployment and 347+ test count, Peakly's App Store
release, teaching-style research statistics and collaborators, organizational
roles, event figures, and future exchange plans are carried from the supplied
portfolio content. Their presence here does not mean they were independently
verified during this build.

**Missing destinations:** no paper URL, App Store URL, fabricated demo,
testimonial or achievement is invented to fill a gap. A description can remain
useful without a button when a real destination has not been established.

**Organizational attribution:** Unaite event outcomes belong to the collective.
UTOPIA roles and consulting activity remain attributed to UTOPIA. Avoid implying
that a collective event's outcome was produced by one person alone.

## Verification scope

Run the dependency-free checks with:

```sh
node --test tests/portfolio.test.mjs
```

The suite parses shipped classic JavaScript, ES modules, import maps and structured
data. It checks local asset and import resolution, duplicate IDs, ARIA references,
fragment links, reviewed external destinations, shared archive structure,
bidirectional variant navigation and the stated content constraints.

The actual minimal Canvas renderer runs in a Node VM against a drawing stub. The
checks exercise finite coordinates, four distinct sculptures, reduced-motion
behavior, frame scheduling, page visibility, touch gesture arbitration and
disposal. The stub does not claim to be a browser. It cannot establish visual
quality, screen-reader behavior, GPU correctness, real frame rate, mobile layout
or keyboard focus handling in an actual browser. Those need the separate browser
review recorded by the main implementation owner.

The earlier implementation recorded a browser with WebGL disabled. Its fallback
review and geometry checks must not be relabelled as GPU visual verification.

## Concurrent repository work

At the start of this review, `chatgpt-pro` pointed to
`ccbb5cd6623cd1744615ccd114d3faebb2a5437d`. The main branch had newer independent
work at `e10e9efdc40feeb356f6f35beafa705979cec2ec`, a "From A to Z" homepage.
The isolated portfolio improvements should preserve that concurrent main work.

The configured Vercel origin in `astro.config.mjs` is
<https://adamzeraiki.vercel.app>. Configuration alone is not deployment evidence.
Final delivery should identify the deployment actually observed by the build
owner, including its access scope and the version checked.
