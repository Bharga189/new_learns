package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;
import com.acme.insurance.policy.config.HttpClientConfig;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Broker-free stand-in for Kafka: fan out every event over HTTP to the
 * configured subscribers.
 *
 * <p>If subscriber A succeeds and subscriber B fails, the envelope is retried
 * on the next relay tick and A receives it again. That is exactly the
 * at-least-once behaviour of a real broker, and the reason consumers must
 * deduplicate on {@code eventId}.</p>
 */
@Component
public class HttpEventTransport implements EventTransport {

    private final RestClient http;
    private final OutboxProperties properties;

    public HttpEventTransport(RestClient.Builder builder, OutboxProperties properties) {
        this.http = builder.requestFactory(HttpClientConfig.requestFactory()).build();
        this.properties = properties;
    }

    @Override
    public void publish(EventEnvelope envelope) {
        for (String subscriber : properties.subscribers()) {
            http.post()
                    .uri(subscriber)
                    .body(envelope)
                    .retrieve()
                    .toBodilessEntity();
        }
    }
}
