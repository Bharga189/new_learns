# Iterator Pattern
![Iterator animated diagram](images/diagram.gif)

**Intent:** Provide a way to access the elements of an aggregate object sequentially without exposing its underlying representation.

**Problem:**
- You have a collection (list, tree, graph) and want to traverse its items without coupling client code to the collection's internal structure (arrays, linked lists, etc.).
- Different collections may have different iteration logic; you want a uniform way to iterate.

**Solution:**
- **Iterator** interface with methods like `hasNext()`, `next()`, and optionally `remove()`.
- **ConcreteIterator** implements the iterator for a specific aggregate.
- **Aggregate** (or `Iterable`) declares a factory method `iterator()` that returns an Iterator instance.
- Clients call `iterator()` and use the uniform interface to go through elements.

**Java Example (custom collection):**

```java
// Aggregate interface
public interface MusicCollection extends Iterable<Song> {
    // optional: addSong(Song s)
}

// Concrete aggregate
public class Album implements MusicCollection {
    private final String title;
    private final java.util.List<Song> songs = new java.util.ArrayList<>();

    public Album(String title) { this.title = title; }
    public void addSong(Song s) { songs.add(s); }

    @Override
    public java.util.Iterator<Song> iterator() {
        return new AlbumIterator(this);
    }
}

// Iterator interface
public interface SongIterator {
    boolean hasNext();
    Song next();
    default void remove() { throw new UnsupportedOperationException(); }
}

// Concrete iterator
public class AlbumIterator implements SongIterator {
    private final Album collection;
    private int position = 0;

    public AlbumIterator(Album col) { this.collection = col; }

    @Override
    public boolean hasNext() {
        return position < collection.getSongs().size();
    }

    @Override
    public Song next() {
        if (hasNext()) {
            return collection.getSongs().get(position++);
        }
        return null;
    }

    // helper to expose the internal list (package‑private for demo)
    java.util.List<Song> getSongs() { return collection.songs; }
}

// Song class
public class Song {
    private final String title;
    public Song(String t) { title = t; }
    @Override public String toString() { return title; }
}

// Client code
Album myAlbum = new Album("Favorites");
myAlbum.addSong(new Song("Yesterday"));
myAlbum.addSong(new Song("Hey Jude"));
myAlbum.addSong(new Song("Let It Be"));

System.out.println("Songs in '" + myAlbum.toString() + "':");
for (Song s : myAlbum) { // enhanced for‑loop uses iterator()
    System.out.println("- " + s);
}
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class MusicCollection {
        +iterator(): Iterator~Song~
    }
    class Album {
        -String title
        -List~Song~ songs
        +addSong()
        +iterator()
    }
    class SongIterator {
        +hasNext()
        +next()
    }
    class AlbumIterator {
        -Album collection
        -int position
        +hasNext()
        +next()
    }
    MusicCollection <|-- Album : implements
    AlbumIterator --> SongIterator : implements
    Album : iterable
    Song : entity
```

**Pros:**
- **Encapsulates traversal** – the client doesn't need to know how the collection stores its items.
- **Supports multiple traversals** – you can have independent iterators over the same collection.
- **Uniform interface** – `hasNext`/`next` works the same for any collection.

**Cons:**
- **One more class per collection** – you need an iterator implementation.
- **Optional `remove()` can be tricky** – correctly implementing safe removal may require care.
- **External iteration vs. internal** – some languages prefer internal iteration (e.g., for‑each loops) but the pattern still applies when you need custom stepping.

**When to use:**
- When you need to traverse a complex data structure without exposing its internals.
- When you want to support multiple ways of iterating (depth‑first, breadth‑first, etc.).
- When you need to decouple the collection's representation from the consumer code.
