#!/usr/bin/env python3
"""
Plan-and-Execute agent demo for Freebuff.

Pattern: A2 Plan-and-Execute from 02-agent-design-patterns.md

The agent first produces a full plan (todo list), then executes each step
in order, re-planning only when a step fails.

In a real Freebuff conversation:
1. The agent uses write_todos to create the plan.
2. Each step invokes the relevant tools.
3. On failure, the agent re-plans (updates the todo list) and retries.
4. On success, the agent marks the step completed and moves on.
"""

from typing import List, Dict, Any, Optional
from dataclasses import dataclass, field


@dataclass
class PlanStep:
    """A single step in the execution plan."""
    id: str
    description: str
    status: str = "pending"  # pending | in_progress | completed | failed | skipped
    retries: int = 0
    max_retries: int = 2
    result: Optional[str] = None


@dataclass
class Plan:
    """An ordered list of steps to achieve the goal."""
    goal: str
    steps: List[PlanStep] = field(default_factory=list)

    def next_pending(self) -> Optional[PlanStep]:
        for s in self.steps:
            if s.status == "pending":
                return s
        return None

    def completed_count(self) -> int:
        return sum(1 for s in self.steps if s.status == "completed")

    def all_done(self) -> bool:
        return all(s.status in ("completed", "skipped") for s in self.steps)


class PlanExecuteAgent:
    """Simulates the Plan-and-Execute pattern."""

    def __init__(self, max_replans: int = 3):
        self.max_replans = max_replans
        self.replan_count = 0

    def create_plan(self, goal: str) -> Plan:
        """Produce an initial plan from the goal.

        In a real Freebuff conversation, the model generates this plan and
        calls write_todos with the steps. Here we return a hard-coded plan
        for the demo; in practice the model would produce it.
        """
        plan = Plan(goal=goal)
        plan.steps = [
            PlanStep(id="1", description="Read the project structure to understand layout"),
            PlanStep(id="2", description="Locate the relevant source files for the feature"),
            PlanStep(id="3", description="Implement the change"),
            PlanStep(id="4", description="Run the relevant tests"),
            PlanStep(id="5", description="Verify with a broader check"),
        ]
        return plan

    def execute_step(self, step: PlanStep, plan: Plan) -> bool:
        """Execute a single step. Returns True on success."""
        step.status = "in_progress"
        print(f"  Executing: {step.description}")

        # Simulate different outcomes for the demo:
        # Step 3 (implement) succeeds on first try; step 4 (tests) fails once
        # then succeeds on retry.
        if step.id == "4" and step.retries == 0:
            step.status = "failed"
            step.result = "Test failure: 2 tests failing"
            step.retries += 1
            return False

        step.status = "completed"
        step.result = f"Done: {step.description}"
        return True

    def replan(self, plan: Plan, failed_step: PlanStep) -> Plan:
        """Re-plan after a failure.

        In a real Freebuff conversation, the model would revise the todo list
        (e.g. add a debugging step, adjust the implementation).
        """
        self.replan_count += 1
        print(f"  Re-planning (attempt {self.replan_count})...")

        # Insert a debugging step before the failed step
        idx = plan.steps.index(failed_step)
        debug_step = PlanStep(
            id=f"{failed_step.id}d",
            description=f"Debug: {failed_step.description} — investigate failure",
        )
        plan.steps.insert(idx, debug_step)
        failed_step.status = "pending"
        failed_step.retries += 1
        return plan

    def run(self, goal: str) -> Plan:
        """Execute the full plan-and-execute loop."""
        print(f"=== Plan-and-Execute Agent ===")
        print(f"Goal: {goal}\n")

        plan = self.create_plan(goal)
        print(f"Initial plan ({len(plan.steps)} steps):")
        for s in plan.steps:
            print(f"  [{s.status}] {s.id}: {s.description}")
        print()

        while not plan.all_done():
            step = plan.next_pending()
            if step is None:
                break

            if step.retries > step.max_retries:
                print(f"  Step {step.id} exceeded max retries — skipping.")
                step.status = "skipped"
                continue

            print(f"Step {step.id}: {step.description}")
            success = self.execute_step(step, plan)

            if success:
                print(f"  ✓ Completed\n")
            else:
                print(f"  ✗ Failed: {step.result}")
                if self.replan_count < self.max_replans:
                    plan = self.replan(plan, step)
                    print()
                else:
                    print("  Max replans reached — stopping.\n")
                    break

        print("=== Execution finished ===")
        print(f"Completed: {plan.completed_count()}/{len(plan.steps)}")
        print(f"Replans: {self.replan_count}")
        return plan


def demo():
    agent = PlanExecuteAgent(max_replans=3)
    plan = agent.run("Add a POST /api/orders endpoint that returns 201")

    print("\n--- Final plan ---")
    for s in plan.steps:
        print(f"  [{s.status}] {s.id}: {s.description}")
        if s.result:
            print(f"      result: {s.result}")


if __name__ == "__main__":
    demo()
