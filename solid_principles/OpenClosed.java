/**
 * Java Example: Open/Closed Principle (OCP)
 * 
 * Software entities should be open for extension but closed for modification.
 * 
 * Bad example: Modifying existing code to add new shapes
 * Good example: Extending behavior without modifying existing code
 */
package com.example.solid;

/**
 * BAD Example: Violates OCP - must modify ShapeCalculator when adding new shapes
 */
class ShapeCalculatorBad {
    public double calculateArea(String shapeType, double... dimensions) {
        if (shapeType.equals("circle")) {
            return Math.PI * dimensions[0] * dimensions[0];
        } else if (shapeType.equals("rectangle")) {
            return dimensions[0] * dimensions[1];
        } else if (shapeType.equals("triangle")) {
            return 0.5 * dimensions[0] * dimensions[1];
        }
        throw new IllegalArgumentException("Unknown shape type: " + shapeType);
    }
}

/**
 * GOOD Example: Follows OCP - extend with new classes without modifying existing code
 */
interface Shape {
    double calculateArea();
}

/** Circle shape - can be added without modifying ShapeCalculator */
class Circle implements Shape {
    private double radius;

    public Circle(double radius) {
        this.radius = radius;
    }

    @Override
    public double calculateArea() {
        return Math.PI * radius * radius;
    }
}

/** Rectangle shape - can be added without modifying ShapeCalculator */
class Rectangle implements Shape {
    private double width;
    private double height;

    public Rectangle(double width, double height) {
        this.width = width;
        this.height = height;
    }

    @Override
    public double calculateArea() {
        return width * height;
    }
}

/** Triangle shape - can be added without modifying ShapeCalculator */
class Triangle implements Shape {
    private double base;
    private double height;

    public Triangle(double base, double height) {
        this.base = base;
        this.height = height;
    }

    @Override
    public double calculateArea() {
        return 0.5 * base * height;
    }
}

/**
 * Open for extension: Add new shapes by creating new classes
 * Closed for modification: ShapeCalculator doesn't need changes
 */
class ShapeCalculatorGood {
    /** Calculate total area for any collection of Shape objects */
    public double calculateTotalArea(Shape[] shapes) {
        double total = 0;
        for (Shape shape : shapes) {
            total += shape.calculateArea();
        }
        return total;
    }
}

/**
 * Client code that uses OCP-compliant design
 */
class OcClient {
    public void testOcp() {
        // Create shapes - adding a new shape (e.g., Square) requires
        // only a new class, not modifying ShapeCalculator
        Shape[] shapes = {new Circle(5.0), new Rectangle(3.0, 4.0), new Triangle(3.0, 4.0)};

        ShapeCalculatorGood calculator = new ShapeCalculatorGood();
        double totalArea = calculator.calculateTotalArea(shapes);

        System.out.println("Total area: " + totalArea);

        // To add a Square shape: just create Square class implementing Shape
        // No changes needed to ShapeCalculatorGood or OcClient
    }
}