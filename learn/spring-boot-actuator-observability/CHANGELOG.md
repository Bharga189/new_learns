# Changelog — Spring Boot Actuator + observability

## 2026-12-08 — initial generation

- Topic: Spring Boot Actuator + observability
- Audience: senior engineer / architect
- Version researched: Spring Boot 4.2.x, with 3.5 migration notes
- Sources: 14 (9 official, 1 maintainer, 2 community, 2 reference/API)
- Reference pages: 10 (`docs/`: 8 modules + index + glossary)
- Diagrams: 5 animated pages + 5 Mermaid sources
- Interview questions: 26 across screening / practitioner / senior-design / behavioural
- Learning path: 8 modules across 4 levels, 4 level projects

Left unverified (see `SOURCES.md` § Could not verify and `BRIEF.md` § Open questions):

- Default cardinality of the `uri` tag on `http.server.requests`.
- Whether a collector is preferable to direct export at any given scale (no official guidance
  found; presented as analysis only).
- Exact GA day of Spring Boot 4.0 across community sources.

Review status: `REVIEW.md` generated but **not signed off**. The P1 list is the human half of
the pipeline and remains open; see that file for the outstanding claims.

## Layout

This course lives at `learn/spring-boot-actuator-observability/`, matching the pipeline's
documented `learn/<slug>/` layout. A stray tracked file named `learn` (content: "learning")
previously occupied that path and had to be removed before the directory could exist.
