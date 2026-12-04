/**
 * Java Interface Naming Convention: CapWords (PascalCase)
 * Rules: UpperCamelCase, often end with "able" or "or"
 */
package com.example.naming.conventions;

/** Represents an object that can be compared. */
interface Comparator {
    int compare(Object o1, Object o2);
}

/** Represents an object that can be runnable. */
interface Runnable {
    void run();
}

/** Represents an object that can be serialized. */
interface Serializable {
    byte[] serialize();
}

/** Represents an object that can be closed. */
interface Closeable {
    void close() throws Exception;
}

/** Represents an observable object. */
interface Observable {
    void addObserver(Observer observer);
    void notifyObservers();
}

/** Represents an observer. */
interface Observer {
    void update(Observable observable);
}