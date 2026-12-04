/**
 * Java Example: Interface Segregation Principle (ISP)
 * 
 * Many client-specific interfaces are better than one general-purpose interface.
 * 
 * Bad example: One FatInterface with all methods, forcing clients to implement
 * methods they don't use
 * Good example: Multiple small, specific interfaces tailored to client needs
 */
package com.example.solid;

/**
 * BAD Example: Violates ISP - one large interface with many methods
 * Clients are forced to implement methods they don't use
 */
interface FatInterface {
    /** Mail sending functionality */
    void sendEmail(String recipient, String subject, String body);

    /** Printing functionality */
    void printDocument(String document);

    /** Caching functionality */
    void cacheData(String key, String value);

    /** Logging functionality */
    void logError(String message);

    /** Database operations */
    void saveToDatabase(String data);

    /** File system operations */
    void deleteFile(String path);
}

/**
 * Good Example: Multiple small, specific interfaces
 * Clients only implement methods they actually need
 */

/** Interface for mail-related operations */
interface MailService {
    void sendEmail(String recipient, String subject, String body);
}

/** Interface for printing operations */
interface PrintService {
    void printDocument(String document);
}

/** Interface for cache operations */
interface CacheService {
    void cacheData(String key, String value);
}

/** Interface for error logging */
interface ErrorLogger {
    void logError(String message);
}

/** Interface for database operations */
interface DatabaseService {
    void saveToDatabase(String data);
}

/** Interface for file system operations */
interface FileSystem {
    void deleteFile(String path);
}

/**
 * Client A: Only needs mail functionality
 * Implements only the interface it needs
 */
class MailClient implements MailService {
    @Override
    public void sendEmail(String recipient, String subject, String body) {
        System.out.println("Sending email to: " + recipient);
    }
}

/**
 * Client B: Only needs printing functionality
 * Implements only the interface it needs
 */
class PrinterClient implements PrintService {
    @Override
    public void printDocument(String document) {
        System.out.println("Printing document: " + document);
    }
}

/**
 * Client C: Needs multiple capabilities
 * Can compose interfaces as needed
 */
class MultiFunctionalClient implements MailService, PrintService, ErrorLogger {
    @Override
    public void sendEmail(String recipient, String subject, String body) {
        System.out.println("Sending email to: " + recipient);
    }

    @Override
    public void printDocument(String document) {
        System.out.println("Printing document: " + document);
    }

    @Override
    public void logError(String message) {
        System.out.println("Error logged: " + message);
    }
}

/**
 * GOOD Example: Interface composition - clients use only what they need
 */
class InterfaceCompositionClient {
    /** Uses only MailService */
    private MailService mailService;

    /** Uses only PrintService */
    private PrintService printService;

    /** Can add CacheService, ErrorLogger, etc. as needed */
    private CacheService cacheService;
    private ErrorLogger logger;

    public InterfaceCompositionClient(MailService mailService, PrintService printService) {
        this.mailService = mailService;
        this.printService = printService;
    }

    public void sendEmail(String recipient, String subject, String body) {
        mailService.sendEmail(recipient, subject, body);
    }

    public void printDocument(String document) {
        printService.printDocument(document);
    }
}

/**
 * Even better: Use interface inheritance for natural groupings
 * If some clients always need certain methods together, create a sub-interface
 */
interface AdvancedMailService extends MailService {
    /** Advanced mail with attachments */
    void sendEmailWithAttachment(String recipient, String subject, String body, String attachment);
}

class AdvancedMailClient implements AdvancedMailService {
    @Override
    public void sendEmail(String recipient, String subject, String body) {
        System.out.println("Sending basic email to: " + recipient);
    }

    @Override
    public void sendEmailWithAttachment(String recipient, String subject, String body, String attachment) {
        System.out.println("Sending email with attachment to: " + recipient + ", attachment: " + attachment);
    }
}