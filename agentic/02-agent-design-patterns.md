# 02 — Agent Design Patterns

This catalogue mirrors the style of `microservices/03-microservice-design-patterns.md`:
each pattern has **When to use**, **Structure**, **Freebuff mapping**, and **Pitfalls**.

## A. Single-agent patterns

### A1 — ReAct (Reason + Act)

**When to use:** general-purpose coding tasks; the default.

**Structure:** the model interleaves reasoning ("I need to find the auth code") with a
tool call, observes the result, and repeats until done.

```
thought → tool_call → observation → thought → tool_call → … → final answer
```

**Freebuff mapping:** exactly how this assistant works today — every tool call is an
"Act", every reply is "Reason".

**Pitfalls:** can loop if the model never concludes; needs a budget (max tool calls)
and a stop condition.

### A2 — Plan-and-Execute

**When to use:** tasks with a clear, decomposable goal (refactor, migrate, implement a
feature).

**Structure:** first produce a full plan (list of steps), then execute each step in
order, re-planning only when a step fails.

```
PLAN: [step1, step2, step3]
EXECUTE step1 → ok
EXECUTE step2 → fail → REPLAN
```

**Freebuff mapping:** write the plan as a todo list (`write_todos`), then tick items
off as tools complete them.

**Pitfalls:** plans go stale when the codebase changes mid-task; re-plan on every
surprise.

### A3 — Reflection / Self-Critique

**When to use:** quality-sensitive output (code review, security-sensitive edits,
documentation).

**Structure:** after producing a candidate, a second pass critiques it against a
rubric and either approves or requests a revision.

```
draft → critique → (revise → critique)* → accept
```

**Freebuff mapping:** the agent reads its own diff, runs the tests, and only declares
done when checks pass. A second "reviewer" persona can be simulated by re-prompting
with a review rubric.

**Pitfalls:** infinite revision loops; cap revisions (e.g. 3) and accept "good enough".

### A4 — Tool-Use with Schema Validation

**When to use:** any tool call. Always.

**Structure:** every tool has a typed schema; the model's call is validated before
execution; bad calls are rejected with a structured error, not a crash.

**Freebuff mapping:** the tool surface already enforces schemas. The agent should read
tool errors and correct the call rather than retry blindly.

**Pitfalls:** models hallucinate argument names; validation errors must be fed back as
observations.

## B. Multi-agent patterns

### B1 — Orchestrator / Worker (Manager)

**When to use:** a task splits into independent sub-tasks (e.g. "add tests for 5
modules").

**Structure:** an orchestrator plans the sub-tasks and dispatches each to a worker
agent with a narrowed context and tool set; workers report results; orchestrator
integrates.

```
Orchestrator
   ├──► Worker A (context: module X)
   ├──► Worker B (context: module Y)
   └──► Worker C (context: module Z)
        │
        ▼
   Orchestrator integrates
```

**Freebuff mapping:** simulate by giving each sub-task a fresh, focused prompt and a
limited file set; the orchestrator is the main conversation that collects results.

**Pitfalls:** workers lack global context; the orchestrator must pass enough state.
Token cost multiplies with workers.

### B2 — Pipeline (Sequential Hand-off)

**When to use:** stages with different expertise (design → implement → test → review).

**Structure:** agent A's output becomes agent B's input; each stage has its own prompt
and tools.

```
Spec agent → Code agent → Test agent → Review agent
```

**Freebuff mapping:** run stages sequentially in one conversation, changing the
"persona" via the system prompt between stages.

**Pitfalls:** errors compound downstream; add a validation gate between stages.

### B3 — Debate / Adversarial

**When to use:** high-stakes decisions (security, architecture, destructive migrations).

**Structure:** two agents argue opposing positions; a judge agent (or the human)
decides.

```
Proponent ─┐
           ├──► Judge → decision
Opponent  ─┘
```

**Freebuff mapping:** prompt the model twice with opposing stances, then a third
prompt to adjudicate.

**Pitfalls:** models tend to agree; make the stances explicit and demand evidence.

### B4 — Swarm / Peer-to-Peer

**When to use:** exploration tasks where no single agent knows the best path.

**Structure:** multiple agents propose next actions; a voting or confidence mechanism
picks one; agents share a common scratchpad.

**Freebuff mapping:** not natively supported; simulate by asking the model to generate
N candidate actions and self-rank them.

**Pitfalls:** coordination overhead; usually overkill for coding tasks.

### B5 — Hierarchical (Tree)

**When to use:** large codebases where a top-level agent must delegate to domain
specialists.

**Structure:** a root agent routes to mid-level agents (frontend, backend, infra),
which route to leaf agents (file editor, test runner).

```
Root
 ├── Frontend lead
 │     ├── Component editor
 │     └── Style checker
 └── Backend lead
       ├── API editor
       └── DB migrator
```

**Freebuff mapping:** simulate with prompt-scoped personas; the root agent's job is
routing, not doing.

**Pitfalls:** deep hierarchies lose context; prefer shallow (2 levels max) on Freebuff.

## C. Memory patterns

### C1 — Sliding Window

Keep only the last N turns in context. Simple, bounded cost.

**Pitfall:** forgets earlier decisions; pair with a summary.

### C2 — Summary Memory

Periodically compress older turns into a short summary; keep recent turns verbatim.

**Freebuff mapping:** the agent writes a "progress so far" note to a scratchpad file
and re-reads it when context is tight.

### C3 — External / Retrieval Memory

Store facts in files or a vector store; retrieve on demand.

**Freebuff mapping:** `code_search` + `read_files` *is* retrieval memory. The codebase
is the long-term store.

### C4 — Episodic Memory

Record past task episodes (what worked, what failed) for future reuse.

**Freebuff mapping:** write a `LESSONS.md` or per-task log; read it at the start of
similar tasks.

## D. Guardrail patterns

### D1 — Budget (Token / Time / Tool-call cap)

Every agent run has a hard budget. When exhausted, stop and report.

### D2 — Sandbox

Tools run in a restricted environment (project dir only, no destructive commands
without approval).

**Freebuff mapping:** the agent stays inside the project folder and asks before
destructive actions.

### D3 — Human-in-the-Loop Approval

Certain actions (deploy, delete, push) require explicit human approval.

**Freebuff mapping:** the agent describes the action and waits for the user's go-ahead.

### D4 — Output Validation

Validate the agent's final output against a schema or test before accepting.

**Freebuff mapping:** run the tests; if they fail, the output is not done.

## Selection cheat sheet

| Situation | Pattern |
|---|---|
| General coding task | A1 ReAct |
| Multi-step feature | A2 Plan-and-Execute |
| Quality-critical edit | A3 Reflection |
| Independent sub-tasks | B1 Orchestrator/Worker |
| Staged pipeline (design→code→test) | B2 Pipeline |
| High-stakes decision | B3 Debate |
| Large codebase, domain split | B5 Hierarchical |
| Long task, context pressure | C2 Summary Memory |
| Need past lessons | C4 Episodic Memory |

## Takeaway

Start with **A1 ReAct**. Add **A2 planning** when tasks exceed ~5 steps. Add
**B1 orchestration** only when sub-tasks are truly independent. Everything else is
optimisation for cases you will recognise when you hit them.
