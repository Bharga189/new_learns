# Memento Pattern
![Memento animated diagram](images/diagram.jpg)

**Intent:** Without exposing the object's internal state, capture and externalize an object's internal state so that the object can be restored to this state later.

**Problem:**
- You need to undo/rollback changes to an object (e.g., text editor undo, game restore point).
- Simply exposing fields breaks encapsulation; you want a safe snapshot.

**Solution:**
- **Originator** creates a memento snapshot of its current state.
- **Memento** holds the snapshot data (often as an opaque object).
- **Caretaker** keeps the memento but does not operate on or inspect its contents; it just stores and returns it when requested.

**Java Example (text editor with undo):**

```java
// Memento (opaque, just a holder)
public class TextMemento {
    private final String state; // could be more complex fields

    public TextMemento(String state) { this.state = state; }
    public String getState() { return state; }
}

// Originator
public class TextEditor {
    private String content = "";

    public void append(String text) { content += text; }
    public void delete(int n) {
        if (n > content.length()) n = content.length();
        content = content.substring(0, content.length() - n);
    }

    // Create a memento capturing current state
    public TextMemento save() { return new TextMemento(content); }

    // Restore from a memento
    public void restore(TextMemento memento) { content = memento.getState(); }

    @Override
    public String toString() { return content; }
}

// Caretaker (the client that wants undo)
public class EditorHistory {
    private final java.util.Stack<TextMemento> history = new java.util.Stack<>();

    public void push(TextMemento m) { history.push(m); }
    public TextMemento pop() { return history.pop(); }
}

// Client code
TextEditor editor = new TextEditor();
EditorHistory history = new EditorHistory();

editor.append("Hello ");
history.push(editor.save()); // save after "Hello "

editor.append("World");
System.out.println("Current: " + editor); // Hello World

// Undo to last saved state
editor.restore(history.pop());
System.out.println("After undo: " + editor); // Hello 
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class TextEditor {
        -String content
        +append()
        +delete()
        +save(): TextMemento
        +restore()
    }
    class TextMemento {
        -String state
        +getState()
    }
    class EditorHistory {
        -Stack~TextMemento~ history
        +push()
        +pop()
    }
    TextEditor --> TextMemento : creates
    EditorHistory --> TextMemento : stores
```

**Pros:**
- **Encapsulation** – the memento protects the originator's internal state; caretaker cannot tamper with it.
- **Undo/Redo made easy** – just push/pop mementos on a stack.
- **No need for complex copy logic** – the memento can be as simple or as detailed as needed.

**Cons:**
- **Memory usage** – storing full state snapshots can be costly for large objects.
- **Limits on memento contents** – some implementations avoid exposing the memento to the caretaker to preserve encapsulation.
- **Not suitable for very frequent snapshots** – may impact performance.

**When to use:**
- When you need undo/rollback functionality without exposing internal details.
- When a snapshot of object state is needed for restoration (e.g., checkpoint in long-running process).
- When the number of states is manageable and performance impact is acceptable.
