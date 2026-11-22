# Java 8: Date and Time API (`java.time`)

## Overview
The **`java.time`** package, introduced in Java 8, replaces the legacy `java.util.Date` and `java.util.Calendar` classes. It provides a comprehensive, immutable, and thread‑safe model for date‑time handling, including parsing, formatting, arithmetic, and timezone support. The design follows the ISO‑8601 calendar system and satisfies the need for a clear, domain‑specific API.

## Key Classes & Interfaces
| Class / Interface | Purpose |
|-------------------|---------|
| `Instant` | Point on the timeline in UTC (nanosecond precision). |
| `LocalDate` | Date without time‑zone (year‑month‑day). |
| `LocalTime` | Time without date (hour‑minute‑second‑nanosecond). |
| `LocalDateTime` | Combination of date and time, no zone. |
| `ZonedDateTime` | Date‑time with a time‑zone offset. |
| `OffsetTime`, `OffsetDateTime` | Include a fixed offset (`+01:00`, etc.). |
| `Clock` | Access current date/time from a specific timezone or monotonic source. |
| `DateTimeFormatter` | Formatting and parsing dates/times. |
| `TemporalAdjuster`, `TemporalQuery` | Custom date adjustments and queries. |

## Code Example – Basic date/time creation and printing

```java
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

public class DateTimeDemo {
    public static void main(String[] args) {
        // Current date/time
        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();
        LocalDateTime combined = LocalDateTime.now();

        System.out.println("Today: " + today);               // 2025-11-20 (example)
        System.out.println("Now: " + now);                 // 14:35:07.123456789
        System.out.println("Combined: " + combined);        // 2025-11-20T14:35:07.123456789

        // Formatting
        DateTimeFormatter shortDate = DateTimeFormatter.ofPattern("dd-MMM-yyyy");
        System.out.println("Short date: " + today.format(shortDate)); // 20-Nov-2025

        // Parsing from a string
        LocalDate parsed = LocalDate.parse("2025-12-25");
        System.out.println("Parsed: " + parsed); // 2025-12-25
    }
}
```

## Code Example – Date arithmetic and timezone handling

```java
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.TimeZone;

public class DateArithmeticDemo {
    public static void main(String[] args) {
        // Start from a base date
        LocalDate base = LocalDate.of(2025, 11, 1);

        // + 10 days
        LocalDate tenDaysLater = base.plusDays(10);
        System.out.println("10 days later: " + tenDaysLater); // 2025-11-11

        // - 3 weeks
        LocalDate threeWeeksAgo = base.minusWeeks(3);
        System.out.println("3 weeks ago: " + threeWeeksAgo); // 2025-10-19

        // Working with timezones
        ZoneId ny = ZoneId.of("America/New_York");
        ZonedDateTime nyNow = ZonedDateTime.now(ny);
        System.out.println("Now in NY: " + nyNow);

        // Convert an Instant to a ZonedDateTime
        Instant instant = Instant.now();
        ZonedDateTime gmt = instant.atZone(ZoneId.of("GMT"));
        System.out.println("Instant in GMT: " + gmt);

        // Formatting with zone
        DateTimeFormatter fullZone = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm zzz");
        System.out.println("NY now formatted: " + nyNow.format(fullZone));
    }
}
```

## Code Example – Calculating the duration between two events

```java
import java.time.*;

public class DurationDemo {
    public static void main(String[] args) {
        LocalTime start = LocalTime.of(9, 0);
        LocalTime end = LocalTime.of(17, 30);

        Duration workDuration = Duration.between(start, end);
        System.out.println("Work duration: " + workDuration);               // PT8H30M
        System.out.println("Hours: " + workDuration.toHours());            // 8
        System.out.println("Minutes remainder: " + workDuration.toMinutesPart()); // 30

        // Cross‑midnight example
        LocalTime midnight = LocalTime.MIDNIGHT;
        LocalTime nextDay08 = LocalTime.of(8, 0);
        Duration overnight = Duration.between(midnight, nextDay08);
        System.out.println("Overnight duration: " + overnight);           // PT8H
    }
}
```

## Explanation
- **`LocalDate.now()`** obtains the current date from the system clock (default timezone). It is immutable and thread‑safe.
- **`plusDays`, `minusWeeks`, etc.** return a new `LocalDate` instance; the original remains unchanged.
- **`ZoneId`** represents a time‑zone ID (e.g., `America/New_York`). `ZonedDateTime` combines a `LocalDateTime` with a zone to keep track of daylight‑saving rules.
- **`DateTimeFormatter`** uses patterns similar to `SimpleDateFormat` but is immutable and thread‑safe. Patterns like `yyyy-MM-dd`, `HH:mm`, `zzz` (timezone name or offset) are common.
- **`Duration.between`** computes the amount of time between two temporal objects in seconds, minutes, or hours; it handles crossing midnight correctly.

## Related Tips
- **Prefer `java.time` over `java.util.Date`/`Calendar`**; the old classes are mutable, not thread‑safe, and have confusing month indices.
- Use `Instant` for timestamps that need to be stored in databases or transmitted over networks (they are epoch‑based and timezone‑agnostic).
- When you need a date‑time with a specific offset (e.g., for scheduling), use `OffsetDateTime` rather than `ZonedDateTime` if DST handling is not required.
- `Clock.systemUTC()` and `Clock.systemDefaultZone()` are useful for testing: pass a fixed `Clock` to `LocalDateTime.now(clock)` to produce deterministic results.

---
*File: `java-8-datetime-api.md`*