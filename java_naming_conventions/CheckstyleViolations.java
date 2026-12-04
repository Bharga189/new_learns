/**
 * Java Checkstyle Violation Demonstrations
 * 
 * This file intentionally contains naming convention violations
 * that Checkstyle would flag. Each violation is commented with
 * the expected checkstyle error code and description.
 * 
 * To fix these violations, rename the identified elements
 * following Java naming conventions.
 */
package com.example.naming.conventions;

/**
 * INTENTIONAL VIOLATION: Class name should be CapWords (PascalCase)
 * Checkstyle error: TypeName - Class name not in UpperCamelCase
 */
class badClassName {
    /** Bad class name demonstration. */
    void badMethod() {
        // This class should be named SomethingLikeUserManager
    }
}

/**
 * INTENTIONAL VIOLATION: Interface name should be CapWords (PascalCase)
 * Checkstyle error: InterfaceName - Interface name not in UpperCamelCase
 */
interface badInterfaceName {
    /** Bad interface name. */
    void doSomething();
}

/**
 * INTENTIONAL VIOLATION: Method name should be lowerCamelCase
 * Checkstyle error: MethodName - Method name not in lowerCamelCase
 */
class badMethodNaming {
    /** Bad method name (PascalCase instead of lowerCamelCase). */
    public void CalculateTotal() {
        // Should be calculateTotal
    }

    /** Another bad method name. */
    public int GetUserCount() {
        // Should be getUserCount
        return 0;
    }
}

/**
 * INTENTIONAL VIOLATION: Field name should be lowerCamelCase
 * Checkstyle error: VariableName - Field name not in lowerCamelCase
 */
class badFieldNaming {
    /** Bad field name (UPPER_SNAKE_CASE). */
    private int TOTAL_SCORE;

    /** Bad field name (PascalCase). */
    private String UserName;

    /** Bad field name (with underscore). */
    private double _privateData;
}

/**
 * INTENTIONAL VIOLATION: Constant name should be UPPER_SNAKE_CASE
 * Checkstyle error: ConstantName - Constant name not in UPPER_SNAKE_CASE
 */
class badConstantNaming {
    /** Bad constant name (lowerCamelCase). */
    public static final int maxSize = 100;

    /** Bad constant name (lowercase). */
    public static final double piValue = 3.14;

    /** Good constant name (UPPER_SNAKE_CASE - should be used instead). */
    public static final int MAX_SIZE = 100;
}

/**
 * INTENTIONAL VIOLATION: Package name should be lowercase with dots
 * Checkstyle error: PackageName - Package name not in lowercase
 */
// package com.Example.Naming.Conventions; // This would be at file top, causing violation

/**
 * INTENTIONAL VIOLATION: Exception name should end with "Exception"
 * Checkstyle error: ExceptionName - Exception name should end with "Exception"
 */
class BadExceptionNaming extends RuntimeException {
    /** Bad exception name (doesn't end with Exception). */
    // This should be named something like InvalidDataException
}

/**
 * INTENTIONAL VIOLATION: Enum constant should be UPPER_SNAKE_CASE
 * Checkstyle error: ConstantName - Enum constant not in UPPER_SNAKE_CASE
 */
enum badEnum {
    /** Bad enum constant (lowerCamelCase). */
    addition,
    /** Bad enum constant (lowercase). */
    subtraction,
    /** Good enum constant (UPPER_SNAKE_CASE). */
    MULTIPLICATION;
}

/**
 * INTENTIONAL VIOLATION: Parameter name should be lowerCamelCase
 * Checkstyle error: ParamName - Parameter name not in lowerCamelCase
 */
class badParameterNaming {
    /** Bad parameter name (PascalCase). */
    public void processData(String DataId, int TotalCount) {
        // DataId should be dataId, TotalCount should be totalCount
    }

    /** Another bad parameter name. */
    public void calculate(double radiusValue, double heightValue) {
        // radiusValue should be radius, heightValue should be height
    }
}

/**
 * INTENTIONAL VIOLATION: Local variable name should be lowerCamelCase
 * Checkstyle error: LocalVariableName - Local variable not in lowerCamelCase
 */
class badLocalVariable {
    /** Bad local variable name. */
    public void exampleMethod() {
        int LoopIndex = 0;  // Should be loopIndex or i
        String UserTempName = "";  // Should be userTempName or name
        double CalculationResult = 0.0;  // Should be calculationResult or result
    }
}

/**
 * INTENTIONAL VIOLATION: Logger name should follow convention
 * Checkstyle error: LoggerName - Logger name not in lowerCamelCase
 * (Note: Checkstyle has custom logger naming rules)
 */
class badLoggerNaming {
    /** Bad logger name (PascalCase logger field). */
    private static final Object LOG = null;

    /** Good logger name (lowerCamelCase logger field). */
    // private static final Object log = null;
}

/**
 * INTENTIONAL VIOLATION: Inner class name should be CapWords
 * Checkstyle error: InnerTypeName - Inner class not in CapWords
 */
class OuterClassViolation {
    /** Bad inner class name (lowercase). */
    class badInnerClass {
        // Should be BadInnerClass or similar CapWords
    }

    /** Good inner class name. */
    class GoodInnerClass {
        // Correct: CapWords convention
    }
}

/**
 * INTENTIONAL VIOLATION: Constructor name should match class name
 * Checkstyle error: ConstructorName - Constructor name must match class name
 */
class badConstructorNaming {
    /** Bad constructor name (doesn't match class). */
    public badConstructorNaming() {
        // Class name is badConstructorNaming, constructor should have same name
    }

    /** Good - constructor name matches class name. */
    // public badConstructorNaming() { }  // This is correct
}

/**
 * MAIN CLASS: Demonstrates all violations and their fixes
 */
public class CheckstyleViolations {

    /** Main method to demonstrate naming violations. */
    public static void main(String[] args) {
        System.out.println("Checkstyle Violation Demonstrations");
        System.out.println("=====================================");
        System.out.println();
        System.out.println("The following elements have naming convention violations:");
        System.out.println();
        System.out.println("1. badClassName -> should be PascalCase (CapWords)");
        System.out.println("2. badInterfaceName -> should be PascalCase (CapWords)");
        System.out.println("3. badMethodNaming -> should be lowerCamelCase");
        System.out.println("4. badFieldNaming -> should be lowerCamelCase");
        System.out.println("5. badConstantNaming -> should be UPPER_SNAKE_CASE");
        System.out.println("6. Package name -> should be all lowercase with dots");
        System.out.println("7. BadExceptionNaming -> should end with 'Exception'");
        System.out.println("8. badEnum -> constants should be UPPER_SNAKE_CASE");
        System.out.println("9. badParameterNaming -> should be lowerCamelCase");
        System.out.println("10. badLocalVariable -> should be lowerCamelCase");
        System.out.println("11. badLoggerNaming -> should follow logger convention");
        System.out.println("12. badInnerClass -> should be CapWords");
        System.out.println("13. badConstructorNaming -> should match class name");
        System.out.println();
        System.out.println("To fix these violations, rename elements per Java conventions:");
        System.out.println("  - Classes/Interfaces: UpperCamelCase (e.g., UserManager)");
        System.out.println("  - Methods/Variables/Parameters: lowerCamelCase (e.g., calculateTotal)");
        System.out.println("  - Constants: UPPER_SNAKE_CASE (e.g., MAX_SIZE)");
        System.out.println("  - Exceptions: end with 'Exception' (e.g., InvalidDataException)");
        System.out.println("  - Enums: constants in UPPER_SNAKE_CASE (e.g., ADDITION)");
        System.out.println("  - Package: all lowercase with dots (e.g., com.example)");
        System.out.println("  - Inner classes: CapWords (e.g., GoodInnerClass)");
        System.out.println("  - Constructors: same name as class");
    }
}