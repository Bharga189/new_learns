package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = "outbox.relay-enabled=false")
@Import({OutboxRelayTest.PostgresConfig.class, OutboxRelayTest.TransportConfig.class})
class OutboxRelayTest {

    @Autowired
    private OutboxRelay relay;
    @Autowired
    private OutboxRepository outbox;
    @Autowired
    private RecordingTransport transport;

    @Test
    void secondRelayInstanceSkipsRowsLockedByTheFirst() throws Exception {
        outbox.deleteAll();
        outbox.save(OutboxEvent.pending("TestEvent", "{\"sequence\":1}"));
        outbox.save(OutboxEvent.pending("TestEvent", "{\"sequence\":2}"));

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<?> first = pool.submit(relay::publishPending);
            assertThat(transport.awaitFirstAttempt(5, TimeUnit.SECONDS))
                    .as("first relay claimed the batch and is publishing")
                    .isTrue();

            // While the first transaction holds the row locks, a second instance
            // must skip those rows instead of blocking on them.
            Future<?> second = pool.submit(relay::publishPending);
            second.get(3, TimeUnit.SECONDS);
            assertThat(transport.publishedCount())
                    .as("second instance found no free rows")
                    .isZero();

            transport.release();
            first.get(5, TimeUnit.SECONDS);

            assertThat(transport.publishedEventIds())
                    .hasSize(2)
                    .doesNotHaveDuplicates();
        } finally {
            pool.shutdownNow();
            transport.release();
        }
    }

    static class RecordingTransport implements EventTransport {

        private final List<UUID> published = new CopyOnWriteArrayList<>();
        private final CountDownLatch firstAttempt = new CountDownLatch(1);
        private final CountDownLatch release = new CountDownLatch(1);
        private final AtomicInteger calls = new AtomicInteger();

        @Override
        public void publish(EventEnvelope envelope) {
            if (calls.incrementAndGet() == 1) {
                firstAttempt.countDown();
                try {
                    release.await(5, TimeUnit.SECONDS);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            }
            published.add(envelope.eventId());
        }

        boolean awaitFirstAttempt(long timeout, TimeUnit unit) throws InterruptedException {
            return firstAttempt.await(timeout, unit);
        }

        void release() {
            release.countDown();
        }

        int publishedCount() {
            return published.size();
        }

        List<UUID> publishedEventIds() {
            return published;
        }
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class TransportConfig {

        @Bean
        @Primary
        RecordingTransport recordingTransport() {
            return new RecordingTransport();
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
