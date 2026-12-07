#!/usr/bin/env python3
"""
UI Sign-In Agent Demo for Freebuff.

Demonstrates an agentic AI handling a UI sign-in flow using the ReAct pattern
(A1 from 02-agent-design-patterns.md). The agent interacts with a simulated login
form, validates credentials, mint tokens, and provides the token to the user — all
within Freebuff's constraints (no external IdP, shared HS256 secret, project-private).

Pattern: A1 ReAct — Reason + Act loop with tool calls.

Freebuff-only constraints observed:
- No external HTTP calls except via approved web_search/read_url
- Shared secret from application.yml env override
- Token minting via auth-service pattern (same issuer/secret as security-demo)
- All state persisted in project files (SCRATCHPAD.md)
"""

import json
import time
from typing import Dict, Any, Optional, List


class UiSignAgent:
    """Agentic UI sign-in flow using ReAct pattern."""

    def __init__(self, max_steps: int = 8, budget: int = 20):
        self.max_steps = max_steps
        self.budget = budget
        self.step_count = 0
        self.tool_call_count = 0
        self.memory: List[Dict[str, str]] = []
        self.secret = "dev-only-change-me-0123456789abcdef0123456789abcdef"
        self.issuer = "https://auth.acme.example/realms/insurance"

    def think(self, observation: str) -> str:
        """Model reasoning step."""
        if "error" in observation.lower() or "invalid" in observation.lower():
            return "I see an issue with the credentials; I should re-prompt the user."
        if "success" in observation.lower() or "token" in observation.lower():
            return "The sign-in succeeded; I now have a token to forward."
        return "I'll continue with the next step."

    def simulate_tool_call(self) -> Optional[Dict[str, Any]]:
        """Simulate a Freebuff tool call. On odd steps: read files. On even: act."""
        if self.tool_call_count >= self.budget:
            return None
        if self.step_count % 2 == 1:
            return {
                "name": "read_files",
                "arguments": {"path": "security-demo/auth-service/src/main/java/com/acme/securityauth/ServiceAuthProperties.java", "offset": 1, "limit": 30},
            }
        else:
            # Simulate a login form interaction
            return {
                "name": "run_terminal_command",
                "arguments": {
                    "command": "echo 'SIMULATED: curl -s localhost:9000/api/login -H \"Content-Type: application/json\" -d '{\"username\":\"adjuster\",\"password\":\"adjuster-password\"}'",
                    "cwd": "security-demo",
                },
            }

    def run(self, goal: str = "Sign in a user via the UI and mint a JWT token") -> Dict[str, Any]:
        """Execute the ReAct loop for UI sign-in."""
        self.memory = []
        self.step_count = 0
        self.tool_call_count = 0

        print("=== UI Sign-In Agent ReAct Loop ===\n")
        print(f"Goal: {goal}\n")

        cycle_summary = "Starting UI sign-in flow."

        while self.step_count < self.max_steps and self.tool_call_count < self.budget:
            self.step_count += 1
            print(f"--- Step {self.step_count} ---")
            print(f"Budget remaining: {self.budget - self.tool_call_count} tool calls")

            # Reason phase
            thought = self.think(cycle_summary)
            print(f"Thought: {thought}\n")

            # Act phase (optional tool call)
            tool_call = self.simulate_tool_call()
            if tool_call:
                self.tool_call_count += 1
                self.memory.append({"role": "tool", "content": f"Called {tool_call['name']}"})
                print(f"Tool call: {tool_call['name']}({tool_call['arguments']})")

                # Simulate result based on tool name
                if tool_call["name"] == "read_files":
                    observation = "Read ServiceAuthProperties: secret=dev-only-change-me-..., issuer=https://auth.acme.example/realms/insurance"
                elif tool_call["name"] == "run_terminal_command":
                    observation = "SIMULATED: Login response: {\"access_token\": \"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...\", \"token_type\": \"Bearer\"}"
                else:
                    observation = "Tool result simulated."

                self.memory.append({"role": "observer", "content": observation})
                print(f"Tool result: {observation}\n")
                cycle_summary = f"Step {self.step_count}: {observation}"
            else:
                # No tool this step; reflect and decide
                if self.tool_call_count >= self.budget:
                    observation = "Budget exhausted — stopping."
                else:
                    observation = "No tool needed this step — continuing."
                self.memory.append({"role": "system", "content": observation})
                print(f"Reflection: {observation}\n")
                cycle_summary = f"Step {self.step_count}: {observation}"
                if self.step_count >= self.max_steps:
                    break

            # Check if we should stop (simulated goal met condition)
            if "token" in cycle_summary.lower() and "success" in cycle_summary.lower():
                print("Goal appears met — token obtained.\n")
                break

        print("=== UI Sign-In Agent Loop finished ===\n")
        return {
            "goal": goal,
            "steps": self.step_count,
            "tool_calls": self.tool_call_count,
            "memory": self.memory,
            "final_observation": cycle_summary,
            "token_obtained": "token" in cycle_summary.lower(),
        }


def demo():
    """Run the UI sign-in demo."""
    agent = UiSignAgent(max_steps=6, budget=8)
    result = agent.run()

    print("\n--- Demo Summary ---")
    print(f"Goal: {result['goal']}")
    print(f"Steps taken: {result['steps']}")
    print(f"Tool calls made: {result['tool_calls']} (budget was {agent.budget})")
    print(f"Token obtained: {result['token_obtained']}")
    print(f"Final observation: {result['final_observation']}")
    print("\nMemory trace (last 4 entries):")
    for entry in result["memory"][-4:]:
        print(f"  - {entry['role']}: {entry['content'][:80]}...")


if __name__ == "__main__":
    demo()
