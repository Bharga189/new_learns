package io.safeguard.insurance.claim;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@RestController
@RequestMapping("/api/claims")
public class ClaimController {
    private final ClaimRepository claims;

    public ClaimController(ClaimRepository claims) {
        this.claims = claims;
    }

    @GetMapping
    public List<Claim> list() {
        return claims.findAllByOrderByFiledDateDesc();
    }

    @GetMapping("/{id}")
    public Claim get(@PathVariable UUID id) {
        return claims.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Claim not found."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Claim create(@Valid @RequestBody ClaimRequest request) {
        Claim claim = new Claim();
        claim.claimNumber = nextClaimNumber();
        claim.policyId = request.policyId();
        claim.customerId = request.customerId();
        claim.amount = request.amount();
        claim.description = request.description();
        claim.incidentDate = request.incidentDate();
        claim.filedDate = LocalDate.now();
        claim.status = ClaimStatus.Submitted;
        return claims.save(claim);
    }

    @PatchMapping("/{id}/status")
    public Claim changeStatus(@PathVariable UUID id, @Valid @RequestBody StatusRequest request) {
        Claim claim = get(id);
        claim.status = request.status();
        claim.reviewerNote = request.reviewerNote();
        return claims.save(claim);
    }

    private String nextClaimNumber() {
        String number;
        do {
            number = "CLM-" + ThreadLocalRandom.current().nextInt(1000, 10000);
        } while (claims.existsByClaimNumber(number));
        return number;
    }

    public record ClaimRequest(
            @NotNull UUID policyId,
            @NotNull UUID customerId,
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            @NotBlank @Size(min = 15, max = 2000) String description,
            @NotNull LocalDate incidentDate
    ) {
    }

    public record StatusRequest(
            @NotNull ClaimStatus status,
            @Size(max = 2000) String reviewerNote
    ) {
    }
}
