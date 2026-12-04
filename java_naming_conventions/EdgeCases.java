/**
 * Java Naming Convention Edge Cases
 * 
 * This file demonstrates naming conventions for special scenarios:
 * - transient, volatile fields
 * - array variables
 * - inner class naming
 * - lambda parameters
 * - traditional loop variables
 * - thread naming
 * - builder pattern
 * - callback interfaces
 */
package com.example.naming.conventions;

/**
 * Edge case: transient and volatile fields
 * - transient: not serialized (all lowercase)
 * - volatile: visibility guarantee (all lowercase)
 */
class TransientVolatileFields {
    /** A transient field (won't be serialized). */
    private transient String transientData;

    /** A volatile field (ensures visibility across threads). */
    private volatile boolean isReady;

    /** A transient array field. */
    private transient int[] transientArray;

    /** A volatile reference field. */
    private volatile Runnable volatileTask;
}

/**
 * Edge case: array variable naming
 * - Arrays follow the same naming conventions as their element type
 * - Multi-dimensional arrays use multiple brackets
 */
class ArrayNamingExamples {
    /** A simple integer array. */
    private int[] numbers;

    /** A boolean flag array. */
    private boolean[] isActive;

    /** A double precision matrix. */
    private double[][] matrix;

    /** A string name array. */
    private String[] names;

    /**
     * Process an integer array.
     *
     * @param ints the integer array to process
     * @return the sum of all elements
     */
    public int sumArray(int[] ints) {
        int total = 0;
        for (int i = 0; i < ints.length; i++) {
            total += ints[i];
        }
        return total;
    }

    /**
     * Find the maximum value in a double array.
     *
     * @param doubles the double array to search
     * @return the maximum value, or Double.MIN_VALUE if empty
     */
    public double findMax(double[] doubles) {
        if (doubles.length == 0) {
            return Double.MIN_VALUE;
        }
        double max = doubles[0];
        for (int i = 1; i < doubles.length; i++) {
            if (doubles[i] > max) {
                max = doubles[i];
            }
        }
        return max;
    }
}

/**
 * Edge case: inner class naming
 * - Inner classes should follow CapWords convention
 * - Static inner classes are allowed in modern Java
 */
class OuterClass {
    /** A static inner class. */
    static class StaticInner {
        /** Method in static inner class. */
        void staticMethod() {
            // Can only access static members of outer class
        }
    }

    /** A non-static inner class (inner class proper). */
    class Inner {
        /** Method in inner class. */
        void instanceMethod() {
            // Can access both static and instance members of outer
        }
    }

    /** An anonymous-like inner class implementing an interface. */
    interface InnerInterface {
        void innerMethod();
    }
}

/**
 * Edge case: lambda parameters
 * - Lambda parameters follow lowerCamelCase convention
 * - Even single parameters should use camelCase
 */
interface Operation {
    /** Apply an operation to an integer value. */
    int apply(int x);

    /**
     * Apply a binary operation to two integer values.
     *
     * @param first  the first operand
     * @param second the second operand
     * @return the result of the operation
     */
    default int apply(int first, int second) {
        return first + second;
    }
}

/**
 * Edge case: traditional for-loop variables
 * - Loop counters: i, j, k (single lowercase, acceptable exception)
 * - Loop variables should still be meaningful when possible
 */
class LoopNamingExamples {
    /** Process array elements with descriptive variable names. */
    public void processElements(int[] elements) {
        // Traditional loop counter (acceptable single-letter in traditional loops)
        for (int i = 0; i < elements.length; i++) {
            int currentElement = elements[i];
            // Process currentElement...
        }

        // Enhanced for-loop with descriptive variable name
        for (int element : elements) {
            // process element...
        }

        // While loop with descriptive name
        int index = 0;
        while (index < elements.length) {
            // process elements[index]...
            index++;
        }
    }
}

/**
 * Edge case: thread naming conventions
 * - Thread names should be descriptive and lowercase with optional spaces
 * - Thread groups use mixed case
 */
class ThreadNamingExamples {
    /** Create and start a worker thread. */
    public void startWorkerThread() {
        Thread worker = new Thread(() -> {
            // worker thread logic
        }, "worker-thread-1");
        worker.start();
    }

    /** Create a daemon thread. */
    public void startDaemonThread() {
        Thread daemon = new Thread(() -> {
            // daemon thread logic
        }, "daemon-service-thread");
        daemon.setDaemon(true);
        daemon.start();
    }

    /** Create a timer thread. */
    public void startTimerThread() {
        Thread timer = new Thread(() -> {
            // timer logic
        }, "scheduled-timer-task");
    }
}

/**
 * Edge case: Builder pattern field naming
 * - Builder class typically uses lowerCamelCase for setter parameters
 * - Builder field names may shadow outer class fields
 */
class BuilderPatternExample {
    /** The name field of the product. */
    private final String name;

    /** The value field of the product. */
    private final int value;

    /** Builder class for Product. */
    public static class Builder {
        /** The name to set. */
        private String name;

        /** The value to set. */
        private int value;

        /** Set the name and return this builder. */
        public Builder setName(String name) {
            this.name = name;
            return this;
        }

        /** Set the value and return this builder. */
        public Builder setValue(int value) {
            this.value = value;
            return this;
        }

        /** Build and return a new Product instance. */
        public BuilderPatternExample build() {
            return new BuilderPatternExample(name, value);
        }
    }

    /** Private constructor, use Builder instead. */
    private BuilderPatternExample(String name, int value) {
        this.name = name;
        this.value = value;
    }
}

/**
 * Edge case: Callback interface method naming
 * - Callback methods often use verb phrases
 * - Event handlers often use "on" prefix pattern (though not strict Java convention)
 */
interface UserCallback {
    /** Called when user authentication succeeds. */
    void onSuccess(String username);

    /** Called when user authentication fails. */
    void onFailure(String reason);

    /** Called when user data is loaded. */
    void onDataLoaded(String jsonData);

    /** Called when connection is lost. */
    void onConnectionLost();
}

/**
 * Edge case: Enum-specific conventions
 * - Enum type: CapWords (PascalCase)
 * - Enum constants: UPPER_SNAKE_CASE
 * - Enum methods can use any convention
 */
enum OperationType {
    /** Arithmetic operation. */
    ADDITION,

    /** Subtraction operation. */
    SUBTRACTION,

    /** Multiplication operation. */
    MULTIPLICATION,

    /** Division operation. */
    DIVISION;

    /** Get the symbol representation. */
    public String getSymbol() {
        return switch (this) {
            case ADDITION -> "+";
            case SUBTRACTION -> "-";
            case MULTIPLICATION -> "*";
            case DIVISION -> "/";
        };
    }
}