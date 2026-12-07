# 05 — Step-by-Step Guide: Build an Agentic Developer System on Freebuff

This playbook walks you from zero to a working agentic developer setup inside Freebuff.
Each step has a **goal**, **actions**, and **checkpoint**.

## Prerequisites

- Freebuff account and a Freebuff client (CLI, Desktop, or SDK).
- A project to work on (any language, any size).
- Basic understanding of the tool surface (`read_files`, `write_file`, `str_replace`,
  `run_terminal_command`, `code_search`, `glob`, `list_directory`, `write_todos`).

## Step 1 — Define the goal

**Goal:** state in one sentence what the agent should accomplish.

- Good: "Add a `POST /api/orders` endpoint that creates an order and returns 201."
- Bad: "Make the API better."

**Checkpoint:** the goal fits on one line and has a clear success criterion (tests
pass, endpoint responds, etc.).

## Step 2 — Map the relevant surface

**Goal:** know what files, tools, and commands the agent will need.

- `code_search` for the domain term (e.g. "Order", "Invoice").
- `glob` for file patterns (e.g. `**/*Controller.java`).
- `list_directory` to understand the project layout.
- Read the entry points (main, controllers, services).

**Checkpoint:** you can list the 3–5 files that will change and the 1–2 commands that
verify success.

## Step 3 — Choose a pattern

**Goal:** pick the right agent pattern (see `02-agent-design-patterns.md`).

| Task shape | Pattern |
|---|---|
| Single feature, ≤ 5 files | A1 ReAct |
| Multi-step, ≥ 5 steps | A2 Plan-and-Execute |
| Quality-critical (security, auth) | A3 Reflection |
| Independent sub-tasks (5 modules) | B1 Orchestrator/Worker |
| Staged (design → code → test) | B2 Pipeline |

**Checkpoint:** you can name the pattern and why.

## Step 4 — Write the plan (if Plan-and-Execute)

**Goal:** produce an explicit todo list before acting.

- Use `write_todos` to list every step.
- Mark each step `completed` only when verified.
- Re-plan on any surprise (new file, unexpected failure).

**Checkpoint:** the todo list exists and is ordered.

## Step 5 — Set up memory

**Goal:** ensure state persists across turns.

- For short tasks: rely on conversation history.
- For long tasks: write a `PLAN.md` or `SCRATCHPAD.md` in the project root; agents
  read it at the start of each turn.
- For retrieval: use `code_search` + `read_files` as the long-term store.

**Checkpoint:** there is a durable record of progress that survives a context reset.

## Step 6 — Execute with guardrails

**Goal:** do the work, safely.

- Stay inside the project folder.
- Ask before any destructive action (delete, push, deploy, schema migration).
- Run the narrowest relevant check after each edit (compile, single test).
- Never echo secrets.

**Checkpoint:** each edit is followed by a verification step; no unchecked change.

## Step 7 — Verify end to end

**Goal:** confirm the goal is met.

- Run the full relevant test suite.
- For UI changes, take a screenshot (only if asked).
- For API changes, curl the endpoint.
- Report what was checked and what was not.

**Checkpoint:** tests pass; if a test fails, fix the cause (do not skip or weaken).

## Step 8 — Reflect and record

**Goal:** capture what worked and what did not.

- Write a short note to `LESSONS.md` or the task log: approach, surprises, time
  spent, what to do differently.
- Suggest follow-ups (tests, refactors, related features) via `suggest_followups`.

**Checkpoint:** the task has a recorded outcome and 2–3 suggested next steps.

## Step 9 — Hand-off (if multi-agent)

**Goal:** pass control to the next agent cleanly.

- Write a hand-off note (see `03-agent-communication.md` § Hand-off protocol).
- Include: goal, done so far, open questions, relevant files.
- Start the next agent with a fresh, narrowed context that contains only the note
  and the files it needs.

**Checkpoint:** the receiving agent can continue without re-reading everything.

## Step 10 — Review and merge

**Goal:** integrate the work.

- Review the diff (`git diff`).
- Run CI-equivalent checks locally.
- Commit with a clear message; push only when authorised.
- Watch CI (see `.github/workflows/`).

**Checkpoint:** the change is committed, pushed, and CI is green.

## Common pitfalls (and fixes)

| Pitfall | Fix |
|---|---|
| Agent loops forever | Add a budget (max tool calls / turns) and a stop condition. |
| Context bloat | Summarise older turns; write state to files. |
| Destructive action without approval | Always ask first; never assume authorisation. |
| Secrets in output | Redact; use env vars; never echo. |
| Sub-task lacks context | Pass a hand-off note with the minimal state. |
| Tests skipped to "pass" | Fix the cause; never weaken assertions. |
| Multi-agent mesh | Prefer single orchestrator + ephemeral workers. |

## Template: agent prompt skeleton

```
You are an agent with the following role: <role>.

Goal: <one-line goal>.

Constraints:
- Stay inside the project root.
- Ask before any destructive action.
- Budget: <N> tool calls, <M> turns.
- Verification: <command to run>.

Relevant files: <list>.

Hand-off note from previous agent (if any):
<summary>

Begin by observing the relevant files, then plan, then act.
```

## Takeaway

Agentic development on Freebuff is a discipline, not a tool: define the goal, map
the surface, pick a pattern, plan, execute with guardrails, verify, reflect, and
hand off cleanly. Start small (one task, one agent, one pattern) and add complexity
only when the simpler version fails.
