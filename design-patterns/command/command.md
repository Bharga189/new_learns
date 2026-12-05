# Command Pattern
![Command animated diagram](images/diagram.jpg)

**Intent:** Encapsulate a request as an object, thereby letting you parameterize clients with different requests, queue or log requests, and support undoable operations.

**Problem:**
- You want to issue operations (like button clicks, menu actions) without hard‑coding which operation to perform.
- You need to support undo/redo, queue commands, or log them.

**Solution:**
- **Command** interface declares an `execute()` method (and optionally `unexecute()` for undo).
- **ConcreteCommand** classes implement the interface by invoking actions on a **Receiver** object.
- **Invoker** triggers the command (e.g., a button press).
- The **Receiver** knows how to perform the actual work.

**Java Example (remote control with on/off commands):**

```java
// Receiver
public class Light {
    private String name;

    public Light(String name) { this.name = name; }
    public void on() { System.out.println(name + " is ON"); }
    public void off() { System.out.println(name + " is OFF"); }
}

// Command interface
public interface Command {
    void execute();
    void undo();
}

// Concrete commands
public class LightOnCommand implements Command {
    private Light light;

    public LightOnCommand(Light l) { this.light = l; }
    @Override public void execute() { light.on(); }
    @Override public void undo() { light.off(); }
}

public class LightOffCommand implements Command {
    private Light light;

    public LightOffCommand(Light l) { this.light = l; }
    @Override public void execute() { light.off(); }
    @Override public void undo() { light.on(); }
}

// Invoker
public class RemoteControl {
    private Command[] onCommands;
    private Command[] offCommands;
    private Command undoCommand;

    public RemoteControl() {
        onCommands = new Command[7];
        offCommands = new Command[7];
        Command noCommand = new NoCommand();
        for (int i = 0; i < 7; i++) {
            onCommands[i] = noCommand;
            offCommands[i] = noCommand;
        }
        undoCommand = noCommand;
    }

    public void setCommand(int slot, Command onCommand, Command offCommand) {
        onCommands[slot] = onCommand;
        offCommands[slot] = offCommand;
    }

    public void onButtonWasPushed(int slot) {
        onCommands[slot].execute();
        undoCommand = onCommands[slot];
    }

    public void offButtonWasPushed(int slot) {
        offCommands[slot].execute();
        undoCommand = offCommands[slot];
    }

    public void undoButtonWasPushed() {
        undoCommand.undo();
    }
}

// Client code
Light livingRoomLight = new Light("Living Room");
Command lightOn = new LightOnCommand(livingRoomLight);
Command lightOff = new LightOffCommand(livingRoomLight);

RemoteControl remote = new RemoteControl();
remote.setCommand(0, lightOn, lightOff);

remote.onButtonWasPushed(0);   // turns light on
remote.offButtonWasPushed(0);  // turns light off
remote.undoButtonWasPushed();  // turns light back on (undo)
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Command {
        <<interface>>
        +execute()
        +undo()
    }
    class LightOnCommand {
        +execute()
        +undo()
    }
    class LightOffCommand {
        +execute()
        +undo()
    }
    class Light {
        +on()
        +off()
    }
    class RemoteControl {
        +onButtonWasPushed()
        +offButtonWasPushed()
        +undoButtonWasPushed()
    }
    Command <|-- LightOnCommand
    Command <|-- LightOffCommand
    LightOnCommand --> Light : uses
    LightOffCommand --> Light : uses
    RemoteControl : invokes commands
```

**Pros:**
- **Parameterize objects with operations** – you can pass commands as method arguments, store them, etc.
- **Undo/Redo support** – by implementing `undo()`.
- **Decouples caller from receiver** – the invoker doesn't need to know what operation is being performed.

**Cons:**
- **Increases number of classes** – each command gets its own class.
- **May be overkill** for simple actions that never need undo/queueing.
- **Requires a receiver** – you must know what object performs the work.

**When to use:**
- When you need to parameterize objects with operations.
- When you want to support undo/redo functionality.
- When you need to queue, log, or schedule operations (e.g., macro recording).
