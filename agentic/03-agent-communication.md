# 03 — Agent Communication

How agents exchange information. In Freebuff, all communication is **in-process**
(no external broker); the patterns below describe the *logical* channels.

## Communication models

### 1. Shared context (implicit)

Agents share a single context window / conversation. Information flows because
everyone can see everything.

- **Pros:** zero plumbing; full fidelity.
- **Cons:** context bloat; no isolation; one agent's noise pollutes another.
- **Freebuff mapping:** the main conversation — every tool result is visible to the
  model on the next turn.

### 2. Message passing (explicit)

Agents send discrete messages with a defined schema. The receiver acts on the
message; the sender does not block on the receiver's internal state.

- **Pros:** loose coupling; clear contracts; replayable.
- **Cons:** schema design cost; debugging across boundaries.
- **Freebuff mapping:** a sub-task prompt is a message; the sub-task's reply is the
  response message.

### 3. Shared state / blackboard

Agents read and write a common store (a file, a scratchpad, a key-value map). No
direct messages; coordination is through the store.

- **Pros:** flexible; agents can join/leave freely.
- **Cons:** race conditions; requires locking or single-writer discipline.
- **Freebuff mapping:** a shared markdown file (e.g. `PLAN.md`, `SCRATCHPAD.md`) that
  agents read and append to.

### 4. Tool-mediated (RPC)

One agent calls a tool that another agent (or service) implements. Synchronous
request/response.

- **Pros:** typed; composable; testable.
- **Cons:** tight coupling to the tool's availability.
- **Freebuff mapping:** the tool surface itself — `read_files`, `run_terminal_command`,
  etc. are RPCs the agent makes.

## Message schema (recommended)

Every inter-agent message should carry at least:

```json
{
  "id": "msg-042",
  "from": "orchestrator",
  "to": "worker-backend",
  "type": "task | result | question | error | handoff",
  "payload": { ... },
  "context": { "goal": "...", "constraints": [...] },
  "timestamp": "2026-12-07T10:00:00Z"
}
```

- `type` drives the receiver's behaviour (act on `task`, answer `question`, …).
- `context` is the minimal state the receiver needs — never dump the whole history.
- `id` enables deduplication and tracing.

## Hand-off protocol

A hand-off transfers control and context from agent A to agent B:

1. **Summarise** — A writes a short hand-off note: goal, done so far, open
   questions, relevant files.
2. **Scope** — B receives only the note + the files it needs (not A's full history).
3. **Acknowledge** — B confirms understanding before acting.
4. **Return** — B produces a result message; A (or the orchestrator) integrates.

**Freebuff mapping:** a hand-off is a new, focused prompt that includes the summary
and the relevant file paths. The receiving "agent" is the same model with a narrowed
context.

## Communication patterns catalogue

### P1 — Request/Reply

A asks B for something; B answers; A continues. Synchronous, blocking.

**Use for:** "find all callers of `foo`", "run the tests and tell me the result".

### P2 — Fire-and-Forget

A sends a message and moves on; B processes asynchronously.

**Use for:** logging, notifications, background indexing. Rare in coding agents.

### P3 — Publish/Subscribe

A publishes an event; interested agents react.

**Use for:** "file changed → re-run tests", "plan updated → re-plan dependents".

**Freebuff mapping:** the agent itself notices the change on its next observation and
reacts; there is no separate subscriber runtime.

### P4 — Blackboard

All agents read/write a shared store; coordination is emergent.

**Use for:** collaborative exploration (e.g. multiple search agents filling a shared
"findings" file).

### P5 — Broker / Mediator

A central agent routes messages between specialists.

**Use for:** hierarchical systems (B5). The mediator owns the message log.

## Protocols and contracts

- **Define the schema first.** Before two agents can talk, agree on the message shape.
- **Version the schema.** `type: "task@v1"` so old and new agents can coexist.
- **Keep payloads small.** Pass references (file paths, IDs) not full contents.
- **Make messages idempotent.** Re-sending a `task` must not duplicate work.
- **Log everything.** The message log is the audit trail and the debugging tool.

## Anti-patterns

| Anti-pattern | Why it hurts | Fix |
|---|---|---|
| Dumping full history into a sub-task | Context bloat, cost, confusion | Summarise + pass references |
| No schema ("just natural language") | Ambiguous, untestable | Define a JSON schema |
| Synchronous chains longer than 3 | Latency, failure cascade | Add async hand-offs or reduce depth |
| Agents talking to themselves in a loop | Infinite loops, wasted tokens | Budget + stop condition + human gate |
| Hidden state (agent remembers, doesn't record) | Unreproducible, un-debuggable | Write state to a file |

## Freebuff-specific notes

- There is **one model** and **one conversation**. "Multi-agent" on Freebuff is a
  *prompting discipline*, not a runtime feature: you simulate agents by switching
  personas and narrowing context.
- The tool surface is the only real channel. If two "agents" need to share state,
  they share a **file** (the blackboard), not a variable.
- Always keep a single **orchestrator** (the main conversation) that owns the goal
  and the budget; workers are ephemeral.

## Takeaway

Communication is the hard part of multi-agent systems. Keep messages small, schemas
explicit, and state in files. On Freebuff, prefer a single orchestrator with
ephemeral workers over a peer-to-peer mesh.
