/**
 * Java Method Naming Convention: lowerCamelCase
 * Rules: first letter lowercase, each subsequent word uppercase, verbs/verb phrases
 */
package com.example.naming.conventions;

/** Utility class demonstrating method naming conventions. */
class MethodNamingExamples {
    private String name;

    public MethodNamingExamples(String userName) {
        this.name = userName;
    }

    public int calculateSquare(int number) {
        return number * number;
    }

    public int calculateSum(int limit) {
        int total = 0;
        for (int i = 1; i <= limit; i++) {
            total += i;
        }
        return total;
    }

    public boolean isEven(int number) {
        return number % 2 == 0;
    }

    public boolean isOdd(int number) {
        return number % 2 != 0;
    }

    public boolean isNullOrEmpty(String str) {
        return str == null || str.isEmpty();
    }

    public String getName() {
        return name;
    }

    public void setName(String newName) {
        this.name = newName;
    }

    public String convertToUppercase() {
        return name.toUpperCase();
    }

    public String convertToLowercase() {
        return name.toLowerCase();
    }

    public boolean isValidEmail(String email) {
        return email != null && email.contains("@") && email.contains(".");
    }

    @Override
    public String toString() {
        return String.format("MethodNamingExamples[name='%s']", name);
    }
}