/**
 * Java Enum Naming Convention: CapWords (PascalCase) for type,
 * UPPER_SNAKE_CASE for constants
 * Rules: type name PascalCase, constants UPPER_SNAKE_CASE, can have methods/fields
 */
package com.example.naming.conventions;

/** Represents the four cardinal directions. */
enum CompassDirection {
    NORTH, EAST, SOUTH, WEST;

    /** The abbreviation for this direction. */
    private final String abbreviation;

    /** Whether this direction is inter-cardinal (diagonal). */
    private static final boolean IS_INTER_CARDINAL = false;

    CompassDirection() {
        this.abbreviation = switch (this) {
            case NORTH -> "N";
            case EAST -> "E";
            case SOUTH -> "S";
            case WEST -> "W";
        };
    }

    /** Returns the cardinal direction abbreviation. */
    public String getAbbreviation() {
        return abbreviation;
    }

    /** Returns the opposite (reverse) direction. */
    public CompassDirection opposite() {
        return switch (this) {
            case NORTH -> SOUTH;
            case SOUTH -> NORTH;
            case EAST -> WEST;
            case WEST -> EAST;
            default -> this;
        };
    }

    /** Returns the next direction in clockwise order. */
    public CompassDirection nextClockwise() {
        return values()[(ordinal() + 1) % values().length];
    }

    /** Returns the previous direction in counter-clockwise order. */
    public CompassDirection previousCounterClockwise() {
        return values()[(ordinal() - 1 + values().length) % values().length];
    }

    /** Returns whether this direction is inter-cardinal. */
    public boolean isInterCardinal() {
        return IS_INTER_CARDINAL;
    }

    /** Returns a human-readable description. */
    public String getDescription() {
        return switch (this) {
            case NORTH -> "North";
            case EAST -> "East";
            case SOUTH -> "South";
            case WEST -> "West";
            default -> "Unknown";
        };
    }

    /** Returns the angle in degrees from North (0-360). */
    public double getAngleFromNorth() {
        return switch (this) {
            case NORTH -> 0.0;
            case EAST -> 90.0;
            case SOUTH -> 180.0;
            case WEST -> 270.0;
            default -> 0.0;
        };
    }

    /** Returns a string representation (the abbreviation). */
    @Override
    public String toString() {
        return abbreviation;
    }
}

/** Represents the status of an order in an ordering system. */
enum OrderStatus {
    CREATED, PROCESSING, SHIPPED, DELIVERED, CANCELLED, RETURNED;

    /** Whether this status indicates the order is active. */
    private static final java.util.Set<OrderStatus> ACTIVE_STATUSES =
        java.util.Set.of(CREATED, PROCESSING, SHIPPED, DELIVERED);

    /** Whether this status indicates the order is complete. */
    private static final java.util.Set<OrderStatus> COMPLETE_STATUSES =
        java.util.Set.of(DELIVERED);

    /** Checks if this status indicates an active order. */
    public boolean isActive() {
        return ACTIVE_STATUSES.contains(this);
    }

    /** Checks if this status indicates a completed order. */
    public boolean isComplete() {
        return COMPLETE_STATUSES.contains(this);
    }

    /** Checks if this status is cancelled or returned. */
    public boolean isCancelledOrReturned() {
        return this == CANCELLED || this == RETURNED;
    }

    /** Returns the next valid status in the order flow. */
    public OrderStatus nextStatus() {
        return switch (this) {
            case CREATED -> PROCESSING;
            case PROCESSING -> SHIPPED;
            case SHIPPED -> DELIVERED;
            case DELIVERED, CANCELLED, RETURNED -> this;
        };
    }

    /** Returns a human-readable description. */
    public String getDescription() {
        return switch (this) {
            case CREATED -> "Order created, awaiting processing";
            case PROCESSING -> "Order being processed";
            case SHIPPED -> "Order has been shipped";
            case DELIVERED -> "Order delivered to customer";
            case CANCELLED -> "Order cancelled by customer";
            case RETURNED -> "Order returned by customer";
        };
    }

    /** Returns a short code useful for databases/APIs. */
    public String getCode() {
        return switch (this) {
            case CREATED -> "CR";
            case PROCESSING -> "PR";
            case SHIPPED -> "SH";
            case DELIVERED -> "DL";
            case CANCELLED -> "CN";
            case RETURNED -> "RT";
        };
    }

    /** Checks if orders in this status can be edited. */
    public boolean canEdit() {
        return this == CREATED || this == PROCESSING;
    }

    /** Checks if orders in this status can be cancelled. */
    public boolean canCancel() {
        return this == CREATED || this == PROCESSING || this == SHIPPED;
    }
}

/** Represents the priority level for tasks or events. */
enum PriorityLevel {
    LOW, MEDIUM, HIGH, CRITICAL;

    /** Priority ordering: 0=LOW, 1=MEDIUM, 2=HIGH, 3=CRITICAL. */
    private static final java.util.Map<PriorityLevel, Integer> ORDERING =
        java.util.Map.of(LOW, 0, MEDIUM, 1, HIGH, 2, CRITICAL, 3);

    /** Checks if this priority is higher than another. */
    public boolean isHigherThan(PriorityLevel other) {
        return ORDERING.get(this) > ORDERING.get(other);
    }

    /** Checks if this priority is lower than another. */
    public boolean isLowerThan(PriorityLevel other) {
        return ORDERING.get(this) < ORDERING.get(other);
    }

    /** Checks if this priority is the same as another. */
    public boolean isSameAs(PriorityLevel other) {
        return ORDERING.get(this) == ORDERING.get(other);
    }

    /** Returns the next higher priority level. */
    public PriorityLevel nextHigher() {
        return values()[(ordinal() + 1) % values().length];
    }

    /** Returns the next lower priority level. */
    public PriorityLevel nextLower() {
        int newOrdinal = ordinal() - 1;
        if (newOrdinal < 0) {
            return this;
        }
        return values()[newOrdinal];
    }

    /** Returns the priority level at the given rank (1=LOW, 2=MEDIUM, etc.). */
    public static PriorityLevel fromRank(int rank) {
        if (rank < 1 || rank > values().length) {
            throw new IllegalArgumentException("Invalid rank: " + rank +
                ". Valid ranks are 1 to " + values().length);
        }
        return values()[rank - 1];
    }

    /** Returns a string representation. */
    @Override
    public String toString() {
        return name();
    }
}