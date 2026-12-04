# Java Naming Conventions Guide

This repository provides a comprehensive collection of Java naming convention examples and validation configuration, following industry best practices and Google Java Style guidelines.

## Overview

Java naming conventions are essential for writing readable, maintainable, and consistent code. This guide covers all major naming element types in Java, with code examples, rules, and automated validation configuration.

## Naming Convention Categories

### 1. Classes: `CapWords` (PascalCase)

**Pattern**: UpperCamelCase - first letter uppercase, each subsequent word uppercase, no underscores

**Rules**:
- Class names should be nouns or noun phrases
- Avoid single-character class names
- All classes (abstract, concrete, final, enum, interface) follow this convention
- Examples: `CustomerOrder`, `DatabaseConnection`, `ThreadPoolExecutor`

**Example**: `Classes.java` - `Circle`, `StudentRecord`, `AppConfig`

### 2. Interfaces: `CapWords` (PascalCase)

**Pattern**: UpperCamelCase, often ending with "able" or "or"

**Rules**:
- Interface names should be written in UpperCamelCase
- Often end with "able" (Runnable, Serializable) or "or" (Comparator)
- Interface names should describe behavior or capability
- All methods in an interface are implicitly public and abstract

**Example**: `Interfaces.java` - `Comparator`, `Runnable`, `Serializable`

### 3. Methods: `lowerCamelCase`

**Pattern**: First letter lowercase, each subsequent word starts with uppercase

**Rules**:
- Method names should be verbs or verb phrases (action-oriented)
- Private methods often start with "is", "has", "get", "set", "do"
- Predicate methods (boolean-returning) often start with "is", "has", "was", "can"
- Getters/setters should follow JavaBean conventions

**Example**: `Methods.java` - `calculateSquare()`, `isEven()`, `convertToUppercase()`

### 4. Variables/Fields: `lowerCamelCase`

**Pattern**: First letter lowercase, each subsequent word starts with uppercase

**Rules**:
- Member fields should be private and accessed via getters/setters
- Local variables should also follow lowerCamelCase
- boolean variables often start with "is", "has", "can", "able"
- Avoid single-character variable names except loop counters (i, j, k)

**Example**: `Variables.java` - `userId`, `userEmail`, `isActive`

### 5. Constants: `UPPER_SNAKE_CASE`

**Pattern**: All uppercase letters with underscores separating words

**Rules**:
- Constant names should be ALL_CAPS with underscores
- Constants should be static and final
- Use for mathematical constants, configuration values, and fixed settings
- Minimum length of 3 characters recommended

**Example**: `Constants.java` - `PI`, `E`, `SPEED_OF_LIGHT`, `MAX_RETRY_ATTEMPTS`

### 6. Packages: `lowercase` (with dots)

**Pattern**: All lowercase, using dots as separators

**Rules**:
- Package names must be all lowercase to avoid conflicts across platforms
- Typically use reverse domain name notation (com.example.project)
- No underscores, hyphens, or special characters
- Sub-packages organize code within a project

**Example**: `com.example.naming.conventions`

### 7. Exceptions: `ends with "Exception"` (PascalCase)

**Pattern**: PascalCase + "Exception" suffix

**Rules**:
- Exception class names must end with "Exception"
- Follow UpperCamelCase before the "Exception" suffix
- Distinguish between checked (extends Exception) and unchecked (extends RuntimeException)
- Standard Java exceptions follow this pattern (IOException, SQLException)

**Example**: `Exceptions.java` - `InvalidArgumentException`, `ResourceNotFoundException`

### 8. Enums: `CapWords` (PascalCase)

**Pattern**: UpperCamelCase for enum type name

**Rules**:
- Enum type names follow PascalCase (same as classes)
- Enum constants (values) should be UPPER_SNAKE_CASE
- Enums can implement interfaces, have methods, fields, and constructors
- Use when you have a fixed set of related constants

**Example**: `Enums.java` - `CompassDirection`, `OrderStatus`, `PriorityLevel`

## File Structure

```
java_naming_conventions/
├── Classes.java          # Class naming conventions (PascalCase)
├── Interfaces.java       # Interface naming conventions (PascalCase)
├── Methods.java          # Method naming conventions (lowerCamelCase)
├── Variables.java        # Variable/field naming conventions (lowerCamelCase)
├── Constants.java        # Constant naming conventions (UPPER_SNAKE_CASE)
├── Packages.java         # Package naming conventions (lowercase with dots)
├── Exceptions.java       # Exception naming conventions (ends with Exception)
├── Enums.java            # Enum naming conventions (CapWords + UPPER_SNAKE_CASE constants)
├── checkstyle.xml       # Checkstyle configuration
├── pyproject.toml       # Project configuration
└── README.md            # This documentation
```

## Automated Validation

### Checkstyle

The project includes Checkstyle configuration (`checkstyle.xml`) that enforces all PEP 8-inspired Java naming conventions.

**Run Checkstyle**:
```bash
# Using Maven
mvn checkstyle:check

# Using Gradle
./gradlew checkstyle

# Directly with checkstyle
java -jar checkstyle-*.jar -c checkstyle.xml src/**/*.java
```

**Configuration** (`pyproject.toml`):
- All naming convention checks are enabled
- Configured for Java 11+ source version
- Outputs to console and XML for CI/CD integration
- Error severity: "error"

### Sample Checkstyle Output

```
$ java -jar checkstyle-8.45.jar -c checkstyle.xml Classes.java
```

Expected: Zero naming convention violations when code follows conventions.

### Custom Validation Script

The `validate_naming_conventions.py` script (from the Python version) can be adapted for Java, or you can use the Checkstyle configuration directly.

## Quick Reference Cheat Sheet

| Convention | Pattern | Example | File |
|---|---|---|---|
| **Classes** | `CapWords` (PascalCase) | `class Circle {}` | `Classes.java` |
| **Interfaces** | `CapWords` (PascalCase) | `interface Runnable {}` | `Interfaces.java` |
| **Methods** | `lowerCamelCase` | `void calculateArea() {}` | `Methods.java` |
| **Variables/Fields** | `lowerCamelCase` | `private String userName;` | `Variables.java` |
| **Constants** | `UPPER_SNAKE_CASE` | `static final double PI = 3.14;` | `Constants.java` |
| **Packages** | `lowercase` with dots | `package com.example;` | `Packages.java` |
| **Exceptions** | `ends with "Exception"` | `class InvalidArgumentException extends Exception {}` | `Exceptions.java` |
| **Enums** | Type: `CapWords`, Constants: `UPPER_SNAKE_CASE` | `enum CompassDirection { NORTH }` | `Enums.java` |

## Best Practices Summary

1. **Consistency is key**: Pick a convention and follow it throughout your project
2. **Readability over brevity**: `calculateTotalPrice()` is better than `ctp()`
3. **Meaningful names**: Names should describe what the data/represent, not its type
4. **Prefix conventions**: Use "is", "has", "get", "set" appropriately for predicates and accessors
5. **Avoid magic numbers**: Use named constants instead of literal values
6. **Package uniqueness**: Use reverse domain name notation to avoid conflicts
7. **Exception specificity**: Be specific about what can go wrong (e.g., vs generic Exception)
8. **Enum design**: Use enums when you have a fixed, closed set of constants

## How to Use This Guide

### As a Learning Resource

Import and use the example classes directly in your projects:

```java
import com.example.naming.conventions.Classes;
import com.example.naming.conventions.Constants;

// Use the examples
Circle circle = new Circle(5.0);
double area = circle.calculateArea();
System.out.println("Area: " + area);
System.out.println("PI constant: " + Constants.PI);
```

### As a Style Guide

Reference the `checkstyle.xml` configuration for project-wide naming convention enforcement:

```xml
<!-- In your project's checkstyle.xml -->
<module name="TypeName">
    <property name="format" pattern="[A-Z][a-zA-Z0-9]*"/>
</module>

<module name="MethodName">
    <property name="format" pattern="[a-z][a-zA-Z0-9]*"/>
</module>
```

Run: `python -m checkstyle your_project/ -c checkstyle.xml`

### As a Reference

Keep the cheat sheet handy when writing Java code, and consult the `README.md` for detailed explanations and examples.

## Additional Resources

- [Google Java Style Guide](https://google.github.io/jstyle/)
- [Oracle Java Tutorials - Naming Conventions](https://docs.oracle.com/javase/tutorial/java/outline/naming.html)
- [Checkstyle Documentation](https://checkstyle.org/)
- [Oracle Code Conventions for the Java Programming Language](https://www.oracle.com/java/technologies/javase/codeconventions/)

---

*This guide is inspired by and references the comprehensive naming convention examples in the `java_naming_conventions` folder, which demonstrates all Java naming conventions with working code and Checkstyle validation.*