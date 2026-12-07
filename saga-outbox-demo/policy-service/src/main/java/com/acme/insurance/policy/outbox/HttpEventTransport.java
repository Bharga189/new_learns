package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;
import com.acme.insurance.policy.config.HttpClientConfig;
import com.acme.insurance.serviceauth.ServiceTokenMinter;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;

/**
 * Broker-free fallback transport (selected with {@code outbox.transport=http}):
 * fan out every event over HTTP to the configured subscribers.
 *
 * <p>Kafka is the production path; this one exists so the sample can run — and
 * the multi-instance relay demo can be reproduced — without a broker.</p>
 *
 * <p>Each delivery carries its own service token, minted for the subscriber
 * being called: one client, several audiences, so the header is set per request
 * instead of once on the client.</p>
 *
 * <p>If subscriber A succeeds and subscriber B fails, the envelope is retried
 * on the next relay tick and A receives it again. That is exactly the
 * at-least-once behaviour of a real broker, and the reason consumers must
 * deduplicate on {@code eventId}.</p>
 */
@Component
@ConditionalOnProperty(prefix = "outbox", name = "transport", havingValue = "http")
public class HttpEventTransport implements EventTransport {

    private final RestClient http;
    private final OutboxProperties properties;
    private final ServiceTokenMinter tokens;

    public HttpEventTransport(RestClient.Builder builder, OutboxProperties properties,
                              ServiceTokenMinter tokens) {
        this.http = builder.clone().requestFactory(HttpClientConfig.requestFactory()).build();
        this.properties = properties;
        this.tokens = tokens;
    }

    @Override
    public void publish(EventEnvelope envelope) {
        for (Map.Entry<String, String> subscriber : properties.subscribers().entrySet()) {
            http.post()
                    .uri(subscriber.getValue())
                    .header(HttpHeaders.AUTHORIZATION, tokens.bearerHeader(subscriber.getKey()))
                    .body(envelope)
                    .retrieve()
                    .toBodilessEntity();
        }
    }
}
