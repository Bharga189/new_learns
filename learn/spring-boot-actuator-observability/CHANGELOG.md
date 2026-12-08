# Changelog — Spring Boot Actuator + observability

## 2026-12-08 — readable on GitHub

- Each diagram page is now exported to a standalone `diagrams/*.svg`. GitHub renders SVG
  images and shows `.html` files as source, so the course's diagrams were invisible in the
  repository; `.mmd` files are not rendered there either.
- `diagrams/README.md` indexes the five previews with their captions and links to the
  animated page and the Mermaid source.
- `README.md` at the course root gives GitHub a landing page: start-here link, what is in
  the folder, and how to view the diagrams and `site.html`.

No course content changed in this pass; the previews are generated from the pages by
`agentic/examples/build_course_site.py`.

## 2026-12-08 — initial generation

- Topic: Spring Boot Actuator + observability
- Audience: senior engineer / architect
- Version researched: Spring Boot 4.2.x, with 3.5 migration notes
- Sources: 14 (9 official, 1 maintainer, 2 community, 2 reference/API)
- Reference pages: 10 (`docs/`: 8 modules + index + glossary)
- Diagrams: 5 animated pages + 5 Mermaid sources + 5 SVG previews
- Interview questions: 26 across screening / practitioner / senior-design / behavioural
- Learning path: 8 modules across 4 levels, 4 level projects

Left unverified (see `SOURCES.md` § Could not verify and `BRIEF.md` § Open questions):

- Default cardinality of the `uri` tag on `http.server.requests`.
- Whether a collector is preferable to direct export at any given scale (no official guidance
  found; presented as analysis only).
- Exact GA day of Spring Boot 4.0 across community sources.

Review status: `REVIEW.md` signed off 2026-12-08 by the AI agent that produced the course, at the
repository owner's request — this is **not** an independent human review. All P1 items are closed:
two overbroad claims were corrected, two uncited paragraphs gained the sources they already had,
and the remainder were non-claims (an analogy, advice, document conventions) or the community-
sourced 3.5 support window, re-checked against endoflife.date.

## Layout

This course lives at `learn/spring-boot-actuator-observability/`, matching the pipeline's
documented `learn/<slug>/` layout. A stray tracked file named `learn` (content: "learning")
previously occupied that path and had to be removed before the directory could exist.
