# Hand-off Note Example

This file demonstrates the hand-off note format used when passing control between
agents (or between conversation turns) in Freebuff.

## Format

```markdown
# HAND-OFF: <from-agent> → <to-agent>

## Goal
<one-line goal of the overall task>

## Done so far
- <what has been completed>
- <files created/modified>
- <tests run and their results>

## Open questions
- <what the next agent needs to decide or investigate>

## Relevant files
- <file paths the next agent should read first>

## Constraints
- <budget, scope, or safety constraints>

## Next step
<what the next agent should do first>
```

## Concrete example

```markdown
# HAND-OFF: orchestrator → backend-worker

## Goal
Implement POST /api/orders endpoint that creates an order and returns 201.

## Done so far
- Explored project structure: Order entity does not exist yet.
- Located existing patterns: InvoiceController (billing-service) uses @RestController + @Valid.
- Created todo list with 5 steps via write_todos.

## Open questions
- Should Order have a foreign key to Policy, or just a customerId string?
- Is there an existing OrderRepository interface to follow?

## Relevant files
- billing-service/src/main/java/com/acme/insurance/billing/api/InvoiceController.java
- billing-service/src/main/java/com/acme/insurance/billing/domain/Invoice.java
- billing-service/src/main/resources/db/migration/V1__init.sql

## Constraints
- Budget: 15 tool calls remaining.
- Stay inside billing-service/ for this sub-task.
- Ask before any destructive action.

## Next step
Read Invoice.java and InvoiceController.java to mirror the pattern for Order.
```

## How to use in Freebuff

1. The sending agent writes this note to a file (e.g. `HANDOFF.md`) in the project root.
2. The receiving agent (new conversation or persona switch) reads `HANDOFF.md` first.
3. The receiving agent acknowledges understanding before acting.
4. After completing its work, the receiving agent writes a new hand-off note or
   appends to the same file with its results.

## Anti-patterns

- Dumping the full conversation history — use a summary instead.
- Passing no context at all — the receiver wastes turns rediscovering.
- Handing off without acknowledging — the receiver may misinterpret the goal.
- Creating a new hand-off for every tiny step — batch related work.
