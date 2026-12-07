# 04 — Freebuff Agent Architecture

This document captures the runtime model, constraints, and rules every agent must obey
inside Freebuff. It is the Freebuff-specific analogue of a platform SDK guide.

## 1. Runtime model

There is **no separate process** for the agent. The agent is the conversation loop itself:

```
User message → Model + Tool surface → Tool result → Model → …
```

- **Model:** the LLM serving this conversation.
- **Tool surface:** a fixed set of functions the model can invoke (read files, edit files,
  run terminal commands, search, generate images, render UI, gravity_index, …).
- **Context window:** the entire conversation history plus the results of all tool calls
  made so far. Finite — the agent must stay within limits.
- **Memory:** the conversation history. There is no external state unless the agent writes
  files.
- **Guardrails:** runtime-enforced limits (no execution outside project dir, no secret
  echoing, ask before destructive actions, budget per turn and per conversation).

There is **no external broker**, no message queue, no orchestration service. Everything
runs inside the Freebuff request/response cycle.

## 2. Agent lifecycle

```
agent born
   │
   ├───► observe  (read requested files/area)
   │       │
   │       └─► plan   (decide next steps, keep within budget)
   │               │
   │               └─► act    (invoke a tool)
   │                     │
   │                     └─► reflect (did it work? budget ok? ask human?)
   │                           │
   │                           └─► continue / stop / hand‑off
   │
   └──► agent ends (goal done, budget exhausted, or error)
```

## 3. Tool-surface contract

### 3.1. Available tools

The agent can call exactly the tools listed in Freebuff's tool surface:

| Category | Tool | Effect |
|---|---|---|
| **File** | `read_files` | Read a file (or line range). |
| | `write_file` | Write/replace a file. |
| | `str_replace` | Replace a string in a file. |
| **Terminal** | `run_terminal_command` | Run a shell command (project‑local). |
| **Search** | `code_search` | Find text patterns. |
| | `glob` | Find files matching glob. |
| | `list_directory` | List a directory. |
| **Utility** | `write_todos` | Create/update a todo list. |
| | `suggest_followups` | Suggest clickable follow‑ups. |
| | `generate_image` | Generate one image. |
| | `web_search` | Search the web. |
| | `read_url` | Fetch a URL. |
| | `render_ui` | Render a small interactive UI widget. |
| | `gravity_index` | Discover/inspect third‑party integrations. |
| | `report_project_profile` | Report project profile. |
| **Image** | `generate_image` | Create one image (1 MP). |
| **Social** | `ask_user` | Ask the user a multiple‑choice question. |
| | `suggest_followups` | Suggest clickable follow‑ups. |
| **Metadata** | `report_project_profile` | Report project profile. |

### 3.2. Tool‑call rules

- The agent **must not** call a tool outside the project folder (the cwd is the project
  root; commands that escape it are rejected).
- The agent **must not** echo secrets or credential values in plain text.
- The agent **must** ask the user before any destructive action that changes files,
  runs commands that modify state, or deletes data. This is a runtime guardrail.
- The agent **must** report the result of every tool call back to the model; the next
  model turn observes that result.

## 4. Guardrails (runtime-enforced)

| Guardrail | Description | How it's enforced |
|---|---|---|
| **Project confinement** | All file reads/writes and commands must stay inside the project root. | The cwd is fixed; any command that writes outside is refused. |
| **Secret protection** | Agent never echoes back secret values (API keys, passwords). | The model is instructed; any accidental leak is caught and redacted. |
| **Destructive action approval** | Any action that changes code, runs migration, or deletes data must be approved. | The model asks: "Do you want me to …?" and waits for user confirmation. |
| **Tool‑call budget** | A maximum number of tool calls per conversation (default 100). | After the budget, the model reports "budget exhausted". |
| **Turn budget** | A maximum number of conversational turns. | Same mechanism; after the limit, the conversation ends. |
| **No external network** | No HTTP calls to external hosts except via `web_search` / `read_url` with |model‑approved| URLs. | Tool surface only allows approved calls. |
| **Schema validation** | Every tool call must conform to its JSON schema. | The model validates its own call before invoking the tool. |

## 5. Multi-agent simulation (the only way on Freebuff)

Freebuff does not have a native multi-agent runtime. To simulate N agents:

1. **Persona switch:** each "agent" gets its own prompt with a narrowed system prompt
   that defines its role, goals, and tool restrictions.
2. **Context slicing:** the hand‑off note (see `03-agent-communication.md`) is the
   only way to pass state between simulated agents.
3. **Fresh conversation:** for independent sub‑tasks, start a new conversation; the
   summary note is the bridge.
4. **Shared file system:** agents exchange state through files in the project (e.g.
   `PLAN.md`, `SCRATCHPAD.md`). The file system is the blackboard.

**Example simulated hand‑off:**

```
Agent A (writes):

  # HAND-OFF to Agent B
  Goal: implement POST /api/orders
  Done: added order entity, generated DTO
  Open: map Order → Invoice in billing
  Files touched: policy-service/src/main/.../Order.java, claims-service/…/Invoice.java
  Next: Agent B, start here.

Agent B (new conversation, reads hand‑off, starts with narrowed context).
```

## 6. Protocol support

| Protocol | How it's provided on Freebuff |
|---|---|
| **Message passing** | A prompt that includes a JSON block; the receiving agent parses it. |
| **Shared state / blackboard** | A shared `PLAN.md` or `SCRATCHPAD.md` file that agents read and append to. |
| **Tool‑mediated (RPC)** | The tool surface itself — `run_terminal_command`, `code_search`, etc. |
| **Hand‑off** | The summary + file‑based bridge described in `03`. |
| **Broker / mediator** | The main conversation acts as the central router; other agents are |
| | simulated via persona switches and context slicing. |

## 7. Checklist: is your agent Freebuff‑ready?

- [ ] Agent stays inside the project root. All file paths are relative to cwd.
- [ ] Agent never echoes secret values.
- [ ] Agent asks before any destructive action.
- [ ] Agent has a defined budget (tool calls / turns) and reports when exhausted.
- [ ] Agent uses the tool surface, not arbitrary HTTP or external services.
- [ ] Inter‑agent communication is through prompts, hand‑off notes, or shared files.
- [ ] Model validates its own tool calls against the schema before invoking.
- [ ] Human can stop the agent at any time (no hidden loops).
- [ ] All state that must persist across turns is written to a file in the project.

## Takeaway

Freebuff's "architecture" is a single conversation with a bounded model, a fixed
tool surface, and guardrails. Multi-agent systems are simulated by prompt discipline:
persona switches, context slicing, and shared files. Treat every tool call as a
potentially privileged operation and keep the human in the loop for any change that
modifies code or state.
