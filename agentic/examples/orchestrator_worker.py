#!/usr/bin/env python3
"""
Orchestrator / Worker multi-agent demo for Freebuff.

Pattern: B1 Orchestrator/Worker from 02-agent-design-patterns.md

An orchestrator breaks a goal into independent sub-tasks and dispatches each
to a worker agent with a narrowed context. Workers report results; the
orchestrator integrates.

On Freebuff, this is simulated by:
- The orchestrator (main conversation) plans sub-tasks.
- Each worker is a fresh, focused prompt with a narrowed context.
- Results are collected via hand-off notes (shared files or prompt replies).
"""

from typing import List, Dict, Any, Optional
from dataclasses import dataclass, field
import json


@dataclass
class SubTask:
    """A unit of work dispatched to a worker."""
    id: str
    description: str
    context_files: List[str] = field(default_factory=list)
    constraints: List[str] = field(default_factory=list)
    status: str = "pending"
    result: Optional[str] = None
    worker_persona: str = "worker"


@dataclass
class Orchestrator:
    """Breaks a goal into sub-tasks and integrates results."""
    goal: str
    subtasks: List[SubTask] = field(default_factory=list)
    max_workers: int = 4

    def plan(self) -> None:
        """Decompose the goal into independent sub-tasks.

        In a real Freebuff conversation, the model would produce this plan
        based on the codebase exploration. Here we hard-code for the demo.
        """
        self.subtasks = [
            SubTask(
                id="W1",
                description="Add Order entity and repository",
                context_files=["src/main/java/com/acme/Order.java"],
                constraints=["Use JPA", "Add Flyway migration"],
                worker_persona="backend-worker",
            ),
            SubTask(
                id="W2",
                description="Add OrderController with POST /api/orders",
                context_files=["src/main/java/com/acme/OrderController.java"],
                constraints=["Return 201 on success", "Validate input with @Valid"],
                worker_persona="api-worker",
            ),
            SubTask(
                id="W3",
                description="Add integration tests for the new endpoint",
                context_files=["src/test/java/com/acme/OrderControllerTest.java"],
                constraints=["Use MockMvc", "Test 201 and 400 cases"],
                worker_persona="test-worker",
            ),
        ]

    def dispatch(self, subtask: SubTask) -> str:
        """Simulate dispatching a sub-task to a worker.

        In a real Freebuff conversation, this would be a new, focused prompt
        containing the sub-task description, context files, and constraints.
        """
        worker_prompt = f"""
You are a {subtask.worker_persona}.

Task: {subtask.description}

Context files: {subtask.context_files}
Constraints: {subtask.constraints}

Rules:
- Stay inside the project root.
- Ask before any destructive action.
- Return a hand-off note with: goal, done, open questions, files touched.

Begin by reading the context files, then implement the change.
"""
        print(f"  Dispatching to {subtask.worker_persona}: {subtask.description}")
        print(f"  Worker prompt preview (first 200 chars):\n    {worker_prompt.strip()[:200]}...\n")
        return worker_prompt

    def collect_result(self, subtask: SubTask, result: str) -> None:
        """Record a worker's result."""
        subtask.status = "completed"
        subtask.result = result
        print(f"  Collected result from {subtask.id}: {result[:80]}...")

    def integrate(self) -> None:
        """Integrate all worker results into the final outcome."""
        print("\n=== Integration ===")
        for st in self.subtasks:
            print(f"  {st.id} ({st.worker_persona}): {st.status}")
            if st.result:
                print(f"    → {st.result[:100]}")
        print("\nAll sub-tasks complete. Orchestrator done.")

    def run(self) -> None:
        """Execute the full orchestration."""
        print(f"=== Orchestrator ===")
        print(f"Goal: {self.goal}\n")

        print("Planning sub-tasks...")
        self.plan()
        print(f"Planned {len(self.subtasks)} sub-tasks.\n")

        print("Dispatching to workers...")
        for st in self.subtasks:
            self.dispatch(st)

        # Simulate worker results
        print("\nWorkers executing (simulated)...")
        for st in self.subtasks:
            # In a real system, workers would run in parallel or sequence.
            # Here we just record a simulated result.
            self.collect_result(st, f"Implemented: {st.description}")

        self.integrate()


def demo():
    orch = Orchestrator(goal="Implement POST /api/orders endpoint with tests")
    orch.run()

    print("\n--- Hand-off note format (for real Freebuff use) ---")
    print(json.dumps({
        "id": "handoff-001",
        "from": "orchestrator",
        "to": "worker-backend",
        "type": "task",
        "payload": {
            "goal": "Add Order entity and repository",
            "context_files": ["src/main/java/com/acme/Order.java"],
            "constraints": ["Use JPA", "Add Flyway migration"],
        },
        "context": {
            "overall_goal": "Implement POST /api/orders endpoint with tests",
            "completed_so_far": [],
        },
    }, indent=2))


if __name__ == "__main__":
    demo()
