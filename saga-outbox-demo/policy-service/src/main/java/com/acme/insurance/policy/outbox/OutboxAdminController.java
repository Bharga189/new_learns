package com.acme.insurance.policy.outbox;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * Operator view of the outbox. Dead letters are the ones that need a human:
 * inspect, fix the cause, then replay by setting them back to PENDING.
 */
@RestController
public class OutboxAdminController {

    private final OutboxRepository outbox;

    public OutboxAdminController(OutboxRepository outbox) {
        this.outbox = outbox;
    }

    @GetMapping("/admin/outbox")
    public OutboxReport report() {
        List<StatusCount> counts = Arrays.stream(OutboxStatus.values())
                .map(status -> new StatusCount(status.name(), outbox.countByStatus(status)))
                .toList();
        List<DeadLetter> deadLetters = outbox
                .findTop20ByStatusOrderByFailedAtDesc(OutboxStatus.FAILED).stream()
                .map(DeadLetter::from)
                .toList();
        return new OutboxReport(counts, deadLetters);
    }

    public record OutboxReport(List<StatusCount> counts, List<DeadLetter> deadLetters) {
    }

    public record StatusCount(String status, long count) {
    }

    public record DeadLetter(UUID eventId, String eventType, int attempts,
                             Instant failedAt, String lastError) {

        static DeadLetter from(OutboxEvent event) {
            return new DeadLetter(event.getId(), event.getEventType(), event.getAttempts(),
                    event.getFailedAt(), event.getLastError());
        }
    }
}
