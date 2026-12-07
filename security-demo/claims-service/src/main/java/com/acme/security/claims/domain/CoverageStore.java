package com.acme.security.claims.domain;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory storage so the security example runs with no database. The authorization rules
 * would not change if this were a repository: the decision belongs above the data layer.
 */
@Component
public class CoverageStore {

    public static final UUID EU_COVERAGE = UUID.fromString("11111111-1111-1111-1111-111111111111");
    public static final UUID US_COVERAGE = UUID.fromString("22222222-2222-2222-2222-222222222222");

    private final Map<UUID, Coverage> coverages = new ConcurrentHashMap<>();

    public CoverageStore() {
        reset();
    }

    /** Restores the seed data; the tests call this so one approval does not leak into the next. */
    public void reset() {
        coverages.clear();
        coverages.put(EU_COVERAGE, new Coverage(
                EU_COVERAGE, "Ada Lovelace", "EU", new BigDecimal("1200.00"), Coverage.Status.OPEN));
        coverages.put(US_COVERAGE, new Coverage(
                US_COVERAGE, "Grace Hopper", "US", new BigDecimal("90000.00"), Coverage.Status.OPEN));
    }

    public Optional<Coverage> find(UUID id) {
        return Optional.ofNullable(coverages.get(id));
    }

    public List<Coverage> findByRegion(String region) {
        return coverages.values().stream()
                .filter(coverage -> coverage.region().equals(region))
                .sorted(Comparator.comparing(Coverage::id))
                .toList();
    }

    public Coverage save(Coverage coverage) {
        coverages.put(coverage.id(), coverage);
        return coverage;
    }
}
