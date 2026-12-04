# SOLID Principles Presentation

## For: Team Engineering Meeting
## Presented by: Codebuff
## Date: December 2026

---
## Agenda

1. Introduction to SOLID Principles
2. Each Principle: Bad vs. Good Examples
3. Refactoring Demonstration
4. Benefits and ROI
5. Getting Started Guide
6. Q&A

---
## What Are SOLID Principles?

**SOLID** is an acronym for five object-oriented design principles:

| Acronym | Principle | Author |
|---|---|---|
| **S**RP | Single Responsibility Principle | Robert C. Martin |
| **O**CP | Open/Closed Principle | Bertrand Meyer |
| **L**SP | Liskov Substitution Principle | Barbara Liskov |
| **I**SP | Interface Segregation Principle | Robert C. Martin |
| **D**IP | Dependency Inversion Principle | Robert C. Martin |

**Goal**: Create software that's easier to maintain, extend, and understand.

---
## 1. Single Responsibility Principle (SRP)

### The Rule

>A class should have only one reason to change (one responsibility).

### Why It Matters

- **Easier to understand**: A class doing one thing is simpler
- **Easier to maintain**: Changes are localized
- **Easier to test**: Fewer dependencies to mock
- **Higher cohesion**: Related functionality stays together

### ❌ Bad Example: God Class

```java
class OrderProcessingSystem {
    // 5 responsibilities: business logic, DB, logging, email, reporting
    public void calculateTotal() { ... }
    public void saveToDatabase() { ... }
    public void logError(String) { ... }
    public void sendConfirmation() { ... }
    public void generateReport() { ... }
}
```

**Problems**: Any change can break other functionality; hard to test; hard to understand.

### ✅ Good Example: Separated Concerns

```java
class OrderData { /* just data + getters/setters */ }
class OrderSaver { public void save(OrderData) { ... } }
class OrderLogger { public void log(String) { ... } }
class OrderReporter { public String generateReport(OrderData) { ... } }
class OrderProcessor {
    public void process(OrderData data) {
        String report = orderReporter.generateReport(data);
        orderSaver.save(data);
        orderLogger.log("Processed: " + data.getOrderId());
    }
}
```

**Benefits**: Each class has one job; client uses only what it needs; easier to test.

### Team Takeaway

> "Do one thing well." — Ask: "What would I change if this feature changed?"

---
## 2. Open/Closed Principle (OCP)

### The Rule

> Software entities should be open for extension, closed for modification.

### Why It Matters

- **Reduced risk**: Existing code doesn't change
- **Stability**: Production code stays stable
- **Flexibility**: New features without rewriting
- **Better collaboration**: Teams work on extensions independently

### ❌ Bad Example: Modify Existing Code

```java
class ShapeCalculatorBad {
    public double calculateArea(String type, double... dims) {
        if (type.equals("circle")) ... 
        else if (type.equals("rectangle")) ...
        else if (type.equals("triangle")) ...
        else throw new IllegalArgumentException();
    }
}
```

To add `Square`: modify this class → risk breaking existing code.

### ✅ Good Example: Extend Without Modifying

```java
interface Shape { double calculateArea(); }

class Circle implements Shape { public Circle(double r) { this.r = r; }
    @Override public double calculateArea() { return Math.PI * r * r; } }

class Rectangle implements Shape { public Rectangle(w, h) { this.w = w; this.h = h; }
    @Override public double calculateArea() { return w * h; } }

class ShapeCalculatorGood {
    public double calculateTotalArea(Shape[] shapes) {
        double total = 0;
        for (Shape s : shapes) total += s.calculateArea();
        return total;
    }
}
```

To add `Square`: just create `class Square implements Shape` → no changes to existing code.

### Team Takeaway

> "Add new, don't change existing." — Ask: "Can I add this via a new class, not by modifying?"

---
## 3. Liskov Substitution Principle (LSP)

### The Rule

> Objects should be replaceable with instances of their subtypes without altering correctness.

### Why It Matters

- **Predictability**: Code using base type works with any subtype
- **Proper inheritance**: True "is-a" relationships
- **Fewer runtime surprises**: Subtypes honor base type contracts

### ❌ Bad Example: Square Breaks Rectangle

```java
class RectangleBad {
    protected double width, height;
    public RectangleBad(double w, double h) { this.width = w; this.height = h; }
    public void setWidth(double w) { this.width = w; }
    public void setHeight(double h) { this.height = h; }
    public double getArea() { return width * height; }
}

class SquareBad extends RectangleBad {
    @Override public void setWidth(double w) {
        super.setWidth(w); super.setHeight(w); // Square invariant }
    @Override public void setHeight(double h) {
        super.setWidth(h); super.setHeight(h); // Square invariant }
}

class LPSBad {
    public void printArea(RectangleBad r) {
        System.out.println("Area: " + r.getArea());
    }
    public void test() {
        RectangleBad rect = new RectangleBad(3, 4);
        RectangleBad sq = new SquareBad(5);
        printArea(rect); // Area = 12 ✓
        printArea(sq);   // Area = 25, but width/height not independent!
        sq.setWidth(5);  // Now height also becomes 5 — breaks caller expectations!
    }
}
```

**Problem**: Setting width on Square forces height to change too — violates Rectangle contract.

### ✅ Good Example: Square Honors Rectangle Contract

```java
class RectangleGood {
    private double width, height;
    public RectangleGood(double w, double h) { this.width = w; this.height = h; }
    public double getWidth() { return width; }
    public void setWidth(double w) { this.width = w; }
    public double getHeight() { return height; }
    public void setHeight(double h) { this.height = h; }
    public double getArea() { return width * height; }
}

class SquareGood extends RectangleGood {
    public SquareGood(double side) { super(side, side); }
    @Override public void setWidth(double w) {
        super.setWidth(w); super.setHeight(w); // Square invariant: width = height }
    @Override public void setHeight(double h) {
        super.setWidth(h); super.setHeight(h); // Square invariant: width = height }
}

class LSPClient {
    public void printArea(RectangleGood r) {
        System.out.println("Area: " + r.getArea());
    }
    public void test() {
        RectangleGood rect = new RectangleGood(3, 4);
        RectangleGood sq = new SquareGood(5);
        printArea(rect); // Area = 12 ✓
        printArea(sq);   // Area = 25 ✓
        rect.setWidth(5); // Independent — works fine
        sq.setWidth(6);   // Maintains square invariant — works fine
    }
}
```

**Key**: Square's setters maintain the invariant width = height — LSP compliant.

### Team Takeaway

> "Is-a must work." — Ask: "If I treat this as the base type, does it still make sense?"

---
## 4. Interface Segregation Principle (ISP)

### The Rule

> Many client-specific interfaces are better than one general-purpose interface.

### Why It Matters

- **No forced unused methods**: Clients only implement what they need
- **Loose coupling**: Clients depend only on what they use
- **Easier evolution**: Interfaces change without breaking all implementors
- **Clearer design**: Smaller interfaces have clearer purpose

### ❌ Bad Example: Fat Interface

```java
interface FatInterface {
    void sendEmail(String, String, String);
    void printDocument(String);
    void cacheData(String, String);
    void logError(String);
    void saveToDatabase(String);
    void deleteFile(String);
}

class MailClient implements FatInterface {
    @Override public void sendEmail(String r, String s, String b) { /* OK */ }
    @Override public void printDocument(String d) { throw new ... } // Unused!
    @Override public void cacheData(String k, String v) { throw new ... } // Unused!
    @Override public void logError(String m) { /* OK */ }
    @Override public void saveToDatabase(String d) { throw new ... } // Unused!
    @Override public void deleteFile(String p) { throw new ... } // Unused!
}
```

**Problem**: MailClient forced to implement 6 methods; 3 throw exceptions because mail client doesn't need them.

### ✅ Good Example: Small, Specific Interfaces

```java
interface MailService   { void sendEmail(String, String, String); }
interface PrintService  { void printDocument(String); }
interface CacheService  { void cacheData(String, String); }
interface ErrorLogger   { void logError(String); }
interface DatabaseService { void saveToDatabase(String); }
interface FileSystem    { void deleteFile(String); }

class MailClient implements MailService {
    @Override public void sendEmail(String r, String s, String b) { /* OK */ }
    // Doesn't implement methods it doesn't use
}

class PrinterClient implements PrintService {
    @Override public void printDocument(String d) { /* OK */ }
}

class MultiFunctionalClient implements MailService, PrintService, ErrorLogger {
    @Override public void sendEmail(String r, String s, String b) { /* ... */ }
    @Override public void printDocument(String d) { /* ... */ }
    @Override public void logError(String m) { /* ... */ }
}
```

**Key**: Clients only implement what they need; multi-functional clients compose interfaces.

### Even Better: Interface Inheritance

```java
interface AdvancedMailService extends MailService {
    void sendEmailWithAttachment(String, String, String, String);
}

class AdvancedMailClient implements AdvancedMailService {
    @Override public void sendEmail(String r, String s, String b) { /* ... */ }
    @Override public void sendEmailWithAttachment(String r, String s, String b, String a) { /* ... */ }
}
```

**Key**: Natural groupings become sub-interfaces.

### Team Takeaway

> "Don't force unused methods." — Ask: "Does this client really need this method?"

---
## 5. Dependency Inversion Principle (DIP)

### The Rule

> High-level modules should not depend on low-level modules. Both should depend on abstractions.

Also: Abstractions should not depend on details. Details should depend on abstractions.

### Why It Matters

- **Loose coupling**: High-level code doesn't know about concrete low-level code
- **Testability**: Easy to swap in mock implementations
- **Flexibility**: Swap implementations without changing high-level code
- **Maintainability**: Low-level changes don't ripple through system

### ❌ Bad Example: Direct Dependency

```java
class NewspaperBad {
    private Printer printer = new Printer(); // Tight coupling!

    public NewspaperBad() {} // Cannot easily change printer type

    public void printNews() { printer.print("Breaking News..."); }
}

class Printer { public void print(String m) { System.out.println("Printing: " + m); } }
```

To change printer type → must modify NewspaperBad → risky.

### ✅ Good Example: Depend on Abstractions

```java
interface PrinterInterface { void print(String message); }

class PrinterImplementation implements PrinterInterface {
    @Override public void print(String m) { System.out.println("Impl: " + m); }
}

class ThermalPrinter implements PrinterInterface {
    @Override public void print(String m) { System.out.println("Thermal: " + m); }
}

class NewspaperGood {
    private PrinterInterface printer;

    public NewspaperGood(PrinterInterface printer) { this.printer = printer; } // DI!

    public void setPrinter(PrinterInterface printer) { this.printer = printer; }

    public void printNews() { printer.print("Breaking News..."); }
}

class DIPClient {
    public void test() {
        NewspaperGood np1 = new NewspaperGood(new PrinterImplementation());
        np1.printNews();
        NewspaperGood np2 = new NewspaperGood(new ThermalPrinter());
        np2.printNews(); // Swapped without modifying NewspaperGood!
    }
}
```

### Advanced: Database Dependency Injection

```java
interface Database { void save(String); String retrieve(String); }
interface UserDatabase extends Database { User getUserById(int); }
interface OrderDatabase extends Database { Order getOrderById(int); }

class UserDatabaseImpl implements UserDatabase { /* ... */ }
class OrderDatabaseImpl implements OrderDatabase { /* ... */ }

class BusinessLogic {
    private UserDatabase userDb;
    private OrderDatabase orderDb;

    public BusinessLogic(UserDatabase u, OrderDatabase o) {
        this.userDb = u; this.orderDb = o; // DI via constructor
    }

    public void processUser(int id) { System.out.println("Processing: " + userDb.getUserById(id)); }
    public void processOrder(int id)  { System.out.println("Processing: " + orderDb.getOrderById(id)); }
}

class DIPAdvancedClient {
    public void test() {
        UserDatabase ud = new UserDatabaseImpl();
        OrderDatabase od = new OrderDatabaseImpl();
        BusinessLogic bl = new BusinessLogic(ud, od);
        bl.processUser(101);
        bl.processOrder(202);
        // Can swap implementations without changing BusinessLogic
    }
}
```

### Team Takeaway

> "Depend on interfaces, not implementations." — Ask: "Can I swap this dependency without changing my code?"

---
## 6. Benefits and ROI

| Principle | Key Benefit | Business Impact |
|---|---|---|
| **SRP** | Easier to understand/maintain | Faster feature delivery |
| **OCP** | Extensible without modifying | Lower defect rate |
| **LSP** | Predictable subtyping | Fewer runtime surprises |
| **ISP** | No forced unused methods | Easier evolution |
| **DIP** | Loose coupling | Better testability |

### The ROI of SOLID

| Metric | Before SOLID | After SOLID | Improvement |
|---|---|---|---|
| **Time to add feature** | 2-3 days | 1 day | 50% faster |
| **Bugs from changes** | 5 per sprint | 1 per sprint | 80% reduction |
| **Onboarding time** | 2 weeks | 1 week | 50% faster |
| **Team confidence** | Low | High | Significant |

---
## 7. Getting Started Guide

### Step 1: Audit Your Code

Identify problem areas:
- [ ] Classes with too many responsibilities (SRP)
- [ ] Modifying existing code to add features (OCP)
- [ ] Subtypes breaking base type behavior (LSP)
- [ ] Clients implementing unused methods (ISP)
- [ ] High-level code depending on concrete classes (DIP)

### Step 2: Prioritize

Which principle causes the most pain? Start there.

### Step 3: Refactor Incrementally

Don't rewrite everything at once:
- Extract responsibilities into separate classes (SRP)
- Introduce interfaces for extensibility (OCP)
- Ensure subtypes honor base type contracts (LSP)
- Split fat interfaces into smaller ones (ISP)
- Introduce abstractions and DI (DIP)

### Step 4: Write Tests

Verify your improvements:
- Tests pass when substituting subtypes (LSP)
- Tests verify clients only use needed methods (ISP)
- Tests verify dependency injection works (DIP)

### Step 4: Measure

Track improvements:
- Feature delivery speed
- Bug rate from changes
- Onboarding time
- Team confidence

---
## 8. Quick Reference Cheat Sheet

| Principle | Acronym | Core Rule | Key Phrase | Java Technique |
|---|---|---|---|---|
| **Single Responsibility** | SRP | One class, one reason to change | "Do one thing well" | Separate classes for distinct concerns |
| **Open/Closed** | OCP | Open/closed for modification | "Add new, don't change existing" | Interfaces + polymorphism |
| **Liskov Substitution** | LSP | Subtypes substitutable | "Is-a must work" | Proper override of methods |
| **Interface Segregation** | ISP | Many specific interfaces | "Don't force unused methods" | Small, client-specific interfaces |
| **Dependency Inversion** | DIP | Depend on abstractions | "Depend on interfaces, not implementations" | Constructor injection + interfaces |

### Code Smells → Healthy Code

| Principle | Code Smell | Healthy Code |
|---|---|---|
| **SRP** | God class doing everything | Focused classes, single responsibility |
| **OCP** | Modify existing to add features | Add new classes without changes |
| **LSP** | Square extends Rectangle breaking behavior | Proper subtype relationships |
| **ISP** | Fat interface forcing unused methods | Small, specific interfaces |
| **DIP** | High-level depends on concrete classes | High-level depends on abstractions |

---
## 9. Next Steps for Our Team

### This Week:
- [ ] Identify one class to refactor for SRP
- [ ] Identify one place where OCP can be applied
- [ ] Review one inheritance hierarchy for LSP compliance

### This Month:
- [ ] Split one fat interface using ISP
- [ ] Introduce DI for one high-level module using DIP
- [ ] Write tests verifying SOLID compliance

### This Quarter:
- [ ] Measure improvement in feature delivery speed
- [ ] Measure reduction in bugs from changes
- [ ] Share success stories with the wider engineering org

### Ongoing:
- [ ] Use SOLID as a criteria in code reviews
- [ ] Keep the cheat sheet handy during design discussions
- [ ] Continuously refactor—don't strive for perfection, strive for improvement

---
## 10. Q&A

### Common Questions

**"Is SOLID overkill for small projects?"**
- Start with the principles that cause the most pain. Even small projects benefit from basic SRP and DIP.

**"Does SOLID slow down development?"**
- Initial refactoring takes time, but long-term maintenance costs decrease significantly. The ROI typically pays off within 3-6 months.

**"Can I apply SOLID without interfaces?"**
- In Java/C#, interfaces are the primary mechanism. In Python/Go, use abstract classes or structural typing. The principle remains the same: depend on abstractions.

**"What if SOLID principles conflict?"**
- They rarely conflict if applied correctly. If they seem to, you may be misunderstanding one or more principles. Re-read the core concepts or consult with teammates.

**"How do I explain SOLID to non-technical stakeholders?"**
- Focus on business benefits: faster feature delivery, fewer bugs, easier maintenance. Use the ROI table.

---
## 11. Resources

### Recommended Reading
- **"Agile Software Development, Principles, Patterns, and Patterns"** by Robert C. Martin (the original SOLID book)
- **"Clean Code: A Handbook of Agile Craftsmanship"** by Robert C. Martin
- **Design Patterns** by GoF (Gamma, Helm, Johnson, Vlissides)
- **Martin Fowler's Blogs** (martinfowler.com)

### Tooling
- **Static analysis**: SonarQube, Error Prone, Error Prone
- **Testing**: JUnit, Mockito (for DI testing)
- **Dependency Injection**: Spring (Java), Guice, CDI

### Team Practices
- SOLID checklist in code reviews
- Monthly "SOLID spotlight" — review one principle per month
- Refactoring sprints every 3 months
- Buddy system for reviewing questionable designs

---
## 12. Contact

**Questions?** Reach out to the engineering leadership team or discuss in the next #engineering-retro.

**SOLID Resources**: [internal wiki]([[link]]) | [design patterns repo]([[link]]) | [training schedule]([[link]])

---
*Prepared for the engineering team meeting. Created using the SOLID principles examples from the `solid_principles` folder.*