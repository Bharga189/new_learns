# Facade Pattern
![Facade animated diagram](images/diagram.gif)

**Intent:** Provide a unified, high‑level interface to a subsystem, making it easier to use. Facade defines a higher‑level interface that makes the subsystem easier to use.

**Problem:**
- A subsystem has many classes, each with its own set of methods, making it cumbersome for clients to locate and invoke the right operations.
- Clients end up with many import statements and complex initialization code.

**Solution:**
- **Facade** is a single class that wraps the subsystem's functionality and exposes a simpler set of methods.
- Clients call the Facade methods instead of dealing with many subsystems directly.
- The Facade can internally use one or more subsystems, hiding the complexity.

**Java Example (computer startup):**

```java
// Subsystem 1: CPU
public class Cpu {
    public void freeze() { System.out.println("CPU freezes"); }
    public void jump(long position) { System.out.println("CPU jumps to " + position); }
    public void execute() { System.out.println("CPU executes"); }
}

// Subsystem 2: Memory
public class Memory {
    public void load(long address, byte[] data) { System.out.println("Memory loads data at " + address); }
    public void allocate() { System.out.println("Memory allocated"); }
}

// Subsystem 3: Disk
public class Disk {
    public void read(long lba, byte[] buffer) { System.out.println("Disk reads sector " + lba); }
    public void write(long lba, byte[] data) { System.out.println("Disk writes sector " + lba); }
}

// Facade
public class ComputerFacade {
    private Cpu cpu;
    private Memory memory;
    private Disk disk;

    public ComputerFacade() {
        this.cpu = new Cpu();
        this.memory = new Memory();
        this.disk = new Disk();
    }

    public void start() {
        System.out.println("Starting computer...");
        cpu.freeze();
        memory.allocate();
        disk.read(0, new byte[256]); // read boot sector
        cpu.jump(0);
        cpu.execute();
        System.out.println("Computer started!");
    }

    public void shutDown() {
        System.out.println("Shutting down computer...");
        cpu.freeze();
        // no need to call other subsystems
        System.out.println("Computer off.");
    }
}

// Client code
ComputerFacade pc = new ComputerFacade();
pc.start();   // one‑liner starts the whole system
pc.shutDown();
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Cpu {
        +freeze()
        +jump()
        +execute()
    }
    class Memory {
        +load()
        +allocate()
    }
    class Disk {
        +read()
        +write()
    }
    class ComputerFacade {
        -Cpu cpu
        -Memory memory
        -Disk disk
        +start()
        +shutDown()
    }
    Cpu --> ComputerFacade : used by
    Memory --> ComputerFacade : used by
    Disk --> ComputerFacade : used by
    ComputerFacade : provides simplified interface
```

**Pros:**
- **Hides subsystem complexity** – clients only need to know the Facade.
- **Reduce dependencies** – clients depend on a single class rather than many.
- **Easier to understand and use** – high‑level API makes the subsystem approachable.

**Cons:**
- **Facade can become a God object** – if it tries to expose too much, it may violate Single Responsibility.
- **May not cover all subsystem features** – some advanced functionality might still require direct subsystem access.
- **Additional layer** – one more class to maintain.

**When to use:**
- When you want to provide a simple entry point to a complex subsystem.
- When clients don't need the full power of the subsystem; a subset of features suffices.
- When you need to decouple the client from the internal components of the subsystem (e.g., during initial application setup).
