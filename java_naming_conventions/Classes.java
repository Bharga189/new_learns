/**
 * Java Class Naming Convention: CapWords (PascalCase)
 * Rules: UpperCamelCase, nouns/noun phrases, no underscores
 */
package com.example.naming.conventions;

/** Represents a geometric circle. */
class Circle {
    private double radius;

    public Circle(double radius) {
        this.radius = radius;
    }

    public double calculateArea() {
        return Math.PI * radius * radius;
    }

    public double calculateCircumference() {
        return 2 * Math.PI * radius;
    }

    @Override
    public String toString() {
        return String.format("Circle[radius=%.2f]", radius);
    }

    public boolean isLargerThan(double area) {
        return calculateArea() > area;
    }
}

/** Represents a student with a name and ID. */
class StudentRecord {
    private String firstName;
    private String lastName;
    private int studentId;

    public StudentRecord(String firstName, String lastName, int studentId) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.studentId = studentId;
    }

    public String getFullName() {
        return firstName + " " + lastName;
    }

    public int getStudentId() {
        return studentId;
    }

    public boolean isValidId() {
        return studentId > 0;
    }
}

/** Configuration settings for an application. */
class AppConfig {
    private static final int DEFAULT_TIMEOUT = 30000;
    private static final int MAX_RETRIES = 3;
    private static final boolean DEBUG_MODE = false;

    private AppConfig() {
        throw new UnsupportedOperationException("Utility class");
    }
}