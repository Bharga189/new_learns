/**
 * Java Example: Liskov Substitution Principle (LSP)
 * 
 * Subtypes must be substitutable for their base types without altering
 * the correctness of the program.
 * 
 * Bad example: A Square class that breaks the expected behavior of a
 * Rectangle class (setting width/height independently)
 * Good example: Proper subtype relationship where subclasses honor
 * the base class contract
 */
package com.example.solid;

/**
 * BAD Example: Violates LSP - Square doesn't satisfy Rectangle contract
 *
 * The problem: When you setWidth(5), the height automatically becomes 5 too.
 * This breaks the caller's expectation that width and height can be set independently.
 */
class RectangleBad {
    protected double width;
    protected double height;

    public RectangleBad(double width, double height) {
        this.width = width;
        this.height = height;
    }

    public double getWidth() {
        return width;
    }

    public double getHeight() {
        return height;
    }

    public void setWidth(double width) {
        this.width = width;
    }

    public void setHeight(double height) {
        this.height = height;
    }

    public double getArea() {
        return width * height;
    }
}

class SquareBad extends RectangleBad {
    public SquareBad(double side) {
        super(side, side);
    }

    @Override
    public void setWidth(double width) {
        // When setting width, height must change too to maintain square property
        super.setWidth(width);
        super.setHeight(width); // This breaks LSP - caller expects independent setting
    }

    @Override
    public void setHeight(double height) {
        super.setWidth(height);
        super.setHeight(height); // This breaks LSP - caller expects independent setting
    }
}

/**
 * GOOD Example: Follows LSP - proper inheritance hierarchy
 *
 * Rectangle and Square have a proper relationship where subclasses
 * can be used wherever the base type is expected.
 */
class RectangleGood {
    private double width;
    private double height;

    public RectangleGood(double width, double height) {
        this.width = width;
        this.height = height;
    }

    public double getWidth() {
        return width;
    }

    public double getHeight() {
        return height;
    }

    public void setWidth(double width) {
        this.width = width;
    }

    public void setHeight(double height) {
        this.height = height;
    }

    public double getArea() {
        return width * height;
    }
}

/** Square that properly extends Rectangle while honoring the contract */
class SquareGood extends RectangleGood {
    public SquareGood(double side) {
        super(side, side);
    }

    /** Override setWidth to maintain square invariant */
    @Override
    public void setWidth(double width) {
        super.setWidth(width);
        super.setHeight(width); // Square invariant: width = height
    }

    /** Override setHeight to maintain square invariant */
    @Override
    public void setHeight(double height) {
        super.setWidth(height);
        super.setHeight(height); // Square invariant: width = height
    }
}

/**
 * LSP-compliant client code - works with both RectangleGood and SquareGood
 */
class LspClient {
    /** This method expects a Rectangle, but works with any Rectangle subtype */
    public void printArea(RectangleGood rectangle) {
        double area = rectangle.getArea();
        System.out.println("Area: " + area);
    }

    /** Client code that substitutes Square for Rectangle */
    public void testLsp() {
        RectangleGood rectangle = new RectangleGood(3.0, 4.0);
        RectangleGood square = new SquareGood(5.0); // LSP: Square is a Rectangle

        printArea(rectangle);   // Works: Rectangle
        printArea(square);      // Works: Square (subtype of Rectangle)

        // Modify dimensions - both work correctly
        rectangle.setWidth(5.0);
        square.setWidth(6.0);
    }
}