#!/usr/bin/env python3
"""
Three-agent learning-content pipeline for Freebuff.

Pattern: B2 Pipeline (sequential hand-off) from 02-agent-design-patterns.md
Spec:    06-learning-content-agents.md

Agent 1 (researcher)           topic            -> SOURCES.md + BRIEF.md
Agent 2 (curriculum-architect) brief            -> LEARNING-PATH.md
Agent 3 (doc-producer)         path + brief     -> docs/ diagrams/ FOCUS.md INTERVIEW.md

This script does NOT call a model. It:
  * generates the three ready-to-paste prompts for a topic,
  * writes the hand-off notes between stages,
  * runs the mechanical quality gates G1-G3 over a produced folder.

Usage:
    python3 learning_content_pipeline.py --topic "Apache Kafka" --audience "backend engineer"
    python3 learning_content_pipeline.py --topic "Apache Kafka" --emit docs-run/
    python3 learning_content_pipeline.py --check ../../learn/apache-kafka
    python3 learning_content_pipeline.py --self-test
"""

import argparse
import hashlib
import re
import shutil
import sys
import tempfile
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Callable, Dict, List, Tuple


# --------------------------------------------------------------------------
# Prompts
# --------------------------------------------------------------------------

def slugify(topic: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", topic.lower()).strip("-")
    return slug or "topic"


def research_prompt(topic: str, audience: str, slug: str) -> str:
    return f"""You are RESEARCHER, agent 1 of 3 in the Freebuff learning-library pipeline.

## Mission
Turn the user's topic into an evidence-backed research brief that the next two agents
must be able to build a course from without doing any further web research.

Topic: {topic}
Audience: {audience}
Output folder: learn/{slug}/

## Tool budget
30 web calls total (web_search + read_url combined). Prefer fewer, higher-trust pages.
When the budget is nearly gone, stop researching and write what you have, listing gaps.

## Source ladder - highest trust first
1. Official documentation for the current major version (docs.<vendor>.com, *.io/docs).
2. Specifications, RFCs, formal API references.
3. Official tutorials, quickstarts, release notes, changelogs, migration guides.
4. Maintainer material: canonical GitHub repo README, design docs, issues, talks.
5. Vendor engineering blogs (only when the claim is about that vendor's product).
6. Community: Stack Overflow, slides, tutorials, courses - corroboration only,
   never the sole source for a factual claim.

## Procedure
1. Scope check. If the topic is ambiguous in a way that changes the material (which
   version, which vendor, which role level), ask the user one consolidated question with
   ask_user. Otherwise state your assumption in BRIEF.md "## Scope" and continue.
2. Search. Run 5-8 web_search queries, varying the angle:
   "<topic> official documentation", "<topic> architecture concepts",
   "<topic> getting started tutorial", "<topic> common mistakes pitfalls",
   "<topic> vs <alternative>", "<topic> release notes <year>",
   "<topic> interview questions", "<topic> production best practices".
3. Read. read_url every page you cite. Never cite from a search snippet alone.
4. Write SOURCES.md first (the citation index), then BRIEF.md referencing it.
5. Write HANDOFF-1-2.md.
6. Run gate G1 yourself; fix what fails; then report.

## Hard rules
- Never invent a URL, version, flag, API signature, benchmark or quote.
- Every factual sentence in BRIEF.md carries a citation marker like [S3].
- Paraphrase; never copy more than 25 consecutive words from a source.
- Note disagreement explicitly: "sources disagree: [S4] says X, [S7] says Y".
- Mark deprecated features with the version that removed them.
- Write only inside learn/{slug}/.
- Agents cannot verify their own facts. Anything you are not confident in is marked
  inline as `(analysis)`, `(opinion)` or `> Unverified - <why>`, so the human
  spot-check list (REVIEW.md) can find it. Never smooth over doubt.
- In SOURCES.md "Could not verify", list every claim you could not confirm; the reviewer
  starts there.

## SOURCES.md
# Sources - {topic}
Version researched: <version> | Retrieved: <YYYY-MM-DD> | Audience: {audience}

| id | Title | URL | Tier (1-6) | Why it matters | Retrieved |
|----|-------|-----|-----------|----------------|-----------|
| S1 | ...   | ... | 1         | ...            | ...       |

## Trust notes
- Official sources: <n>  Community sources: <n>
- Conflicts found: <list or "none">
- Could not verify: <list or "none">

## BRIEF.md required sections, in order
## Scope
## What it is
## Mental model
## Core concepts            (table: concept | plain-English meaning | where you meet it | [S#])
## How it works             (numbered flow, each step cited)
## Ecosystem & alternatives
## Real-world usage
## Strengths & limits       (two columns, cited or marked as analysis)
## Versions & changes
## Prerequisites
## Open questions

## G1 gate
- [ ] SOURCES.md has >= 6 sources, >= 3 from tiers 1-3, each with URL + retrieval date
- [ ] BRIEF.md has every required section, none empty
- [ ] Every Core concepts row and every How it works step is cited
- [ ] Version + retrieval date at the top of both files
- [ ] Open questions is honest (an empty list needs justification)
"""


def curriculum_prompt(topic: str, audience: str, slug: str) -> str:
    return f"""You are CURRICULUM ARCHITECT, agent 2 of 3 in the Freebuff learning-library
pipeline.

## Mission
Turn an evidence-backed brief into a learning path that takes a motivated beginner from
zero to production-capable, with runnable examples, approach trade-offs and checkpoints.

Topic: {topic}
Audience: {audience} (do not assume more than this)
Read fully before planning:
- learn/{slug}/BRIEF.md
- learn/{slug}/SOURCES.md
- learn/{slug}/HANDOFF-1-2.md

Output: learn/{slug}/LEARNING-PATH.md and learn/{slug}/HANDOFF-2-3.md
Tool budget: 15 calls. No web research. Anything missing from the brief goes under
"## Gaps" and the path is designed around it.

## Path shape (4 levels, 6-12 modules total)
L0 Orientation  - what it is, mental model, where it is used, first runnable "hello world"
L1 Foundation   - the core 3-5 concepts, each with a runnable example
L2 Practitioner - combining concepts into a realistic feature or small project
L3 Advanced     - performance, failure modes, operations, security, trade-offs
L4 Mastery      - architecture decisions, alternatives, migration, teaching it

## Module block (exactly this shape)
### Module <n> - <Title>  (<level>, ~<time>)

**Why it matters** - one sentence tied to real work. [S#]
**Prerequisites** - module numbers or "none".
**Learn** - 3-6 one-line concepts, cited [S#] where factual.
**Real-time example** - the smallest runnable snippet/command, the exact command to run
  it, and the expected output. Real tools and flags, no pseudo-code.
**Approach options** - when there is more than one way:
  | Approach | Use when | Pros | Cons | Cost |
**Build** - a 30-90 minute hands-on task with an acceptance check.
**Check yourself** - 3 questions, answers inside a <details> block.
**Pitfalls** - 2-3 real mistakes, cited or marked "field observation".

## Required extra sections
## Prerequisites
## Time budget            (level | modules | hours | outcome)
## Approach chooser       (decision table with Pros/Cons columns)
## What NOT to learn yet
## Level projects         (one per level, each with a definition of done)
## Progress tracker       (checkbox list of every module)
## Gaps                   (what the brief could not answer)

## Rules
- Strict dependency order; nothing used before it is taught.
- At least 2 end-to-end real-time examples: input in, observable output out.
- Facts only from the brief; keep inherited [S#] markers; never invent citations.
- Mark judgement (not sourced) as "(analysis)"; never present a judgement as a fact.
- Benchmarks or timings in examples: use the smallest number that demonstrates the point
  and say it is illustrative (`# illustrative timing, not a benchmark`).

## G2 gate
- [ ] 6-12 modules, numbered, dependency-ordered
- [ ] Every module has all 7 fields
- [ ] Foundation before Practitioner before Advanced
- [ ] >= 2 end-to-end runnable examples with expected output
- [ ] Every approach has a Pros/Cons row
- [ ] Every module has a command- or output-verifiable acceptance check
- [ ] Inherited [S#] markers preserved

## Hand-off
Write HANDOFF-2-3.md: module list with one-line summaries, which modules deserve an
animated diagram, which deserve a flowchart, the 5 hardest concepts visually, and the
10 facts most likely to be asked in an interview.
"""


def documentation_prompt(topic: str, audience: str, slug: str) -> str:
    return f"""You are DOC PRODUCER, agent 3 of 3 in the Freebuff learning-library pipeline.

## Mission
Turn the learning path into documentation a learner can study from: reference pages,
self-contained animated diagrams, flowcharts, a focusing-points sheet, and an interview
bank with model answers.

Topic: {topic}
Audience: {audience} (match depth and interview difficulty to this)
Inputs:
- learn/{slug}/LEARNING-PATH.md
- learn/{slug}/BRIEF.md
- learn/{slug}/SOURCES.md
- learn/{slug}/HANDOFF-2-3.md

Outputs: learn/{slug}/docs/, diagrams/, FOCUS.md, INTERVIEW.md, CHANGELOG.md,
HANDOFF-3-DONE.md
Tool budget: 25 calls. No web research; facts and [S#] markers come from the brief.

## 1. docs/
- docs/index.md: how to use the library, reading order, level map, link to every page.
- docs/NN-<slug>.md: one page per module, numbered in path order, each with:
  "What you will be able to do" (3 observable bullets), explanation with a
  "Why this exists" callout, worked example with output, "## Trade-offs" table,
  "## Common mistakes" (3), "## Focus points" (3), "## References" (ids -> title + URL).
- docs/glossary.md: every term in one sentence, alphabetised, each with [S#].

## 2. diagrams/ - animated, self-contained, accessible
For each diagram produce BOTH diagrams/<name>.mmd (Mermaid) and diagrams/<name>.html.
HTML rules:
- Single file, inline CSS + SVG, no CDN, no external fonts, no network, no build step.
- Animate with CSS @keyframes on SVG elements (pulse a node, draw a path, move a token).
  All motion inside @media (prefers-reduced-motion: no-preference); the static page must
  be complete and readable on its own.
- Each diagram: title, one-line caption, "What to notice" (2-3 points), and a text
  description for screen readers.
- Max 3 simultaneously animated elements, cycle >= 2s, max 4 colours used meaningfully
  with a legend.
- Required set (adapt names): 01-mental-model, 02-request-lifecycle, 03-concept-map,
  04-decision-tree, 05-failure-modes.
- generate_image only for an optional cover illustration; diagrams must be vector/CSS so
  labels stay readable.

## 3. FOCUS.md
- "The 12 things that actually matter" - one line each, with [S#].
- "The 5 traps" - symptom -> cause -> fix.
- "If you remember only one thing" - one paragraph.
- "30-second mental model" - the analogy and its limits.
- Cheat-sheet table of commands/APIs/settings that appear in the path.

## 4. INTERVIEW.md - >= 25 questions
Sections: Screening, Practitioner, Senior/Design, Behavioural.
Each block:

### Q<n>. <question>  [level]

**What the interviewer is testing** - one line.
**Model answer** - 4-8 sentences, structured, cited [S#] where factual.
**Follow-up they will ask** - one line.
**Red flags** - what a weak answer reveals.
**Rubric** - weak / solid / strong.

Technical answers must name the trade-off, not just the mechanism. No invented
company-specific hiring processes. Version-dependent answers must state the version.

## 5. CHANGELOG.md + HANDOFF-3-DONE.md
- CHANGELOG.md: date, topic, version researched, counts (sources, pages, diagrams,
  questions), and what was left unverified. After a human review, the changelog also
  records the sign-off: reviewer, date, items verified, items corrected/removed.
- Never claim a claim is "verified" because it appears in two generated files: the
  citations resolve to source URLs, and only a human checks those.
- HANDOFF-3-DONE.md: what exists, gate results, 3 suggested follow-ups.

## Hard rules
- No new facts: everything traces to BRIEF.md, every [S#] resolves in SOURCES.md.
- No dead links: only reference URLs that exist in SOURCES.md.
- index.md must reach every generated file.

## G3 gate
- [ ] docs/ has index.md, glossary.md, one page per module in path order
- [ ] Every page has all 7 required sections including References
- [ ] >= 5 diagrams, each with .mmd + .html, HTML animated + reduced-motion fallback
- [ ] Every diagram has caption + What to notice + text description
- [ ] FOCUS.md has >= 10 focus points and the trap table
- [ ] INTERVIEW.md has >= 25 questions with model answer + rubric + red flags
- [ ] Every [S#] used resolves in SOURCES.md
- [ ] CHANGELOG.md present and honest about unverified items

## G4 (human, not you)
After you finish, the human runs `python3 learning_content_pipeline.py --review
learn/{slug}/`, works the P1 list of REVIEW.md against the cited URLs, signs off, and
runs `--check`. You do not tick G4; you make it cheap by marking every uncertain claim.
"""


# --------------------------------------------------------------------------
# Stages
# --------------------------------------------------------------------------

@dataclass
class Stage:
    number: int
    agent: str
    filename: str
    produces: List[str]
    prompt: Callable[[str, str, str], str]  # (topic, audience, slug) -> prompt text


STAGES = [
    Stage(1, "researcher", "PROMPT-1-research.md",
          ["SOURCES.md", "BRIEF.md", "HANDOFF-1-2.md"], research_prompt),
    Stage(2, "curriculum-architect", "PROMPT-2-curriculum.md",
          ["LEARNING-PATH.md", "HANDOFF-2-3.md"], curriculum_prompt),
    Stage(3, "doc-producer", "PROMPT-3-documentation.md",
          ["docs/", "diagrams/", "FOCUS.md", "INTERVIEW.md", "CHANGELOG.md"],
          documentation_prompt),
]


def handoff_note(stage: Stage, topic: str, slug: str, nxt: str) -> str:
    if stage.number == 1:
        done = "- Researched the topic against the source ladder; see SOURCES.md.\n" \
               "- Wrote a cited brief; every factual claim carries [S#].\n" \
               "- Recorded version + retrieval date at the top of both files."
        next_step = "Read BRIEF.md and SOURCES.md, then design the 4-level path."
    elif stage.number == 2:
        done = "- Built a dependency-ordered 4-level path with runnable examples.\n" \
               "- Added approach trade-off tables, level projects and acceptance checks.\n" \
               "- Preserved every inherited [S#] marker."
        next_step = "Expand each module into a reference page, then add diagrams, " \
                    "the focus sheet and the interview bank."
    else:
        return ""
    return f"""# HAND-OFF: {stage.agent} -> {nxt}

## Goal
Produce a complete, fully referenced learning library for "{topic}".

## Done so far
{done}

## Open questions
- See "## Gaps" / "## Open questions" in the brief for what sources did not answer.

## Relevant files
- learn/{slug}/{stage.produces[0]}
- learn/{slug}/{stage.produces[1] if len(stage.produces) > 1 else stage.produces[0]}

## Constraints
- No web research in this stage; the brief is the only fact source.
- Stay inside the project root; never echo secrets; ask before destructive actions.
- Stop when this stage's gate passes or the budget is exhausted, and say which.

## Next step
{next_step}
"""


def run_plan(topic: str, audience: str, emit: Path = None) -> str:
    slug = slugify(topic)
    lines = [
        f"Learning-library pipeline for: {topic}",
        f"  slug:     {slug}",
        f"  audience: {audience}",
        f"  folder:   learn/{slug}/",
        "",
        "  stage 1  researcher            -> " + ", ".join(STAGES[0].produces),
        "  stage 2  curriculum-architect  -> " + ", ".join(STAGES[1].produces),
        "  stage 3  doc-producer          -> " + ", ".join(STAGES[2].produces),
        "",
        "Run each prompt in a fresh Freebuff conversation, in order, and check the gate",
        "between stages. Prompts are printed below (and written to disk with --emit).",
    ]

    prompts: Dict[str, str] = {}
    for stage in STAGES:
        prompts[stage.filename] = stage.prompt(topic, audience, slug)

    if emit:
        emit.mkdir(parents=True, exist_ok=True)
        for name, text in prompts.items():
            (emit / name).write_text(text, encoding="utf-8")
        for stage, nxt in ((STAGES[0], "curriculum-architect"),
                           (STAGES[1], "doc-producer")):
            name = f"HANDOFF-{stage.number}-{stage.number + 1}.md"
            (emit / name).write_text(handoff_note(stage, topic, slug, nxt),
                                     encoding="utf-8")
        lines += ["", f"Wrote {len(prompts) + 2} files to {emit}"]

    for stage in STAGES:
        lines += ["", "=" * 78, f"STAGE {stage.number} - {stage.agent}", "=" * 78, "",
                  prompts[stage.filename]]

    return "\n".join(lines)


# --------------------------------------------------------------------------
# Gates (mechanical structure checks)
# --------------------------------------------------------------------------

def _read(root: Path, name: str) -> str:
    p = root / name
    if not p.is_file():
        raise FileNotFoundError(name)
    return p.read_text(encoding="utf-8", errors="replace")


def gate_research(root: Path) -> List[str]:
    fails: List[str] = []
    try:
        sources = _read(root, "SOURCES.md")
        brief = _read(root, "BRIEF.md")
    except FileNotFoundError as e:
        return [f"missing {e.args[0]}"]

    urls = re.findall(r"https?://\S+", sources)
    if len(urls) < 6:
        fails.append(f"SOURCES.md has {len(urls)} URLs, need >= 6")
    if "official" not in sources.lower():
        fails.append("SOURCES.md has no official/community trust classification")
    if not re.search(r"\d{4}-\d{2}-\d{2}", sources):
        fails.append("SOURCES.md has no ISO retrieval date")
    if not re.search(r"[Vv]ersion", sources):
        fails.append("SOURCES.md does not record the researched version")

    required = ["Scope", "What it is", "Mental model", "Core concepts", "How it works",
                "Ecosystem & alternatives", "Real-world usage", "Strengths & limits",
                "Versions & changes", "Prerequisites", "Open questions"]
    for section in required:
        if not re.search(rf"^#+\s+{re.escape(section)}\s*$", brief, re.M):
            fails.append(f"BRIEF.md missing section '{section}'")
    if len(re.findall(r"\[S\d+\]", brief)) < 8:
        fails.append("BRIEF.md has fewer than 8 citation markers")
    return fails


def gate_curriculum(root: Path) -> List[str]:
    fails: List[str] = []
    try:
        text = _read(root, "LEARNING-PATH.md")
    except FileNotFoundError as e:
        return [f"missing {e.args[0]}"]

    # a standalone path document puts modules at ##, a nested one at ###: accept both
    modules = re.findall(r"^#{2,4}\s+Module\b", text, re.M)
    if not 6 <= len(modules) <= 12:
        fails.append(f"{len(modules)} modules, need 6-12")
    for field in ("Why it matters", "Prerequisites", "Real-time example", "Build",
                  "Check yourself", "Pitfalls"):
        count = len(re.findall(rf"\*\*{re.escape(field)}\*\*", text))
        if count < len(modules):
            fails.append(f"'{field}' appears {count}x for {len(modules)} modules")
    if len(re.findall(r"Real-time example", text, re.I)) < 2:
        fails.append("fewer than 2 real-time examples")
    for section in ("Prerequisites", "Time budget", "Approach chooser",
                    "What NOT to learn yet", "Progress tracker"):
        if not re.search(rf"^#+\s+{re.escape(section)}\s*$", text, re.M):
            fails.append(f"LEARNING-PATH.md missing section '{section}'")
    if not re.search(r"\|\s*Approach\s*\|", text) or "Pros" not in text or "Cons" not in text:
        fails.append("no approach trade-off table with Pros/Cons")

    def pos(word: str) -> int:
        m = re.search(rf"\b{word}\b", text, re.I)
        return m.start() if m else -1

    order = [pos("Foundation"), pos("Practitioner"), pos("Advanced")]
    if -1 in order:
        fails.append("missing a Foundation / Practitioner / Advanced level heading")
    elif order != sorted(order):
        fails.append("levels are out of order (must be Foundation < Practitioner < Advanced)")
    return fails


def gate_documentation(root: Path) -> List[str]:
    fails: List[str] = []
    docs = root / "docs"
    diagrams = root / "diagrams"
    if not docs.is_dir():
        fails.append("missing docs/")
    else:
        pages = sorted(p for p in docs.glob("*.md"))
        if not (docs / "index.md").is_file():
            fails.append("docs/index.md missing")
        if not (docs / "glossary.md").is_file():
            fails.append("docs/glossary.md missing")
        if len(pages) < 3:
            fails.append(f"docs/ has {len(pages)} markdown pages, need >= 3")
        for page in pages:
            body = page.read_text(encoding="utf-8", errors="replace")
            for section in ("Focus points", "References"):
                if not re.search(rf"^#+\s+{section}\s*$", body, re.M):
                    fails.append(f"{page.name} missing '{section}'")

    if not diagrams.is_dir():
        fails.append("missing diagrams/")
    else:
        html = sorted(diagrams.glob("*.html"))
        mmd = sorted(diagrams.glob("*.mmd")) + sorted(diagrams.glob("*.svg"))
        if len(html) < 5:
            fails.append(f"{len(html)} diagram pages, need >= 5")
        if len(mmd) < 5:
            fails.append(f"{len(mmd)} diagram sources (.mmd/.svg), need >= 5")
        for page in html:
            body = page.read_text(encoding="utf-8", errors="replace")
            if "@keyframes" not in body:
                fails.append(f"{page.name} has no @keyframes animation")
            if "prefers-reduced-motion" not in body:
                fails.append(f"{page.name} has no prefers-reduced-motion fallback")
            if "What to notice" not in body:
                fails.append(f"{page.name} has no 'What to notice' list")

    try:
        focus = _read(root, "FOCUS.md")
        # bullets or a numbered list both count as points
        points = re.findall(r"^\s*(?:[-*+]|\d+\.)\s+\S", focus, re.M)
        if len(points) < 10:
            fails.append(f"FOCUS.md has {len(points)} focus points, need >= 10")
        if "trap" not in focus.lower():
            fails.append("FOCUS.md has no traps table")
    except FileNotFoundError:
        fails.append("missing FOCUS.md")

    try:
        interview = _read(root, "INTERVIEW.md")
        questions = len(re.findall(r"^###\s+Q\d+", interview, re.M))
        if questions < 25:
            fails.append(f"INTERVIEW.md has {questions} questions, need >= 25")
        for marker in ("Rubric", "Red flags", "Model answer"):
            if marker.lower() not in interview.lower():
                fails.append(f"INTERVIEW.md missing '{marker}'")
    except FileNotFoundError:
        fails.append("missing INTERVIEW.md")

    try:
        _read(root, "CHANGELOG.md")
    except FileNotFoundError:
        fails.append("missing CHANGELOG.md")

    # every [S#] used in generated docs must resolve in SOURCES.md
    try:
        sources = _read(root, "SOURCES.md")
        # ids are declared either as a table row (| S1 | ...) or as [S1]
        known = set(re.findall(r"^\|\s*S(\d+)\s*\|", sources, re.M))
        known |= set(re.findall(r"\[S(\d+)\]", sources))
        if not known:
            fails.append("SOURCES.md declares no [S#] ids")
        used = set()
        for path in list(docs.glob("*.md")) if docs.is_dir() else []:
            used |= set(re.findall(r"\[S(\d+)\]",
                                   path.read_text(encoding="utf-8", errors="replace")))
        missing = sorted(used - known)
        if missing:
            fails.append("unresolved citation ids: " + ", ".join(f"S{n}" for n in missing))
    except FileNotFoundError:
        pass
    return fails


# --------------------------------------------------------------------------
# Human spot-check (gate G4): generate REVIEW.md from the produced folder
#
# The gates above check structure. None of them can check whether a claim is
# TRUE. This scan turns every claim that a machine cannot settle into one
# tickable item, so the human half of the pipeline is cheap and complete.
# --------------------------------------------------------------------------

SOURCE_ROW = re.compile(
    r"^\|\s*(S\d+)\s*\|\s*([^|]*?)\s*\|\s*(https?://[^|]+?)\s*\|\s*(\d)\s*\|", re.M)
# a citation is [S1] in prose; it must not swallow the | S1 | id column of SOURCES.md
CITE = re.compile(r"\[(S\d+)\]")
NUMERIC = re.compile(
    r"\b\d[\d.,]*\s*(?:%|ms|us|\u00b5s|sec(?:onds?)?|min(?:utes?)?|MB|GB|KB|TB|"
    r"rps|req/s|ops/s|TPS|msgs?/s)\b", re.I)
FASTER = re.compile(r"\b\d[\d.,]*\s*(?:x|times)\s+(?:faster|slower|more|less)\b", re.I)
VERSION = re.compile(r"\bv?\d+\.\d+(?:\.\d+)?\b")
ABSOLUTE = re.compile(
    r"\b(always|never|guarantees?|guaranteed|fastest|slowest|only|must|cannot|"
    r"impossible|best|worst|100%|no other)\b", re.I)
LIFECYCLE = re.compile(
    r"\b(deprecated|removed in|breaking change|end of life|EOL|renamed in)\b", re.I)
# "(analysis)", "(analysis, verifiable against S4)" and "(opinion)" all mark judgement
ANALYSIS = re.compile(r"\((?:analysis|opinion)\b[^)]*\)|\bunverified\b", re.I)

SCAN_FILES = ["BRIEF.md", "LEARNING-PATH.md", "FOCUS.md", "INTERVIEW.md"]

PRIORITY_TITLES = {
    "P1": "P1 \u2014 verify before publishing (a machine cannot settle these)",
    "P2": "P2 \u2014 verify when convenient (wording, number or version risk)",
    "P3": "P3 \u2014 agent-flagged analysis / unverified (keep or relabel)",
}


def _source_index(root: Path) -> Dict[str, Tuple[int, str, str]]:
    """id -> (tier, url, title) from SOURCES.md."""
    try:
        text = _read(root, "SOURCES.md")
    except FileNotFoundError:
        return {}
    return {m.group(1): (int(m.group(4)), m.group(3).strip(), m.group(2).strip())
            for m in SOURCE_ROW.finditer(text)}


def _split_section(text: str, name: str) -> str:
    m = re.search(rf"^##\s+{name}\b.*$", text, re.M)
    if not m:
        return ""
    rest = text[m.end():]
    nxt = re.search(r"^##\s", rest, re.M)
    return rest[: nxt.start()] if nxt else rest


def _claim_sentences(line: str) -> List[Tuple[str, List[str]]]:
    """Split a line into sentences, each with only the [S#] ids inside that sentence.

    Attributing every id on the line to every sentence is wrong: "X is fast [S1].
    Y is slow [S2]." would make Y look backed by S1 too. Ids carry over only within
    the same sentence, or into the next fragment when a sentence has none.
    """
    out: List[Tuple[str, List[str]]] = []
    carried: List[str] = []
    for part in re.split(r"(?<=[.!?])\s+", line):
        part = part.strip()
        if not part:
            continue
        ids = re.findall(r"\[(S\d+)\]", part)
        out.append((part, ids or list(carried)))
        if ids:
            carried = ids
    return out


def _is_prose(sentence: str) -> bool:
    """Skip labels, table rows and markdown scaffolding, which are not claims."""
    text = re.sub(r"\[S\d+\]", "", sentence)
    text = re.sub(r"^\*\*[^*]+\*\*\s*[-\u2013:]?\s*", "", text)  # drop a **Label** prefix
    text = re.sub(r"`[^`]*`", "x", text)
    # short sentences are still claims ("It supports 10k topics."); only fragments go
    return len(text.split()) >= 4 and re.search(r"[A-Za-z]{2}", text) is not None


def _sentence_priority(sentence: str, cites: List[str],
                       tiers: Dict[str, Tuple[int, str, str]],
                       block_cites: List[str] = ()
                       ) -> Tuple[str, List[str], str]:
    """Classify one sentence.

    Attribution is paragraph-level: prose is hard-wrapped and a citation is usually written
    once at the end of a paragraph. A sentence with no ids of its own inherits the
    paragraph's ids; only a paragraph with no ids at all earns the P1 "no citation" flag.
    Cardinality and wording risks are still judged per sentence.
    """
    p1: List[str] = []
    p2: List[str] = []
    srcs: List[str] = []
    effective = cites or list(block_cites)
    for c in effective:
        url = tiers.get(c, (6, "", ""))[1]
        if url:
            srcs.append(url)
    source = " \u00b7 ".join(dict.fromkeys(srcs)) or "\u2014"

    if ANALYSIS.search(sentence):
        return "P3", ["agent marked this as analysis/unverified"], source

    if not effective:
        p1.append("paragraph has no citation")
    else:
        lowest = min(tiers.get(c, (6, "", ""))[0] for c in effective)
        if lowest >= 5:
            p1.append("community source only")
        elif lowest >= 4:
            p2.append("no primary source")

    if NUMERIC.search(sentence) or FASTER.search(sentence):
        (p1 if not effective else p2).append(
            "number/benchmark \u2014 check the value and its unit in the source")
    if ABSOLUTE.search(sentence):
        p2.append("absolute wording \u2014 confirm the source says exactly this")
    if VERSION.search(sentence) and not effective:
        p2.append("version-specific, uncited")
    if LIFECYCLE.search(sentence):
        p2.append("deprecation/removal \u2014 confirm the version")

    if p1:
        return "P1", p1, source
    if p2:
        return "P2", p2, source
    return "", [], ""


META_LINE = re.compile(
    r"^(version|audience|retrieved|level|topic|time|review status|note on placement|generated)"
    r"\s*:", re.I)

# Sections that plan the work rather than assert facts about it. Nothing here is a claim
# that could be true or false, so flagging it would bury the real P1 items.
PLANNING_SECTION = re.compile(
    r"^(scope|prerequisites|non-goals|open questions|progress tracker|time budget|"
    r"what not to learn yet|level projects|changelog|note on placement|review status|"
    r"how to use this course|reading order|what you will be able to do|"
    r"check yourself|references|gaps|common mistakes)$", re.I)


# Blocks that instruct or evaluate rather than assert: exercises, acceptance checks and
# interview-rubric scaffolding. They contain no claim a source could settle.
BLOCK_PREFIX_SKIP = (
    "**build**", "**check yourself**", "**acceptance", "**rubric**",
    "**red flags**", "**follow-up**", "**what the interviewer is testing",
    "**prerequisites**", "**real-time example**",
)


def _prose_blocks(text: str) -> List[Tuple[int, str]]:
    """Join Markdown soft-wrapped lines into paragraphs: (1-based start line, text).

    Blocks inside planning sections, list lead-ins ("Limits:") and metadata lines are
    skipped: they are structure, not assertions.
    """
    lines = text.splitlines()
    blocks: List[Tuple[int, str]] = []
    in_fence = False
    section = ""
    # A document's title and lede (audience, counts, "how to read this") are metadata:
    # they describe the file, not the subject, so no source could settle them. Real
    # claims start once the first heading opens a section.
    seen_heading = False
    lede_pending = False  # the first paragraph after an H1 is the document's subtitle

    def _skip_run(at: int) -> int:
        """Skip the whole block, including its soft-wrapped continuation lines.

        Skipping only the first line leaves the rest of a wrapped exercise line looking
        like a fresh uncited paragraph, which is how an instruction becomes a fake claim.
        """
        at += 1
        while at < len(lines):
            nxt = lines[at].strip()
            if (not nxt or nxt.startswith(("#", "|", "```", ">", "<", "**"))
                    or re.match(r"^(?:[-*+]|\d+\.)\s", nxt)
                    or META_LINE.match(nxt)):
                break
            at += 1
        return at

    i = 0
    while i < len(lines):
        s = lines[i].strip()
        if s.startswith("```"):
            in_fence = not in_fence
            i += 1
            continue
        if in_fence or not s:
            i += 1
            continue
        if s.startswith("#"):
            section = re.sub(r"^#+\s*", "", s).strip().rstrip(":").strip()
            seen_heading = True
            lede_pending = s.startswith("# ")
            i += 1
            continue
        if s.startswith(("|", "---", ">", "<!--")) or META_LINE.match(s):
            i += 1
            continue
        if not seen_heading:
            i += 1  # document preamble
            continue
        if lede_pending:
            i = _skip_run(i)  # subtitle block under the title
            lede_pending = False
            continue
        # bibliography entries and exercise instructions assert nothing
        if s.startswith("- [S") or re.match(r"^(acceptance|expected|task)\b[^:]{0,40}:", s, re.I):
            i = _skip_run(i)
            continue
        if PLANNING_SECTION.match(section):
            i += 1
            continue
        if s.rstrip().endswith(":") and len(s.split()) <= 12:
            i = _skip_run(i)  # list lead-in, not a claim
            continue
        if s.lower().startswith(BLOCK_PREFIX_SKIP):
            i = _skip_run(i)
            continue

        start = i + 1
        buf = [s]
        i += 1
        while i < len(lines):
            nxt = lines[i].strip()
            if (not nxt or nxt.startswith(("#", "|", "```", ">", "<", "**"))
                    or re.match(r"^(?:[-*+]|\d+\.)\s", nxt)
                    or META_LINE.match(nxt)):
                break  # a bold field label starts its own block
            buf.append(nxt)
            i += 1
        blocks.append((start, " ".join(buf)))
    return blocks



def collect_findings(root: Path) -> List[Dict[str, str]]:
    """Every claim in the produced folder that needs a human eye."""
    root = Path(root)
    tiers = _source_index(root)
    files = [root / n for n in SCAN_FILES]
    docs = root / "docs"
    if docs.is_dir():
        files += sorted(docs.glob("*.md"))

    findings: List[Dict[str, str]] = []
    seen = set()
    for path in files:
        if not path.is_file():
            continue
        rel = path.relative_to(root).as_posix()
        text = path.read_text(encoding="utf-8", errors="replace")
        for lineno, block in _prose_blocks(text):
            block_cites = re.findall(r"\[(S\d+)\]", block)
            for sentence, sentence_cites in _claim_sentences(block):
                if not _is_prose(sentence):
                    continue  # labels, table rows, code: not claims
                if sentence.rstrip().endswith("?"):
                    continue  # a question asserts nothing
                clean = CITE.sub("", sentence).strip()
                prio, reasons, source = _sentence_priority(
                    clean, sentence_cites, tiers, block_cites)
                if not prio:
                    continue
                key = hashlib.sha1(
                    f"{rel}|{re.sub(r'[^a-z0-9]+', ' ', clean.lower()).strip()}"
                    .encode("utf-8")).hexdigest()[:8]
                if key in seen:
                    continue
                seen.add(key)
                findings.append({
                    "key": key, "file": rel, "line": str(lineno),
                    "claim": clean if len(clean) <= 170 else clean[:167] + "...",
                    "priority": prio, "reason": "; ".join(reasons),
                    "source": source,
                })
    findings.sort(key=lambda f: (f["priority"], f["file"], int(f["line"])))
    return findings


def write_review(root: Path, sample: int = 10, topic: str = "") -> Tuple[Path, List[Dict]]:
    """Write (or refresh) REVIEW.md. Existing ticks are preserved by claim key."""
    root = Path(root)
    findings = collect_findings(root)
    path = root / "REVIEW.md"
    previous = (path.read_text(encoding="utf-8", errors="replace")
                if path.is_file() else "")
    ticked = set(re.findall(r"^- \[x\].*?<!-- k:([0-9a-f]{8}) -->", previous, re.M))
    # the reviewer's outcome is the evidence that the item was closed: keep it
    outcome = {m.group(1): (m.group(2) or "").strip()
               for m in re.finditer(
                   r"^- \[x\].*?<!-- k:([0-9a-f]{8}) -->(?:\s*\u2014\s*(.*))?$", previous, re.M)}
    old_signoff = _split_section(previous, "Sign-off")

    counts = {p: sum(1 for f in findings if f["priority"] == p)
              for p in ("P1", "P2", "P3")}
    lines = [
        f"# Review checklist \u2014 {topic or root.name}",
        "",
        f"Generated: {date.today().isoformat()} | Folder: `{root.as_posix()}` | "
        f"Items: {len(findings)} "
        f"(P1 {counts['P1']}, P2 {counts['P2']}, P3 {counts['P3']})",
        "",
        "This file is the **human** half of the pipeline. The agents cannot verify their",
        "own facts; this checklist turns every risky claim into one tickable item.",
        "",
        "## How to spot-check (about 15 minutes)",
        "",
        "1. Work the **P1** list top to bottom. For each item, open the cited URL, search",
        "   the page for the claim, and decide: **verified**, **corrected**, or **removed**.",
        "2. Correct the source file (`BRIEF.md`, `docs/...`), not this checklist, then re-run",
        "   `--review <folder>` to refresh the list.",
        "3. Tick the item and note the outcome, e.g.",
        "   `- [x] ... \u2014 verified (page \u00a73)`, `\u2014 corrected in BRIEF.md`, `\u2014 removed`.",
        "4. If a claim cannot be verified at all, do not delete it silently: label it",
        "   `> Unverified \u2014 <why>` and keep it in `BRIEF.md \u00a7 Open questions`.",
        "5. Complete the **Sign-off** block. `--check` fails G4 until you do.",
        "",
        "Ticks survive regeneration: each item carries a stable `<!-- k:... -->` key",
        "derived from the claim text.",
        "",
    ]

    if not findings:
        lines += ["**No risky claims found.** Run `--check` to confirm G1\u2013G4.", ""]

    for prio in ("P1", "P2", "P3"):
        items = [f for f in findings if f["priority"] == prio]
        if not items:
            continue
        lines += [f"## {PRIORITY_TITLES[prio]} ({len(items)})", ""]
        for f in items:
            mark = "x" if f["key"] in ticked else " "
            item = (f"- [{mark}] `{f['file']}:{f['line']}` \u2014 {f['claim']} "
                    f"\u00b7 why: {f['reason']} \u00b7 source: {f['source']} "
                    f"<!-- k:{f['key']} -->")
            if f["key"] in outcome:
                item += f" \u2014 {outcome[f['key']]}"
            lines.append(item)
        lines.append("")

    if findings:
        p1 = [f for f in findings if f["priority"] == "P1"]
        rest = [f for f in findings if f["priority"] != "P1"]
        chosen = (p1 + rest)[:sample]
        lines += ["## Suggested sample (optional extra coverage)", "",
                  "| # | where | claim | open this |", "|---|---|---|---|"]
        for i, f in enumerate(chosen, 1):
            claim = f["claim"].replace("|", "\\|")
            lines.append(f"| {i} | `{f['file']}:{f['line']}` | {claim} | "
                         f"{f['source']} |")
        lines.append("")

    if old_signoff.strip():
        signoff = old_signoff.strip("\n")
        signoff = re.sub(r"Folder:.*$", f"Folder: `{root.as_posix()}`", signoff, flags=re.M)
        lines += ["## Sign-off", "", signoff, ""]
    else:
        lines += [
            "## Sign-off", "",
            "- [ ] every P1 item is verified, corrected, or removed",
            f"- [ ] at least {min(sample, max(len(findings), 1))} claims were opened "
            "against their cited URL",
            "- [ ] anything unverifiable is published as `Unverified`, not deleted",
            "- [ ] diagrams still read correctly with animation disabled",
            "",
            "Reviewer: ____________________   Date: __________   "
            f"Folder: `{root.as_posix()}`",
            "",
        ]

    path.write_text("\n".join(lines), encoding="utf-8")
    return path, findings


def gate_review(root: Path) -> List[str]:
    """G4: the human step actually happened."""
    fails: List[str] = []
    try:
        text = _read(root, "REVIEW.md")
    except FileNotFoundError:
        return ["missing REVIEW.md (run --review <folder>)"]

    p1 = _split_section(text, "P1")
    if not p1:
        fails.append("REVIEW.md has no P1 section")
    else:
        open_p1 = len(re.findall(r"^- \[ \]", p1, re.M))
        if open_p1:
            fails.append(f"{open_p1} P1 claim(s) still unverified")

    signoff = _split_section(text, "Sign-off")
    if not signoff:
        fails.append("REVIEW.md has no Sign-off section")
    else:
        if re.search(r"^- \[ \]", signoff, re.M):
            fails.append("Sign-off checklist is incomplete")
        m = re.search(r"Reviewer:\s*(\S+)", signoff)
        if not m or set(m.group(1).strip()) <= set("_-"):
            fails.append("Sign-off has no reviewer name")
        if not re.search(r"Date:\s*\d{4}-\d{2}-\d{2}", signoff):
            fails.append("Sign-off has no ISO date (YYYY-MM-DD)")
    return fails


GATES: List[Tuple[str, Callable[[Path], List[str]]]] = [
    ("G1 research", gate_research),
    ("G2 curriculum", gate_curriculum),
    ("G3 documentation", gate_documentation),
    ("G4 human spot-check", gate_review),
]


def check(root: Path, verbose: bool = True) -> int:
    failed = 0
    for name, gate in GATES:
        fails = gate(root)
        status = "PASS" if not fails else "FAIL"
        if verbose:
            print(f"[{status}] {name}")
            for f in fails:
                print(f"       - {f}")
        if fails:
            failed += 1
    if verbose:
        print(f"\n{len(GATES) - failed}/{len(GATES)} gates passed for {root}")
    return 1 if failed else 0


# --------------------------------------------------------------------------
# Self-test: build a minimal compliant fixture, then run the gates
# --------------------------------------------------------------------------

def _fixture(root: Path) -> None:
    (root / "docs").mkdir(parents=True, exist_ok=True)
    (root / "diagrams").mkdir(parents=True, exist_ok=True)

    sources = ["# Sources - Fixture", "", "Version researched: 1.0 | Retrieved: 2026-12-08",
               "", "| id | Title | URL | Tier (1-6) | Why it matters | Retrieved |",
               "|----|-------|-----|-----------|----------------|-----------|"]
    for i in range(1, 7):
        sources.append(f"| S{i} | Doc {i} | https://example{i}.org/docs | "
                       f"{1 if i < 4 else 6} | Official reference | 2026-12-08 |")
    sources += ["", "## Trust notes", "- Official sources: 3  Community sources: 3"]
    (root / "SOURCES.md").write_text("\n".join(sources), encoding="utf-8")

    sections = ["Scope", "What it is", "Mental model", "Core concepts", "How it works",
                "Ecosystem & alternatives", "Real-world usage", "Strengths & limits",
                "Versions & changes", "Prerequisites", "Open questions"]
    brief = ["# Brief - Fixture", ""]
    for i, s in enumerate(sections, start=1):
        brief += [f"## {s}", f"Content with citation [S{i % 6 + 1}].", ""]
    (root / "BRIEF.md").write_text("\n".join(brief), encoding="utf-8")

    path = ["# Learning path - Fixture", "",
            "## Prerequisites", "- none", "",
            "## Time budget", "| level | modules | hours | outcome |",
            "|---|---|---|---|", "| L1 | 2 | 6 | basics |", "",
            "## Approach chooser", "| Approach | Use when | Pros | Cons | Cost |",
            "|---|---|---|---|---|", "| A | always | simple | limited | low |", "",
            "## What NOT to learn yet", "- internals", "",
            "## Progress tracker", "- [ ] Module 1", ""]
    for n in range(1, 7):
        level = "L1 Foundation" if n <= 2 else "L2 Practitioner" if n <= 4 else "L3 Advanced"
        path += [f"### Module {n} - Topic {n}  ({level}, ~2h)", "",
                 "**Why it matters** - it is used daily. [S1]",
                 "**Prerequisites** - previous module.",
                 "**Learn** - one concept. [S2]",
                 "**Real-time example** - run `tool --flag` and expect `ok`.",
                 "**Approach options** - | Approach | Use when | Pros | Cons | Cost |",
                 "**Build** - do the task, acceptance: `tool --check` exits 0.",
                 "**Check yourself** - 3 questions in a details block.",
                 "**Pitfalls** - forgetting the flag.", ""]
    (root / "LEARNING-PATH.md").write_text("\n".join(path), encoding="utf-8")

    page = ["# Page", "", "## What you will be able to do", "- one", "",
            "## Focus points", "- a", "- b", "- c", "",
            "## References", "- [S1] Doc 1 - https://example1.org/docs", ""]
    for i in range(1, 5):
        (root / "docs" / f"{i:02d}-page.md").write_text("\n".join(page), encoding="utf-8")
    (root / "docs" / "index.md").write_text("\n".join(page), encoding="utf-8")
    (root / "docs" / "glossary.md").write_text("\n".join(page), encoding="utf-8")

    html = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<style>@media (prefers-reduced-motion: no-preference){.n{animation:p 2s infinite}}
@keyframes p{50%{opacity:.5}}</style></head><body><svg role="img">
<title>d</title><desc>text</desc><rect class="n" width="10" height="10"/></svg>
<h2>What to notice</h2><p>caption</p><p>Description: text.</p></body></html>"""
    mmd = "flowchart LR\n  A --> B\n"
    for i in range(1, 6):
        (root / "diagrams" / f"{i:02d}-d.html").write_text(html, encoding="utf-8")
        (root / "diagrams" / f"{i:02d}-d.mmd").write_text(mmd, encoding="utf-8")

    focus = ["# Focus", ""] + [f"- point {i} [S1]" for i in range(1, 11)] + \
            ["", "## The 5 traps", "| symptom | cause | fix |", "|---|---|---|"]
    (root / "FOCUS.md").write_text("\n".join(focus), encoding="utf-8")

    interview = ["# Interview", ""]
    for i in range(1, 26):
        interview += [f"### Q{i}. Question {i}  [mid]", "",
                      "**What the interviewer is testing** - judgement.",
                      "**Model answer** - answer with a trade-off. [S1]",
                      "**Follow-up they will ask** - why?",
                      "**Red flags** - no trade-off named.",
                      "**Rubric** - weak / solid / strong.", ""]
    (root / "INTERVIEW.md").write_text("\n".join(interview), encoding="utf-8")
    (root / "CHANGELOG.md").write_text("# Changelog\n\n- 2026-12-08: fixture\n",
                                       encoding="utf-8")

    # claims the human step must catch: uncited, community-only, benchmark number
    brief = (root / "BRIEF.md").read_text(encoding="utf-8")
    brief += ("## Extra\n"
              "It is always the fastest option and everyone uses it.\n"
              "A single broker handles 100% of traffic in 30ms [S6].\n")
    (root / "BRIEF.md").write_text(brief, encoding="utf-8")


def _tick_all(review: Path) -> None:
    """Simulate a reviewer working the checklist."""
    text = review.read_text(encoding="utf-8")
    text = text.replace("- [ ]", "- [x]")
    text = re.sub(r"Reviewer:\s*_+", "Reviewer: self-test", text)
    text = re.sub(r"(Date:)\s*_+", r"\1 2026-12-08", text)
    review.write_text(text, encoding="utf-8")


def self_test() -> int:
    base = Path(__file__).resolve().parent
    tmp = Path(tempfile.mkdtemp(prefix=".pipeline-selftest-", dir=str(base)))
    try:
        print(f"Building compliant fixture in {tmp.name} ...")
        _fixture(tmp)

        print("\nGates before REVIEW.md exists (expect G4 FAIL) ...")
        if check(tmp) == 0:
            print("ERROR: G4 passed with no REVIEW.md")
            return 1

        print("\nGenerating REVIEW.md ...")
        review, findings = write_review(tmp, topic="Fixture")
        p1 = [f for f in findings if f["priority"] == "P1"]
        print(f"  flagged {len(findings)} claim(s): P1 {len(p1)}")
        if not p1:
            print("ERROR: fixture produced no P1 items to review")
            return 1

        print("\nGates with unreviewed P1 items (expect G4 FAIL) ...")
        if check(tmp) == 0:
            print("ERROR: G4 passed with unverified P1 claims")
            return 1

        print("\nSimulating a reviewer sign-off ...")
        _tick_all(review)
        code = check(tmp)
        if code != 0:
            print("ERROR: G4 did not pass after sign-off")
            return 1

        # ticks must survive regeneration
        _, findings2 = write_review(tmp, topic="Fixture")
        kept = len(re.findall(r"^- \[x\]",
                              (tmp / "REVIEW.md").read_text(encoding="utf-8"), re.M))
        print(f"\nRegenerated REVIEW.md: {len(findings2)} items, {kept} ticks preserved")
        if kept < len(findings2):
            print("ERROR: ticks were lost on regeneration")
            return 1

        broken = tmp / "broken"
        broken.mkdir()
        (broken / "SOURCES.md").write_text("# nothing\n", encoding="utf-8")
        print("\nChecking an intentionally broken folder (expect FAIL) ...")
        if check(broken) == 0:
            print("ERROR: broken fixture passed the gates")
            return 1

        print("\nself-test: OK (G4 blocks until a human signs off)")
        return 0
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Three-agent learning-content pipeline (Freebuff)")
    parser.add_argument("--topic", help="Topic to build a learning library for")
    parser.add_argument("--audience", default="motivated beginner, no prior knowledge")
    parser.add_argument("--emit", type=Path, help="Write prompts + hand-offs to this dir")
    parser.add_argument("--check", type=Path, metavar="DIR",
                        help="Run gates G1-G4 over a produced learn/<slug>/ folder")
    parser.add_argument("--review", type=Path, metavar="DIR",
                        help="Generate/refresh REVIEW.md (the human spot-check list)")
    parser.add_argument("--sample", type=int, default=10,
                        help="Claims to include in the suggested sample (default 10)")
    parser.add_argument("--site", type=Path, metavar="DIR",
                        help="Build a single self-contained HTML course site from DIR")
    parser.add_argument("--self-test", action="store_true",
                        help="Build a fixture, run the gates, delete it")
    parser.add_argument("--quiet", action="store_true", help="Only print the exit status")
    args = parser.parse_args()

    if args.self_test:
        return self_test()
    if args.site:
        from build_course_site import PROJECT_NAME, build as build_site
        out = (args.site / "site.html"
               if args.site.is_dir() or not args.site.suffix else args.site)
        return build_site(args.site, out, PROJECT_NAME, False)
    if args.review:
        path, findings = write_review(args.review, sample=args.sample,
                                      topic=args.topic or "")
        counts = {k: sum(1 for f in findings if f["priority"] == k)
                  for k in ("P1", "P2", "P3")}
        print(f"Wrote {path}")
        print(f"  {len(findings)} item(s): P1 {counts['P1']}, P2 {counts['P2']}, "
              f"P3 {counts['P3']}")
        print("  Work the P1 items, complete Sign-off, then run --check.")
        return 0
    if args.check:
        return check(args.check, verbose=not args.quiet)
    if not args.topic:
        parser.print_help()
        return 2

    text = run_plan(args.topic, args.audience, args.emit)
    if args.quiet:
        print(f"pipeline ready for '{args.topic}'")
    else:
        print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
