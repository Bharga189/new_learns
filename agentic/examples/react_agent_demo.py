#!/usr/bin/env python3
"""
ReAct-style agent demo for Freebuff.

This script simulates the ReAct (Reason + Act) loop that Freebuff agents use.
It does NOT call the Freebuff API directly — it shows the structure of the loop
and the format of tool calls, observations, and reflections that the model uses
inside a Freebuff conversation.

The "tools" referenced are the Freebuff tool surface functions:
  read_files, write_file, str_replace, run_terminal_command,
  code_search, glob, list_directory, write_todos, suggest_followups,
  generate_image, web_search, read_url, render_ui, gravity_index,
  ask_user, render_ui, report_project_profile.

Pattern: A1 ReAct from 02-agent-design-patterns.md
"""

import json
import time
from typing import List, Dict, Any, Optional


class FreebuffTool:
    """Represents a single Freebuff tool call with schema validation."""

    def __init__(self, name: str, arguments: Dict[str, Any]):
        self.name = name
        self.arguments = arguments
        self.result: Optional[Any] = None  # filled in after execution

    def execute(self) -> None:
        """Simulate tool execution — in real Freebuff this calls the tool surface."""
        # In a real conversation, the model would invoke the tool surface.
        # Here we just record that it was called.
        pass

    def __repr__(self):
        return f"Tool({self.name}, args={self.arguments})"


class ReActAgent:
    """A minimal ReAct-style agent loop demonstration."""

    def __init__(self, max_steps: int = 10, budget: int = 30):
        self.max_steps = max_steps
        self.budget = budget  # max tool calls
        self.step_count = 0
        self.tool_call_count = 0
        self.memory: List[Dict[str, str]] = []  # observations + thoughts
        self.prompt_template = """You are a Freebuff agent.

Goal: {goal}

Constraints:
- Stay inside the project root.
- Ask before any destructive action.
- Budget: {budget} tool calls total.
- Verification: run relevant tests after each change.

Memory (recent observations):
{memory}

Available tools (name + brief):
- read_files: read a file or line range
- write_file: write/replace file content
- str_replace: replace a string in a file
- run_terminal_command: run a shell command
- code_search: find text patterns
- glob: find files matching glob
- list_directory: list a directory
- write_todos: create/update a todo list
- suggest_followups: suggest clickable follow-ups

Recent cycle:
{cycle}

Think step by step. If you need to use a tool, output a JSON tool call
like:
  {"tool": "read_files", "args": {"path": "path/to/file.java", "offset": 1, "limit": 20}}

Then after the tool result, continue reasoning. Stop when the goal is met
or the budget is exhausted."""

    def think(self, observation: str, goal: str) -> str:
        """Model reasoning step. In real Freebuff this is the LLM's turn."""
        # In a real conversation, the model receives the observation and produces
        # the next thought, tool call, or final answer.
        # Here we just demonstrate the pattern.
        thought = f"Observation: {observation[:100]}... "
        if "error" in observation.lower():
            thought += "I see an error; I should reconsider my approach."
        else:
            thought += "I'll continue with the next step."
        return thought

    def run(self, goal: str) -> Dict[str, Any]:
        """Execute the ReAct loop until done or budget exhausted."""
        self.memory = []
        self.step_count = 0
        self.tool_call_count = 0
        cycle_summary = ""

        # Build the prompt by simple string substitution to avoid brace conflicts
        memory_str = "\n".join(
            f"- {m['role']}: {m['content'][:120]}"
            for m in self.memory[-5:]
        )
        prompt = self.prompt_template.replace("{goal}", goal)
        prompt = prompt.replace("{budget}", str(self.budget))
        prompt = prompt.replace("{memory}", memory_str or "(none)")
        prompt = prompt.replace("{cycle}", "No steps taken yet.")

        print("=== Starting ReAct agent loop ===\n")
        print(f"Goal: {goal}\n")

        while self.step_count < self.max_steps and self.tool_call_count < self.budget:
            self.step_count += 1
            print(f"--- Step {self.step_count} ---")
            print(f"Budget remaining: {self.budget - self.tool_call_count} tool calls")

            # --- Reason phase ---
            # The model reads the current state (prompt + memory) and produces
            # a thought + optional tool call.
            thought = self.think(cycle_summary, goal)
            print(f"Thought: {thought}\n")

            # --- Act phase (optional) ---
            # In a real Freebuff conversation, the model might output a tool call.
            # We'll simulate one: reading a file to explore the codebase.
            if self.tool_call_count < self.budget and self.step_count % 2 == 1:
                # Simulate reading a file
                tool = FreebuffTool(
                    name="read_files",
                    arguments={"path": "microservices/README.md", "offset": 1, "limit": 50},
                )
                tool.execute()
                self.tool_call_count += 1
                observation = f"Read 50 lines of microservices/README.md successfully."
                self.memory.append({"role": "tool", "content": observation})
                print(f"Tool call: {tool.name}({tool.arguments})")
                print(f"Tool result: {observation}\n")
                cycle_summary = f"Step {self.step_count}: read file, result: {observation}"
            else:
                # No tool call this step; just reflect and decide to continue or stop.
                if self.tool_call_count >= self.budget:
                    observation = "Budget exhausted — stopping."
                else:
                    observation = "No tool needed this step — continuing."
                self.memory.append({"role": "system", "content": observation})
                print(f"Reflection: {observation}\n")
                cycle_summary = f"Step {self.step_count}: {observation}"
                # If we're not using a tool and it's the last step, break.
                if self.step_count >= self.max_steps:
                    break

            # In a real loop, the model would decide to stop based on the observation.
            # Here we stop after a few iterations for demo purposes.
            if "goal met" in observation.lower() or self.tool_call_count >= self.budget:
                break

        print("=== ReAct agent loop finished ===\n")
        return {
            "goal": goal,
            "steps": self.step_count,
            "tool_calls": self.tool_call_count,
            "memory": self.memory,
            "final_observation": cycle_summary,
        }


def demo():
    """Run a brief ReAct demo."""
    agent = ReActAgent(max_steps=5, budget=6)
    result = agent.run(
        goal="Explore the microservices learning material and summarize the key projects"
    )
    print("\n--- Summary ---")
    print(f"Goal: {result['goal']}")
    print(f"Steps taken: {result['steps']}")
    print(f"Tool calls made: {result['tool_calls']} (budget was {agent.budget})")
    print(f"Final observation: {result['final_observation']}")
    print("\nMemory trace (last 3 entries):")
    for entry in result["memory"][-3:]:
        print(f"  - {entry['role']}: {entry['content'][:80]}...")


if __name__ == "__main__":
    demo()
