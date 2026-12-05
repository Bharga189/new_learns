# Adapter Pattern
![Adapter animated diagram](images/diagram.jpg)

**Intent:** Convert the interface of a class into another interface clients expect. Adapter lets classes work together that couldn't otherwise because of incompatible interfaces.

**Problem:**
- You have an existing class (Adaptee) with a useful interface, but the client code expects a different interface.
- You don't want to modify the Adaptee or the client code.

**Solution:**
- **Target** interface clients expect.
- **Adaptee** class with the existing interface you want to reuse.
- **Adapter** implements Target and holds an Adaptee instance, translating calls from Target to Adapee.

**Java Example (legacy media player):**

```java
// Target interface clients expect
public interface MediaPlayer {
    void play(String filename);
}

// Adaptee – existing class with different interface
public interface MediaPlayerOld {
    void playVlc(String filename);
    void playMp4(String filename);
}

// Concrete Adaptee implementation
public class MediaPlayerImpl implements MediaPlayerOld {
    @Override public void playVlc(String filename) {
        System.out.println("Playing VLC file: " + filename);
    }
    @Override public void playMp4(String filename) {
        System.out.println("Playing MP4 file: " + filename);
    }
}

// Adapter adapts MediaPlayerOld to MediaPlayer
public class MediaAdapter implements MediaPlayer {
    private MediaPlayerOld mediaPlayerOld;

    public MediaAdapter() {
        this.mediaPlayerOld = new MediaPlayerImpl();
    }

    @Override
    public void play(String filename) {
        if (filename.toLowerCase().endsWith(".vlc")) {
            mediaPlayerOld.playVlc(filename);
        } else if (filename.toLowerCase().endsWith(".mp4")) {
            mediaPlayerOld.playMp4(filename);
        } else {
            System.out.println("Unsupported format: " + filename);
        }
    }
}

// Client code
MediaPlayer player = new MediaAdapter();
player.play("song.mp4");   // plays MP4
player.play("movie.vlc");  // plays VLC
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class MediaPlayer {
        +play(String)
    }
    class MediaPlayerOld {
        +playVlc(String)
        +playMp4(String)
    }
    class MediaAdapter {
        -MediaPlayerOld mediaPlayerOld
        +play(String)
    }
    class MediaPlayerImpl {
        +playVlc(String)
        +playMp4(String)
    }
    MediaPlayer <|-- MediaAdapter : implements
    MediaPlayerOld <|-- MediaPlayerImpl : implements
    MediaAdapter --> MediaPlayerOld : wraps
```

**Pros:**
- **Reuse existing code** – you can integrate legacy classes without rewriting them.
- **Decouples client from Adaptee** – client works with the Target interface only.
- **Single Responsibility** – adapter focuses solely on translation.

**Cons:**
- **One extra class** per Adaptee‑Target pair.
- **Potential performance overhead** – indirection through the adapter.
- **Limited to interface translation** – if the Adaptee has complex behavior, adapting may be cumbersome.

**When to use:**
- When you want to use an existing class whose interface doesn't match the one you need.
- When creating a reusable class that cooperates with unrelated or unforeseen classes.
- When you need to integrate third‑party libraries or legacy code into a new system.
