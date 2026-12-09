# Changelog — configuration server in microservice applications

## 2026-12-08 — initial generation

- Topic: configuration server in microservice applications (Spring Cloud Config)
- Audience: senior engineer / architect
- Version researched: Spring Cloud Config 5.1.0, shipped in Spring Cloud 2026.0.0
  (Paddington, Boot 4.2.0), with 2025.0/2025.1 support notes
- Sources: 18 (15 official reference/documentation pages, 2 official project/release pages,
  1 community support-date database)
- Reference pages: 11 (`docs/`: 9 modules + index + glossary)
- Diagrams: 5 animated pages + 5 Mermaid sources + 5 SVG previews
- Interview questions: 26 across screening / practitioner / senior-design / behavioural
- Learning path: 9 modules across 5 levels, 5 level projects

Left unverified (see `SOURCES.md` § Could not verify and `BRIEF.md` § Open questions):

- Any server-side latency or throughput figure — none exists in the sources, so the course
  contains no performance claims.
- Why the client's documented default label (`master`) differs from the Git backend's
  (`main` with a `master` fallback).
- The OSS end dates for 2025.0/2025.1 come from community support tracking; the official
  pages read publish the train/Boot mapping but not those dates.

## 2026-12-08 — review (agent, not independent)

Review status: `REVIEW.md` signed by the AI agent that produced the course, at the repository
owner's request — **not** an independent human review. All P1 items are closed (after
scanner calibration, one remained: the community support dates, verified against the cited
table with its provenance recorded). P2 (55) and P3 (12) remain open.

What the review corrected:

- Config version raised from 5.0.x to 5.1.0 after the 2026.0.0 release announcement listed
  Config 5.1.0 in the train; the retry rework is current behaviour, not preview.
- CVE-2026-59435 (credential leak via property source names, fixed in 5.1) added to the
  security page and the brief.
- Consul promoted from an unsourced bullet to a cited alternative [S17]; the train-to-Boot
  mapping now cites the official project page [S18].
- Four unsupported sentences gained a citation or an `(analysis)` marker.

Gate result after review: G1-G4 all pass (`--check` exit 0).
