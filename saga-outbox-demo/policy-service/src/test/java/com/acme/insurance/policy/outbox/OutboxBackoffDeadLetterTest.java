package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.io.IOException;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A transport that is permanently down is the interesting failure: it must not
 * hot-loop, and it must eventually park the event instead of retrying forever.
 */
@SpringBootTest(properties = {
        "outbox.relay-enabled=false",
        "outbox.transport=http",
        "outbox.max-attempts=3",
        "outbox.initial-backoff=300ms",
        "outbox.backoff-multiplier=2",
        "outbox.max-backoff=600ms"
})
@Import({OutboxBackoffDeadLetterTest.PostgresConfig.class, OutboxBackoffDeadLetterTest.FailingTransportConfig.class})
class OutboxBackoffDeadLetterTest {

    @Autowired
    private OutboxRelay relay;
    @Autowired
    private OutboxRepository outbox;
    @Autowired
    private FailingTransport transport;

    @BeforeEach
    void reset() {
        outbox.deleteAll();
        transport.calls = 0;
    }

    @Test
    void failedAttemptIsNotRetriedUntilItsBackoffExpires() {
        OutboxEvent event = outbox.save(OutboxEvent.pending("TestEvent", "{\"sequence\":1}"));

        relay.publishPending();

        OutboxEvent afterFirstFailure = outbox.findById(event.getId()).orElseThrow();
        assertThat(afterFirstFailure.getStatus()).isEqualTo(OutboxStatus.PENDING);
        assertThat(afterFirstFailure.getAttempts()).isEqualTo(1);
        assertThat(afterFirstFailure.getLastError()).contains("broker down");
        assertThat(afterFirstFailure.getNextAttemptAt()).isAfter(Instant.now());

        // Immediate retries inside the backoff window must claim nothing.
        relay.publishPending();
        relay.publishPending();

        assertThat(outbox.findById(event.getId()).orElseThrow().getAttempts())
                .as("backoff gate kept the row out of the next batches")
                .isEqualTo(1);
        assertThat(transport.calls).isEqualTo(1);
    }

    @Test
    void eventIsDeadLetteredAfterMaxAttemptsAndNeverRetriedAgain() throws Exception {
        OutboxEvent event = outbox.save(OutboxEvent.pending("TestEvent", "{\"sequence\":2}"));

        relay.publishPending();
        Thread.sleep(400); // 300ms backoff
        relay.publishPending();
        Thread.sleep(700); // 600ms backoff (capped)
        relay.publishPending();

        OutboxEvent dead = outbox.findById(event.getId()).orElseThrow();
        assertThat(dead.getStatus()).isEqualTo(OutboxStatus.FAILED);
        assertThat(dead.getAttempts()).isEqualTo(3);
        assertThat(dead.getFailedAt()).isNotNull();

        Thread.sleep(700);
        relay.publishPending();

        assertThat(outbox.findById(event.getId()).orElseThrow().getAttempts())
                .as("dead letters are no longer picked up")
                .isEqualTo(3);
        assertThat(transport.calls).isEqualTo(3);
    }

    static class FailingTransport implements EventTransport {

        private int calls;

        @Override
        public void publish(EventEnvelope envelope) {
            calls++;
            throw new IllegalStateException("broker down");
        }
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class FailingTransportConfig {

        @Bean
        @Primary
        FailingTransport failingTransport() {
            return new FailingTransport();
        }
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class PostgresConfig {

        @Bean
        EmbeddedPostgres embeddedPostgres() throws IOException {
            return EmbeddedPostgres.builder().start();
        }

        @Bean
        DataSource dataSource(EmbeddedPostgres postgres) {
            return postgres.getPostgresDatabase();
        }
    }
}
