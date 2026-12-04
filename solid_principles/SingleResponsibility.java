/**
 * Java Example: Single Responsibility Principle (SRP)
 * 
 * A class should have only one reason to change (one job/responsibility).
 * 
 * Bad example: A class that handles both business logic and database operations
 * Good example: Separate classes with single responsibilities
 */
package com.example.solid;

/**
 * BAD Example: Violates SRP - handles both business logic and logging
 */
class ReportGeneratorBad {
    private String reportData;

    public ReportGeneratorBad(String data) {
        this.reportData = data;
    }

    /** Business logic: calculates report statistics */
    public double calculateAverage() {
        String[] values = reportData.split(",");
        double sum = 0;
        for (String value : values) {
            sum += Double.parseDouble(value.trim());
        }
        return sum / values.length;
    }

    /** Database operation: saves report to database */
    public void saveToDatabase() {
        System.out.println("Saving report to database: " + reportData);
        // JDBC code here...
    }

    /** Logging: writes to a log file */
    public void logResult(String message) {
        System.out.println("LOG: " + message);
        // File writing code here...
    }

    /** Formatting: prepares report for display */
    public String formatReport() {
        return "Report: " + reportData;
    }
}

/**
 * GOOD Example: Follows SRP - separated into focused classes
 */
class ReportData {
    private String data;

    public ReportData(String data) {
        this.data = data;
    }

    public String getData() {
        return data;
    }

    public double calculateAverage() {
        String[] values = data.split(",");
        double sum = 0;
        for (String value : values) {
            sum += Double.parseDouble(value.trim());
        }
        return sum / values.length;
    }
}

class ReportSaver {
    /** Single responsibility: saves reports */
    public void save(ReportData reportData) {
        System.out.println("Saving report to database: " + reportData.getData());
        // JDBC code here - only database operations
    }
}

class ReportLogger {
    /** Single responsibility: logs results */
    public void log(String message) {
        System.out.println("LOG: " + message);
        // File writing code here - only logging operations
    }
}

class ReportFormatter {
    /** Single responsibility: formats reports */
    public String format(ReportData reportData) {
        return "Report: " + reportData.getData();
    }
}

/**
 * GOOD Example: Client code that uses focused classes
 */
class ReportClient {
    private ReportData reportData;
    private ReportSaver reportSaver;
    private ReportLogger reportLogger;
    private ReportFormatter reportFormatter;

    public ReportClient(ReportData reportData) {
        this.reportData = reportData;
        this.reportSaver = new ReportSaver();
        this.reportLogger = new ReportLogger();
        this.reportFormatter = new ReportFormatter();
    }

    public void generateAndSaveReport() {
        String formatted = reportFormatter.format(reportData);
        System.out.println(formatted);
        reportSaver.save(reportData);
        reportLogger.log("Report generated: " + formatted);
    }
}