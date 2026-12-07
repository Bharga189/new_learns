# Scratchpad / Memory Example

This file demonstrates the C2 Summary Memory pattern from 02-agent-design-patterns.md.

## Purpose

Store state that must persist across turns (or across conversations) while keeping the
conversation context compact. The agent reads this file at the start of each turn,
appends new entries after each step, and truncates old entries when the budget
gets tight.

## Format (Markdown)

```markdown
# Project: <project name>
# Goal: <one-line goal>
# Started: <date>
# Agent: <agent persona or name>

## Progress (most recent first)

### Step N — <timestamp>
**Description:** <what was done>
**Result:** <outcome>
**Files touched:** <paths>
**Open questions:** <what's still unresolved>
**Next step:** <what to do next>

### Step N-1 — <timestamp>
**Description:** <previous step>
**Result:** <outcome>
**Files touched:** <paths>
**Open questions:** <what's still unresolved>
**Next step:** <what to do next>

### Step N-2 — <timestamp>
**Description:** <step before that>
**Result:** <outcome>
**Files touched:** <paths>
...
```

## Why use this pattern on Freebuff

- **Budget preservation:** Instead of keeping 30 turns of conversation history,
  you keep a concise 1-2 line summary per step.
- **Cross-conversation continuity:** Start a new Freebuff conversation, read the
  scratchpad, and you have the state you need without re-asking the user.
- **Cross-agent hand-offs:** The hand-off note + scratchpad combination gives the
  new agent a complete picture of progress.

## Example content (current state)

```markdown
# Project: billing-service
# Goal: Add Order entity and POST /api/orders endpoint
# Started: 2026-12-07
# Agent: backend-worker

## Progress (most recent first)

### Step 5 — 2026-12-07T14:30:00Z
**Description:** Read existing Invoice.java for pattern mirroring
**Result:** Identified @Valid pattern and migration format
**Files touched:** billing-service/src/main/java/com/acme/insurance/billing/domain/Invoice.java
**Open questions:** Should Order have foreign key to Policy?
**Next step:** Create Order entity mirroring Invoice structure

### Step 4 — 2026-12-07T14:25:00Z
**Description:** Run integration tests to verify invoice flow
**Result:** All invoice tests pass; 2 temp tests flagged for removal
**Files touched:** src/test/java/com/acme/insurance/billing/InvoiceIdempotencyTest.java
**Open questions:** None
**Next step:** Create Order controller

### Step 3 — 2026-12-07T14:20:00Z
**Description:** Create Order entity JPA class
**Result:** Order.java created with customerId, amount, status fields
**Files touched:** billing-service/src/main/java/com/acme/insurance/billing/domain/Order.java
**Open questions:** None
**Next step:** Create Order controller mirroring InvoiceController

### Step 2 — 2026-12-07T14:10:00Z
**Description:** Locate InvoiceController and migration patterns
**Result:** Found InvoiceController @RestController pattern; V1__init.sql format
**Files touched:** billing-service/src/main/java/com/acme/insurance/billing/api/InvoiceController.java
**Open questions:** None
**Next step:** Mirror InvoiceController for Order
```

## Anti-patterns

- Writing novels instead of summaries — keep each entry to 2-3 lines.
- Forgetting to update the scratchpad after every step — make it the first thing
  the agent does on each turn.
- Using the scratchpad as the only memory and never referring to the conversation
  history — both are needed; scratchpad = structural state, history = narrative.
- Never trimming old entries — when budget is tight, delete the oldest 1-2 entries.