/**
 * Java Package Naming Convention: lowercase (with dots)
 * Rules: all lowercase, reverse domain notation, no underscores/hyphens
 */
package com.example.naming.conventions;

/** Core naming convention utilities. */
class PackageNamingExample {

    /** Demonstrates proper package-private access. */
    void demonstratePackagePrivate() {
        // Package-private access (no modifier)
    }

    /** Demonstrates public API accessibility. */
    public void demonstratePublicApi() {
        // Public method accessible from anywhere
    }

    /** Demonstrates protected access within hierarchy. */
    protected void demonstrateProtected() {
        // Protected accessible in same package and subclasses
    }

    /** Main method to demonstrate package naming. */
    public static void main(String[] args) {
        PackageNamingExample example = new PackageNamingExample();
        example.demonstratePublicApi();
        example.demonstratePackagePrivate();
        
        System.out.println("Package naming convention demonstration complete.");
        System.out.println("Package: " + PackageNamingExample.class.getPackage().getName());
    }
}