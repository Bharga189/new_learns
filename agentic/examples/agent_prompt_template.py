#!/usr/bin/env python3
"""
Agent prompt template generator for Freebuff.

This script generates structured prompts for different agent personas,
following the skeleton from 05-step-by-step-guide.md.

Usage:
    python agent_prompt_template.py --role "backend-worker" --goal "Add Order entity" --budget 15
"""

import argparse
import textwrap
from typing import List


def build_prompt(
    role: str,
    goal: str,
    budget: int = 20,
    context_files: List[str] = None,
    constraints: List[str] = None,
    handoff: str = "",
) -> str:
    """Generate a structured agent prompt for Freebuff."""
    context_files = context_files or []
    constraints = constraints or []
    constraints_str = "\n".join(f"- {c}" for c in constraints) if constraints else "- None specified"
    files_str = "\n".join(f"  - {f}" for f in context_files) if context_files else "  - (none yet; explore first)"

    prompt = textwrap.dedent(f"""\
        You are a Freebuff agent with the following role: {role}.

        ## Goal
        {goal}

        ## Constraints
        - Stay inside the project root.
        - Ask before any destructive action.
        - Budget: {budget} tool calls total.
        - Verification: run the narrowest relevant check after each edit.
        {constraints_str}

        ## Relevant files
        {files_str}

        ## Hand-off note from previous agent (if any)
        {handoff if handoff else "(none — this is the first agent in the chain)"}

        ## Memory protocol
        - Read SCRATCHPAD.md at the start of each turn.
        - Append a new entry to SCRATCHPAD.md after each completed step.
        - When budget is tight, summarize older entries.

        ## Execution protocol
        1. Observe: read the relevant files to understand current state.
        2. Plan: write a todo list with write_todos.
        3. Act: make the smallest change that advances the goal.
        4. Verify: run the relevant test or check.
        5. Reflect: update SCRATCHPAD.md; decide continue / stop / hand off.

        Begin by observing the relevant files, then plan, then act.
    """)
    return prompt


def main():
    parser = argparse.ArgumentParser(description="Generate a Freebuff agent prompt")
    parser.add_argument("--role", required=True, help="Agent role/persona")
    parser.add_argument("--goal", required=True, help="One-line goal")
    parser.add_argument("--budget", type=int, default=20, help="Tool-call budget")
    parser.add_argument("--files", nargs="*", default=[], help="Context files")
    parser.add_argument("--constraints", nargs="*", default=[], help="Constraints")
    parser.add_argument("--handoff", default="", help="Hand-off note text")
    args = parser.parse_args()

    prompt = build_prompt(
        role=args.role,
        goal=args.goal,
        budget=args.budget,
        context_files=args.files,
        constraints=args.constraints,
        handoff=args.handoff,
    )
    print(prompt)


if __name__ == "__main__":
    main()
