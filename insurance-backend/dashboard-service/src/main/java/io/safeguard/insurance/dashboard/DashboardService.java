package io.safeguard.insurance.dashboard;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Service
public class DashboardService {
    private static final List<String> POLICY_TYPES = List.of("Auto", "Home", "Life", "Health", "Travel");
    private static final Set<String> OPEN_CLAIMS = Set.of("Submitted", "UnderReview", "Approved");

    private final RestClient policies;
    private final RestClient claims;
    private final RestClient customers;
    private final RestClient payments;

    public DashboardService(
            @Value("${app.services.policies}") String policiesUrl,
            @Value("${app.services.claims}") String claimsUrl,
            @Value("${app.services.customers}") String customersUrl,
            @Value("${app.services.payments}") String paymentsUrl) {
        this.policies = RestClient.builder().baseUrl(policiesUrl).build();
        this.claims = RestClient.builder().baseUrl(claimsUrl).build();
        this.customers = RestClient.builder().baseUrl(customersUrl).build();
        this.payments = RestClient.builder().baseUrl(paymentsUrl).build();
    }

    public DashboardResponse getDashboard() {
        List<PolicyDto> policyRows = policies.get().uri("/api/policies").retrieve()
                .body(new ParameterizedTypeReference<>() {
                });
        List<ClaimDto> claimRows = claims.get().uri("/api/claims").retrieve()
                .body(new ParameterizedTypeReference<>() {
                });
        List<CustomerDto> customerRows = customers.get().uri("/api/customers").retrieve()
                .body(new ParameterizedTypeReference<>() {
                });
        List<PaymentDto> paymentRows = payments.get().uri("/api/payments").retrieve()
                .body(new ParameterizedTypeReference<>() {
                });

        List<PolicyDto> policyList = Objects.requireNonNullElse(policyRows, List.of());
        List<ClaimDto> claimList = Objects.requireNonNullElse(claimRows, List.of());
        List<CustomerDto> customerList = Objects.requireNonNullElse(customerRows, List.of());
        List<PaymentDto> paymentList = Objects.requireNonNullElse(paymentRows, List.of());

        LocalDate today = LocalDate.now();
        LocalDate in45Days = today.plusDays(45);

        List<PolicyDto> expiringSoon = policyList.stream()
                .filter(policy -> "Active".equals(policy.status()))
                .filter(policy -> !policy.endDate().isBefore(today) && !policy.endDate().isAfter(in45Days))
                .sorted(Comparator.comparing(PolicyDto::endDate))
                .toList();

        List<ClaimDto> recentClaims = claimList.stream()
                .sorted(Comparator.comparing(ClaimDto::filedDate).reversed())
                .limit(5)
                .toList();

        BigDecimal monthlyRevenue = paymentList.stream()
                .filter(payment -> "Paid".equals(payment.status()))
                .map(PaymentDto::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<PremiumByType> premiumByType = POLICY_TYPES.stream()
                .map(type -> new PremiumByType(type, policyList.stream()
                        .filter(policy -> type.equals(policy.type()) && "Active".equals(policy.status()))
                        .map(PolicyDto::premium)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)))
                .toList();

        return new DashboardResponse(
                (int) policyList.stream().filter(policy -> "Active".equals(policy.status())).count(),
                (int) claimList.stream().filter(claim -> OPEN_CLAIMS.contains(claim.status())).count(),
                monthlyRevenue,
                customerList.size(),
                expiringSoon,
                recentClaims,
                premiumByType
        );
    }

    public record DashboardResponse(
            int activePolicies,
            int openClaims,
            BigDecimal monthlyRevenue,
            int totalCustomers,
            List<PolicyDto> expiringSoon,
            List<ClaimDto> recentClaims,
            List<PremiumByType> premiumByType
    ) {
    }

    public record PremiumByType(String type, BigDecimal total) {
    }

    public record PolicyDto(
            UUID id,
            String policyNumber,
            UUID customerId,
            String type,
            BigDecimal coverageAmount,
            BigDecimal premium,
            LocalDate startDate,
            LocalDate endDate,
            String status,
            String description,
            LocalDate createdAt
    ) {
    }

    public record ClaimDto(
            UUID id,
            String claimNumber,
            UUID policyId,
            UUID customerId,
            BigDecimal amount,
            String description,
            LocalDate incidentDate,
            LocalDate filedDate,
            String status,
            String reviewerNote
    ) {
    }

    public record CustomerDto(
            UUID id,
            String firstName,
            String lastName,
            String email,
            String phone,
            String address,
            LocalDate dateOfBirth,
            String status,
            LocalDate createdAt
    ) {
    }

    public record PaymentDto(
            UUID id,
            UUID policyId,
            UUID customerId,
            BigDecimal amount,
            String method,
            String status,
            LocalDate dueDate,
            LocalDate paidDate,
            String reference
    ) {
    }
}
