# Agentic AI — Code Examples

This directory contains runnable code examples that demonstrate the agentic patterns
described in the parent `agentic/` learning material. All examples use the Freebuff
tool surface and follow the Freebuff-only constraint.

## Files

| File | Language | Pattern | Description |
|---|---|---|---|
| `react_agent_demo.py` | Python | A1 ReAct | Minimal ReAct loop with tool calls, observations, reflections |
| `plan_execute_agent.py` | Python | A2 Plan-and-Execute | Plan creation, step execution, re-planning on failure |
| `orchestrator_worker.py` | Python | B1 Orchestrator/Worker | Task decomposition, dispatch, result collection, integration |
| `agent_prompt_template.py` | Python | Template | Generates structured agent prompts for different personas |
| `react_agent.ts` | TypeScript | A1 ReAct | Same as react_agent_demo.py but in TypeScript |
| `hand_off_note.md` | Markdown | Hand-off protocol | Format and example for agent hand-offs |
| `scratchpad.md` | Markdown | C2 Summary Memory | Scratchpad format for cross-turn / cross-agent state |
| `ui_sign_agent_demo.py` | Python | A1 ReAct (UI sign-in) | Agentic UI sign-in flow: credential validation, token minting, token delivery |

## Running the Python examples

```bash
cd agentic/examples

# ReAct demo
python3 react_agent_demo.py

# Plan-and-Execute demo
python3 plan_execute_agent.py

# Orchestrator/Worker demo
python3 orchestrator_worker.py

# Generate an agent prompt
python3 agent_prompt_template.py --role "backend-worker" \
  --goal "Add Order entity" \
  --budget 15 \
  --files "src/main/java/com/acme/Order.java" \
  --constraints "Use JPA" "Add Flyway migration"
```

## Running the TypeScript example

```bash
cd agentic/examples
npx ts-node react_agent.ts
```

## Freebuff-only constraint

All examples are designed for the Freebuff runtime:
- Tool calls reference the Freebuff tool surface (read_files, write_file, etc.).
- No external services, brokers, or orchestrators are used.
- Inter-agent communication is through prompts, hand-off notes, or shared files.
- All state that must persist is written to files in the project.

## How to use these examples in a real Freebuff conversation

1. Read the pattern guide in `agentic/02-agent-design-patterns.md`.
2. Pick the pattern that fits your task.
3. Run the corresponding example to see the structure.
4. Adapt the example to your specific goal and project.
5. Use `agent_prompt_template.py` to generate a structured prompt for your agent.
6. Follow the step-by-step playbook in `agentic/05-step-by-step-guide.md`.
