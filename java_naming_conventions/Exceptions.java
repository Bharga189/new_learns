/**
 * Java Exception Naming Convention: ends with "Exception" (PascalCase)
 * Rules: name ends with "Exception", PascalCase before suffix, checked vs unchecked
 */
package com.example.naming.conventions;

/** Exception thrown when an invalid argument is provided. */
class InvalidArgumentException extends Exception {
    private final Object invalidValue;

    public InvalidArgumentException(String message, Object invalidValue) {
        super(message);
        this.invalidValue = invalidValue;
    }

    public Object getInvalidValue() {
        return invalidValue;
    }

    public InvalidArgumentException(Object invalidValue) {
        this("Invalid argument value: " + invalidValue, invalidValue);
    }
}

/** Exception thrown when a resource is not found. */
class ResourceNotFoundException extends Exception {
    private final String resourceName;
    private final String resourceId;

    public ResourceNotFoundException(String resourceName, String resourceId) {
        super("Resource not found: " + resourceName);
        this.resourceName = resourceName;
        this.resourceId = resourceId;
    }

    public String getResourceName() {
        return resourceName;
    }

    public String getResourceId() {
        return resourceId;
    }

    public ResourceNotFoundException(String resourceName) {
        this(resourceName, null);
    }
}

/** Exception thrown when a connection or network operation fails. */
class ConnectionFailedException extends Exception {
    private final String host;
    private final int port;
    private final Exception originalCause;

    public ConnectionFailedException(String host, int port, Exception originalCause) {
        super("Connection failed to " + host + ":" + port, originalCause);
        this.host = host;
        this.port = port;
        this.originalCause = originalCause;
    }

    public String getHost() {
        return host;
    }

    public int getPort() {
        return port;
    }

    public Exception getOriginalCause() {
        return originalCause;
    }

    public ConnectionFailedException(String host, int port) {
        this(host, port, null);
    }
}

/** Exception thrown when an operation exceeds allowed time limits. */
class OperationTimeoutException extends RuntimeException {
    private final String operation;
    private final long timeoutMillis;

    public OperationTimeoutException(String operation, long timeoutMillis) {
        super("Operation timed out after " + timeoutMillis + "ms: " + operation);
        this.operation = operation;
        this.timeoutMillis = timeoutMillis;
    }

    public String getOperation() {
        return operation;
    }

    public long getTimeoutMillis() {
        return timeoutMillis;
    }

    public OperationTimeoutException(String operation) {
        this(operation, 5000L);
    }
}

/** Exception thrown when a validation check fails. */
class ValidationFailedException extends Exception {
    private final String fieldName;
    private final Object invalidValue;
    private final String validationRule;

    public ValidationFailedException(String fieldName, Object invalidValue,
                                     String validationRule) {
        super("Validation failed for field '" + fieldName + "': " + validationRule);
        this.fieldName = fieldName;
        this.invalidValue = invalidValue;
        this.validationRule = validationRule;
    }

    public String getFieldName() {
        return fieldName;
    }

    public Object getInvalidValue() {
        return invalidValue;
    }

    public String getValidationRule() {
        return validationRule;
    }

    public ValidationFailedException(String fieldName, String validationRule) {
        this(fieldName, null, validationRule);
    }
}