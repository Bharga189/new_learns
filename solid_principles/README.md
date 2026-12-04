# SOLID Principles in Java

This repository provides a comprehensive collection of Java examples demonstrating the **SOLID principles** - five fundamental design guidelines for writing maintainable, flexible, and extensible object-oriented code.

## 📁 Folder Structure

| File | Principle | Focus |
|---|---|---|
| `SingleResponsibility.java` | SRP | One reason to change - a class should have only one responsibility |
| `OpenClosed.java` | OCP | Open/closed - open for extension, closed for modification |
| `LiskovSubstitution.java` | LSP | Liskov substitution - subtypes must be substitutable for base types |
| `InterfaceSegregation.java` | ISP | Interface segregation - many client-specific interfaces vs. one general-purpose |
| `DependencyInversion.java` | DIP | Dependency inversion - depend on abstractions, not concretions |
| `README.md` | All | Documentation with quick-reference cheat sheet |

---

## 🏷️ Principles Overview

### 1. **Single Responsibility Principle (SRP)**
*A class should have only one reason to change (one job/responsibility).*

- **Bad**: `ReportGeneratorBad` - handles business logic, database operations, logging, and formatting
- **Good**: Separated into `ReportData`, `ReportSaver`, `ReportLogger`, `ReportFormatter`
- **Client**: `ReportClient` uses only the classes it needs

**Key takeaway**: A class should do one thing and do it well.

### 2. **Open/Closed Principle (OCP)**
*Software entities should be open for extension but closed for modification.*

- **Bad**: `ShapeCalculatorBad` - must modify when adding new shapes
- **Good**: `ShapeCalculatorGood` + `Shape` interface + `Circle`, `Rectangle`, `Triangle`
- **Key takeaway**: Add new behavior by creating new classes, not modifying existing ones

### 3. **Liskov Substitution Principle (LSP)**
*Subtypes must be substitutable for their base types without altering the correctness of the program.*

- **Bad**: `SquareBad` extends `RectangleBad` - breaks width/height independence
- **Good**: `SquareGood` extends `RectangleGood` - properly maintains invariants
- **Client**: `LspClient` works with both `RectangleGood` and `SquareGood`

**Key takeaway**: Subtypes must honor the expectations of the base type.

### 4. **Interface Segregation Principle (ISP)**
*Many client-specific interfaces are better than one general-purpose interface.*

- **Bad**: `FatInterface` - 6 methods, clients forced to implement unused methods
- **Good**: Small interfaces - `MailService`, `PrintService`, `CacheService`, etc.
- **Client patterns**:
  - `MailClient` implements only `MailService`
  - `PrinterClient` implements only `PrintService`
  - `MultiFunctionalClient` implements multiple interfaces
  - `InterfaceCompositionClient` composes interfaces as needed

**Key takeaway**: Clients should not be forced to depend on methods they don't use.

### 5. **Dependency Inversion Principle (DIP)**
*High-level modules should not depend on low-level modules. Both should depend on abstractions.*

- **Bad**: `NewspaperBad` directly depends on `Printer` concrete class
- **Good**: `NewspaperGood` depends on `PrinterInterface`, with `PrinterImplementation` and `ThermalPrinter` as concrete implementations
- **Advanced**: `BusinessLogic` depends on `UserDatabase` and `OrderDatabase` interfaces
- **Key takeaway**: Depend on abstractions; concretions depend on abstractions.

---

## 📊 Quick Reference Cheat Sheet

| Principle | Acronym | Core Rule | Key Phrase |
|---|---|---|---|
| **Single Responsibility** | SRP | One class, one reason to change | "Do one thing well" |
| **Open/Closed** | OCP | Open for extension, closed for modification | "Add new, don't change existing" |
| **Liskov Substitution** | LSP | Subtypes must be substitutable | "Is-a relationship must work" |
| **Interface Segregation** | ISP | Many specific interfaces vs. one general | "Don't force unused methods" |
| **Dependency Inversion** | DIP | Depend on abstractions, not concretions | "Depend on interfaces, not implementations" |

---

## 🛠️ Usage

### As a Learning Resource
```java
// Import and use SOLID principle examples
import com.example.solid.SingleResponsibility;
import com.example.solid.OpenClosed;
import com.example.solid.LiskovSubstitution;
import com.example.solid.InterfaceSegregation;
import com.example.solid.DependencyInversion;

// Example: Demonstrate SRP
ReportData data = new ReportData("1,2,3,4,5");
ReportClient client = new ReportClient(data);
client.generateAndSaveReport();
```

### As a Style Guide
Reference the `README.md` cheat sheet when designing classes and interfaces to ensure SOLID compliance.

### As a Reference
Keep the quick-reference cheat sheet handy when:
- Designing new classes
- Refactoring existing code
- Reviewing code quality
- Onboarding new team members

---

## 🎯 Principles in Detail

### SRP (Single Responsibility Principle)
- A class should have only one job
- Separate concerns into different classes
- Easier to maintain, test, and understand
- Example: `ReportData` (data) + `ReportSaver` (DB) + `ReportLogger` (logging) + `ReportFormatter` (formatting)

### OCP (Open/Closed Principle)
- Software entities should be open for extension but closed for modification
- Add new functionality by creating new classes, not modifying existing ones
- Use interfaces and polymorphism to achieve this
- Example: `Shape` interface + `Circle`, `Rectangle`, `Triangle` - add new shapes without changing `ShapeCalculatorGood`

### LSP (Liskov Substitution Principle)
- Subtypes must be substitutable for their base types
- Square-is-a-Rectangle relationship must honor the contract
- Override methods in a way that doesn't break client expectations
- Example: `SquareGood` extends `RectangleGood` with proper setWidth/setHeight that maintain square invariant

### ISP (Interface Segregation Principle)
- Many small, client-specific interfaces are better than one general-purpose interface
- Clients should only depend on methods they use
- Use interface composition to build larger behaviors
- Example: `MailService`, `PrintService`, `CacheService` - clients implement only what they need

### DIP (Dependency Inversion Principle)
- High-level modules should not depend on low-level modules
- Both should depend on abstractions (interfaces)
- Abstractions should not depend on details; details depend on abstractions
- Use dependency injection to provide implementations
- Example: `NewspaperGood` depends on `PrinterInterface`, with `PrinterImplementation` and `ThermalPrinter`

---

## 📈 Benefits of SOLID Principles

Applying SOLID principles leads to:

| Benefit | Description |
|---|---|
| **Maintainability** | Easier to understand, modify, and debug code |
| **Flexibility** | Easier to add new features without breaking existing code |
| **Testability** | Easier to write unit tests with isolated components |
| **Reusability** | Components are more reusable due to loose coupling |
| **Scalability** | Systems can grow more easily with clear boundaries |
| **Collaboration** | Teams can work on different parts independently |

---

## 🚀 Getting Started

### Compile and run the examples:
```bash
# Navigate to the folder
cd solid_principles

# Compile all Java files
javac -d solid_principles/ solid_principles/*.java

# Run a specific example
java com.example.solid.SingleResponsibility
# or
java com.example.solid.OpenClosed
# etc.
```

### Verify compilation:
```bash
$ javac -d solid_principles/ solid_principles/*.java
# Success: compiles with zero errors
```

---

## 📦 Repository

The `solid_principles` folder is available in the remote repository, providing a complete reference for SOLID principles with working Java code examples, demonstrations, and documentation.

---

## 🎓 Further Learning

- **Refactoring**: Study how to apply SOLID principles when refactoring existing code
- **Design Patterns**: Explore how design patterns (Factory, Strategy, Decorator) relate to SOLID
- **Testing**: Write unit tests that validate SOLID compliance
- **Code Reviews**: Use SOLID principles as criteria in code review checklists

---

*This repository was created to provide a practical, working reference for the SOLID principles in Java. Each principle is demonstrated with "bad" (violating) and "good" (compliant) examples, making it easy to understand the concepts and apply them to real-world code.*