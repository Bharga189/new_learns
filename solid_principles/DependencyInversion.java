/**
 * Java Example: Dependency Inversion Principle (DIP)
 * 
 * High-level modules should not depend on low-level modules.
 * Both should depend on abstractions (interfaces).
 * 
 * An abstraction should not depend on details. Details should depend on abstractions.
 * 
 * Bad example: High-level module directly depends on concrete low-level class
 * Good example: Both depend on abstractions (interfaces)
 */
package com.example.solid;

/** BAD Example: Violates DIP - high-level module depends on concrete low-level class */
class NewspaperBad {
    private Printer printer; // Direct dependency on concrete class

    public NewspaperBad() {
        this.printer = new Printer(); // Tight coupling - hard to change
    }

    public void printNews() {
        printer.print("Breaking News: ...");
    }
}

class Printer {
    public void print(String message) {
        System.out.println("Printing: " + message);
    }
}

/** GOOD Example: Follows DIP - both depend on abstraction (interface) */
interface PrinterInterface {
    void print(String message);
}

/** Low-level module implements the abstraction */
class PrinterImplementation implements PrinterInterface {
    @Override
    public void print(String message) {
        System.out.println("Printing via implementation: " + message);
    }
}

/** Another low-level module also implementing the abstraction */
class ThermalPrinter implements PrinterInterface {
    @Override
    public void print(String message) {
        System.out.println("Thermal printing: " + message);
    }
}

/** High-level module depends on abstraction, not concrete */
class NewspaperGood {
    private PrinterInterface printer; // Depends on abstraction, not concrete

    /** Dependency injection via constructor */
    public NewspaperGood(PrinterInterface printer) {
        this.printer = printer;
    }

    /** Can also inject via setter */
    public void setPrinter(PrinterInterface printer) {
        this.printer = printer;
    }

    public void printNews() {
        printer.print("Breaking News: ...");
    }
}

/** DIP-compliant client code - can swap printer types without changing NewsPaper */
class DipClient {
    public void testDip() {
        // Can use any PrinterImplementation
        NewspaperGood newspaperWithPrinter = new NewspaperGood(new PrinterImplementation());
        newspaperWithPrinter.printNews();

        // Can easily switch to ThermalPrinter without changing NewsPaperGood
        NewspaperGood newspaperWithThermal = new NewspaperGood(new ThermalPrinter());
        newspaperWithThermal.printNews();

        // Even better: dependency injection from framework/configuration
        // NewspaperGood newspaper = new NewspaperGood(printerFromConfig);
    }
}

/** Base database interface */
interface Database {
    void save(String data);
    String retrieve(String key);
}

/** Specific database interface for User operations */
interface UserDatabase extends Database {
    User getUserById(int id);
}

/** Specific database interface for Order operations */
interface OrderDatabase extends Database {
    Order getOrderById(int id);
}

/** Implementation of UserDatabase */
class UserDatabaseImpl implements UserDatabase {
    @Override
    public void save(String data) {
        System.out.println("Saving user: " + data);
    }

    @Override
    public String retrieve(String key) {
        return "User data for: " + key;
    }

    @Override
    public User getUserById(int id) {
        return new User("User-" + id);
    }
}

/** Implementation of OrderDatabase */
class OrderDatabaseImpl implements OrderDatabase {
    @Override
    public void save(String data) {
        System.out.println("Saving order: " + data);
    }

    @Override
    public String retrieve(String key) {
        return "Order data for: " + key;
    }

    @Override
    public Order getOrderById(int id) {
        return new Order("Order-" + id);
    }
}

class User {
    private int id;
    private String name;

    public User(String identifier) {
        this.id = Integer.parseInt(identifier.replace("User-", ""));
        this.name = "User-" + id;
    }

    @Override
    public String toString() {
        return "User{id=" + id + ", name=" + name + "}";
    }
}

class Order {
    private int id;
    private String item;

    public Order(String identifier) {
        this.id = Integer.parseInt(identifier.replace("Order-", ""));
        this.item = "Item-" + id;
    }

    @Override
    public String toString() {
        return "Order{id=" + id + ", item=" + item + "}";
    }
}

/** High-level module that depends on abstraction, not specific database */
class BusinessLogic {
    private UserDatabase userDb;
    private OrderDatabase orderDb;

    /** Constructor injection - inject specific database interfaces */
    public BusinessLogic(UserDatabase userDb, OrderDatabase orderDb) {
        this.userDb = userDb;
        this.orderDb = orderDb;
    }

    public void processUser(int userId) {
        User user = userDb.getUserById(userId);
        System.out.println("Processing: " + user);
    }

    public void processOrder(int orderId) {
        Order order = orderDb.getOrderById(orderId);
        System.out.println("Processing: " + order);
    }
}

/** Client code that inverts dependencies */
class DipAdvancedClient {
    public void testDipAdvanced() {
        // Create specific database implementations
        UserDatabase userDb = new UserDatabaseImpl();
        OrderDatabase orderDb = new OrderDatabaseImpl();

        // Create business logic with dependency injection
        BusinessLogic userLogic = new BusinessLogic(userDb, orderDb);
        BusinessLogic orderLogic = new BusinessLogic(userDb, orderDb);

        // Can swap implementations without changing business logic
        // BusinessLogic logic = new BusinessLogic(new SomeOtherDatabaseImpl(), new SomeOtherOrderDb());

        userLogic.processUser(101);
        orderLogic.processOrder(202);
    }
}