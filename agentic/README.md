# Agentic Developer — Learning Material

This directory is the learning companion for **agentic development**: building, composing
and orchestrating AI agents that act as software engineers (and as collaborators of
software engineers) inside Freebuff.

Every agent, tool, and communication channel described here is **Freebuff-only** — the
agent runs inside the Freebuff runtime, uses Freebuff's tool surface, and is reached
through a Freebuff client. There is no second runtime and no external orchestrator.

## Reading order

1. [`01-what-is-agentic-development.md`](01-what-is-agentic-development.md) — what an
   agent is, what makes development "agentic", and the vocabulary.
2. [`02-agent-design-patterns.md`](02-agent-design-patterns.md) — the catalogue of
   agent design patterns (single, multi-agent, hierarchical, reactive, …) with
   Freebuff examples.
3. [`03-agent-communication.md`](03-agent-communication.md) — how agents talk to each
   other: message passing, shared state, tool calls, hand-offs, and protocols.
4. [`04-freebuff-agent-architecture.md`](04-freebuff-agent-architecture.md) — the
   Freebuff runtime model, constraints, and the rules every agent must obey.
5. [`05-step-by-step-guide.md`](05-step-by-step-guide.md) — a hands-on, ordered
   playbook for building your first agentic developer system on Freebuff.
6. [`06-learning-content-agents.md`](06-learning-content-agents.md) — the three-agent
   learning-library pipeline: **researcher → curriculum architect → doc producer**, with
   ready-to-paste prompts, hand-off contracts and quality gates G1–G3.

## Quick orientation

| Concept | One line |
|---|---|
| **Agent** | A loop: observe → plan → act → reflect, backed by a model and a tool set. |
| **Tool** | A typed function the agent can call (read file, run command, search, …). |
| **Memory** | What the agent retains across turns (conversation, scratchpad, long-term store). |
| **Orchestrator** | The agent that decides which sub-agent or tool runs next. |
| **Hand-off** | Passing control (and context) from one agent to another. |
| **Protocol** | The agreed message shape agents use to communicate. |

## Freebuff-only constraint

- All agents are **defined, registered, and invoked through Freebuff**.
- All tools come from the **Freebuff tool surface** (file reads, terminal, search, etc.).
- All communication between agents happens **inside the Freebuff runtime** — no external
  message broker, no third-party orchestrator, no out-of-band channels.
- Credentials, secrets, and external service calls are mediated by Freebuff's own
  mechanisms (e.g. `gravity_index`, `render_ui`), never by ad-hoc HTTP from an agent.

## Code examples

Runnable code examples are in [`examples/`](examples/README.md): ReAct, Plan-and-Execute,
Orchestrator/Worker, hand-off notes, scratchpad/memory, an agent prompt template
(Python + TypeScript), and the three-agent learning-content pipeline with its gate runner
(`examples/learning_content_pipeline.py`).

## Conventions

- Markdown guides follow the same style as `microservices/`: numbered headings, tables,
  code blocks, and a "Takeaway" line at the end of each section.
- Code examples use the languages already in the repo (Java, TypeScript, Python) or
  plain pseudocode where the point is conceptual.
- Every pattern lists: **When to use**, **Structure**, **Freebuff mapping**, **Pitfalls**.
