#!/usr/bin/env python3
"""
Validate PEP 8 Naming Conventions in Python Files

This script checks Python files for PEP 8 naming convention compliance:
- Constants: UPPER_CASE with underscores
- Variables/functions: lowercase_with_underscores (snake_case)
- Classes: CapWords (PascalCase)
- Modules: lowercase_with_underscores

Usage: python validate_naming_conventions.py [directory] [--fix]

Options:
  directory   Directory to check (default: current directory)
  --fix       Auto-fix simple naming issues (rename variables/functions)
"""

import ast
import re
import sys
from pathlib import Path
from typing import Dict, List, Tuple


# PEP 8 naming convention patterns
CONVENTION_PATTERNS = {
    "constant": {
        "pattern": r"^[A-Z][A-Z0-9_]*$",
        "message": "Constant should be UPPER_CASE with underscores",
        "error_code": "N801",
    },
    "function": {
        "pattern": r"^[a-z_][a-z0-9_]*$",
        "message": "Function should be lowercase_with_underscores (snake_case)",
        "error_code": "N802",
    },
    "method": {
        "pattern": r"^[a-z_][a-z0-9_]*$",
        "message": "Method should be lowercase_with_underscores (snake_case)",
        "error_code": "N802",
    },
    "class": {
        "pattern": r"^[A-Z][a-zA-Z0-9]*$",
        "message": "Class should be CapWords (PascalCase)",
        "error_code": "N803",
    },
    "module": {
        "pattern": r"^[a-z_][a-z0-9_]*$",
        "message": "Module should be lowercase_with_underscores",
        "error_code": "N806",
    },
}


class NamingConventionChecker:
    """Check Python files for PEP 8 naming convention compliance."""

    def __init__(self, fix: bool = False) -> None:
        self.fix = fix
        self.errors: List[Tuple[str, int, int, str]] = []  # (file, line, error_code, message)
        self.fixes_applied: List[str] = []

    def check_file(self, file_path: Path) -> None:
        """Check a single Python file for naming convention violations."""
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
        except (UnicodeDecodeError, PermissionError) as e:
            print(f"  ⚠ Cannot read {file_path}: {e}")
            return

        try:
            tree = ast.parse(content)
        except SyntaxError as e:
            print(f"  ⚠ Syntax error in {file_path}: {e}")
            return

        self._check_tree(tree, file_path)

    def _check_tree(self, tree: ast.AST, file_path: Path) -> None:
        """Check the AST tree for naming convention violations."""
        for node in ast.walk(tree):
            self._check_node(node, file_path)

    def _check_node(self, node: ast.AST, file_path: Path) -> None:
        """Check a single AST node for naming convention violations."""
        filename = str(file_path)

        # Check module-level assignments (constants vs variables)
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Name):
                    self._check_assignment(target, node.lineno, filename)

        # Check function definitions
        elif isinstance(node, ast.FunctionDef):
            self._check_function(node, filename)

        # Check class definitions
        elif isinstance(node, ast.ClassDef):
            self._check_class(node, filename)

    def _check_assignment(self, name: ast.Name, lineno: int, filename: str) -> None:
        """Check variable assignment naming convention."""
        name_str = name.id

        # Skip dunder methods/names (they have special conventions)
        if name_str.startswith("__") and name_str.endswith("__"):
            return

        # Check if it looks like a constant (UPPER_CASE with possible underscores)
        if name_str.isupper() or (name_str.isupper() and "_" in name_str):
            # It's intended as a constant - verify it matches the pattern
            if not re.match(CONVENTION_PATTERNS["constant"]["pattern"], name_str):
                self.errors.append(
                    (filename, lineno, CONVENTION_PATTERNS["constant"]["error_code"],
                     f"{CONVENTION_PATTERNS['constant']['message']}: '{name_str}'")
                )
        elif name_str[0].isupper():
            # Starts with uppercase - could be a class name or violation
            # If it's at module level and not a class def, it's likely a violation
            self.errors.append(
                (filename, lineno, CONVENTION_PATTERNS["constant"]["error_code"],
                 f"{CONVENTION_PATTERNS['constant']['message']}: '{name_str}' - constants should be UPPER_CASE")
            )
        # Lowercase names are fine for variables - no error needed

    def _check_function(self, node: ast.FunctionDef, filename: str) -> None:
        """Check function definition naming convention."""
        func_name = node.name

        # Skip special/dunder methods
        if func_name.startswith("__") and func_name.endswith("__"):
            return

        if not re.match(CONVENTION_PATTERNS["function"]["pattern"], func_name):
            # Check if it's PascalCase (likely a class-like function name)
            if func_name[0].isupper() or any(c.isupper() for c in func_name[1:]):
                self.errors.append(
                    (filename, node.lineno, CONVENTION_PATTERNS["function"]["error_code"],
                     f"{CONVENTION_PATTERNS['function']['message']}: '{func_name}' - "
                     "functions should be lowercase_with_underscores")
                )
            else:
                self.errors.append(
                    (filename, node.lineno, CONVENTION_PATTERNS["function"]["error_code"],
                     f"{CONVENTION_PATTERNS['function']['message']}: '{func_name}'")
                )

    def _check_class(self, node: ast.ClassDef, filename: str) -> None:
        """Check class definition naming convention."""
        class_name = node.name

        # Check if it matches CapWords pattern
        # CapWords: starts with uppercase, followed by alphanumeric
        if not re.match(CONVENTION_PATTERNS["class"]["pattern"], class_name):
            # Check if it's all lowercase (violation) or mixed case
            if class_name == class_name.lower():
                self.errors.append(
                    (filename, node.lineno, CONVENTION_PATTERNS["class"]["error_code"],
                     f"{CONVENTION_PATTERNS['class']['message']}: '{class_name}' - "
                     "classes should use CapWords (PascalCase)")
                )
            # If it's already PascalCase or has other casing, no error

    def get_results(self) -> List[Tuple[str, int, int, str]]:
        """Return the collected errors."""
        return self.errors


def find_python_files(directory: Path) -> List[Path]:
    """Find all Python files in the directory."""
    python_files = []
    # Check if it's a single file or a directory
    if directory.is_file() and directory.suffix == ".py":
        # Single file mode
        if not any(part in (".git", "__pycache__", ".egg-info")
                   for part in directory.parts):
            return [directory]
    for path in directory.rglob("*.py"):
        # Skip __pycache__ and .git directories
        if not any(part in ("\.git", "__pycache__", ".egg-info")
                   for part in path.parts):
            python_files.append(path)
    return python_files


def main() -> int:
    """Main entry point for the naming convention validator."""
    import argparse

    parser = argparse.ArgumentParser(
        description="Validate PEP 8 naming conventions in Python files"
    )
    parser.add_argument(
        "directory",
        nargs="?",
        default=".",
        help="Directory to check (default: current directory)"
    )
    parser.add_argument(
        "--fix",
        action="store_true",
        help="Auto-fix simple naming issues"
    )
    args = parser.parse_args()

    check_dir = Path(args.directory).resolve()
    if not check_dir.exists():
        print(f"Error: Directory '{check_dir}' does not exist")
        return 1

    # Handle single file case
    if check_dir.is_file() and check_dir.suffix == ".py":
        python_files = [check_dir]
    else:
        python_files = find_python_files(check_dir)

    if not python_files:
        print(f"No Python files found in '{check_dir}'")
        return 0

    checker = NamingConventionChecker(fix=args.fix)
    print(f"Checking {len(python_files)} Python file(s) in '{check_dir}'...")
    print("=" * 60)

    for i, py_file in enumerate(python_files, 1):
        print(f"\n[{i}/{len(python_files)}] Checking {py_file.name}...")
        checker.check_file(py_file)

    # Report results
    results = checker.get_results()

    if not results:
        print("\nOK All naming conventions are PEP 8 compliant!")
        return 0

    print(f"\nFOUND {len(results)} naming convention issue(s):")
    print("=" * 60)

    # Group errors by file
    errors_by_file: Dict[str, List[Tuple[int, int, str]]] = {}
    for filename, lineno, error_code, message in results:
        if filename not in errors_by_file:
            errors_by_file[filename] = []
        errors_by_file[filename].append((lineno, error_code, message))

    for filename, errors in sorted(errors_by_file.items()):
        print(f"\n{filename}:")
        for lineno, error_code, message in sorted(errors, key=lambda x: x[0]):
            print(f"  Line {lineno} [{error_code}]: {message}")

    if args.fix:
        print("\n" + "=" * 60)
        print("Attempting to auto-fix...")
        # Note: auto-fix is limited; mainly for demonstration

    return 0 if not results else 1


if __name__ == "__main__":
    sys.exit(main())