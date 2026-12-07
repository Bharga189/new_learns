# 01 — What is Agentic Development

## Definition

**Agentic development** is software engineering in which one or more AI agents
autonomously (or semi-autonomously) perform engineering work — reading code, writing
code, running tests, debugging, reviewing, refactoring — inside a bounded environment,
under human supervision or approval.

The human shifts from *writing every line* to *setting goals, approving plans, and
reviewing outcomes*. The agent shifts from *answering questions* to *executing plans*.

## The agent loop

Every agent, no matter how sophisticated, is a loop:

```
┌─────────────┐
│  Observe    │  ← read files, run commands, inspect errors, read user input
└──────┬──────┘
       ▼
┌─────────────┐
│   Plan      │  ← decide what to do next (model reasoning + memory)
└──────┬──────┘
       ▼
┌─────────────┐
│    Act      │  ← call a tool (write file, run test, search, …)
└──────┬──────┘
       ▼
┌─────────────┐
│   Reflect   │  ← interpret the result, update memory, decide stop/continue
└──────┬──────┘
       │
       └──► back to Observe (until done or budget exhausted)
```

The loop terminates when the agent believes the goal is met, hits a budget limit
(tokens, time, tool calls), or asks the human for a decision.

## Core vocabulary

| Term | Meaning |
|---|---|
| **Model** | The LLM that does reasoning (e.g. the model behind Freebuff). |
| **Tool** | A typed, named function the model can invoke (file read, terminal, search, web fetch). |
| **Context window** | The text the model can see in one call (prompt + history + tool results). |
| **Memory** | State retained across loop iterations: conversation, scratchpad, retrieved facts. |
| **Plan** | An explicit or implicit sequence of steps the agent intends to execute. |
| **Observation** | The result of a tool call fed back into the loop. |
| **Reflection** | The agent judging its own progress and deciding to continue, retry, or stop. |
| **Guardrail** | A constraint that prevents the agent from doing something unsafe (sandbox, approval, budget). |
| **Hand-off** | Transferring control and context from one agent to another. |
| **Orchestrator** | The agent that schedules sub-agents and tools. |

## Agent vs. chatbot

| Dimension | Chatbot | Agent |
|---|---|---|
| Output | Text answer | Actions (file edits, commands, PRs) |
| State | Stateless per turn (mostly) | Persistent memory across the task |
| Tools | None or read-only | Read + write + execute |
| Autonomy | Answers when asked | Pursues a goal until done or blocked |
| Human role | Consumer | Supervisor / approver |

## Why agentic development, and when not to

**Use an agent when:**
- The task is multi-step and the steps depend on intermediate results (debug a failing test → fix → re-run).
- The environment is large and must be explored (find where a feature is implemented).
- The work is mechanical but error-prone (rename a symbol across 40 files).
- You want reproducibility (the agent's tool calls are a transcript).

**Do not use an agent when:**
- The answer is a single fact ("what does `@Transactional` do?").
- The change is a one-line edit you can do faster by hand.
- The task requires judgment no model has (architecture trade-offs, product decisions).
- The blast radius of a mistake is unacceptable and review is impossible.

## The Freebuff runtime

In Freebuff, the agent is the assistant you are talking to right now. It has:

- A **model** (the LLM serving this conversation).
- A **tool surface** (read files, edit files, run commands, search, web, images, …).
- A **context window** (this conversation + tool results).
- A **memory** (the conversation history and any files it has read).
- **Guardrails** (it asks before destructive actions, stays inside the project, etc.).

There is no separate "agent process" — the agent *is* the conversation loop. Multi-agent
systems on Freebuff are therefore **simulated** by decomposing work into sub-tasks that
the same agent (or a fresh conversation) executes with a narrowed context and a narrowed
tool set. See `04-freebuff-agent-architecture.md`.

## Takeaway

An agent is a loop, not a model. The model is the brain; the tools are the hands; the
memory is the notebook. Agentic development is what happens when you give that loop a
real goal and a real environment — and keep a human in the loop for the decisions that
matter.
