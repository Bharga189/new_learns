package com.acme.security.auth.token;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Demo user and client registry. Real deployments keep credentials in the identity provider,
 * hash them there, and never ship a password in source control.
 */
@Component
public class DemoAccounts {

    public record Account(String username, String passwordHash, List<String> roles, List<String> scopes, String region) {
    }

    public record Client(String clientId, String secretHash, List<String> scopes) {
    }

    private final Map<String, Account> accounts;
    private final Map<String, Client> clients;

    public DemoAccounts(PasswordEncoder encoder) {
        this.accounts = Map.of(
                "viewer", new Account("viewer", encoder.encode("viewer-password"),
                        List.of("CLAIMS_VIEWER"), List.of("claims.read"), "EU"),
                "adjuster", new Account("adjuster", encoder.encode("adjuster-password"),
                        List.of("CLAIMS_ADJUSTER"), List.of("claims.read", "claims.approve", "claims.settle"), "EU"),
                "us-adjuster", new Account("us-adjuster", encoder.encode("adjuster-password"),
                        List.of("CLAIMS_ADJUSTER"), List.of("claims.read", "claims.approve", "claims.settle"), "US"),
                "policy-agent", new Account("policy-agent", encoder.encode("agent-password"),
                        List.of("POLICY_AGENT", "POLICY_READER"), List.of(), null),
                "policy-reader", new Account("policy-reader", encoder.encode("reader-password"),
                        List.of("POLICY_READER"), List.of(), null),
                "billing-clerk", new Account("billing-clerk", encoder.encode("clerk-password"),
                        List.of("BILLING_CLERK"), List.of(), null));

        this.clients = Map.of(
                "policy-service", new Client("policy-service", encoder.encode("policy-service-secret"),
                        List.of("coverages.read")));
    }

    public Optional<Account> authenticate(String username, String password, PasswordEncoder encoder) {
        Account account = accounts.get(username);
        if (account == null || !encoder.matches(password, account.passwordHash())) {
            // Same answer for unknown user and wrong password: do not leak which it was.
            return Optional.empty();
        }
        return Optional.of(account);
    }

    public Optional<Client> authenticateClient(String clientId, String clientSecret, PasswordEncoder encoder) {
        Client client = clients.get(clientId);
        if (client == null || !encoder.matches(clientSecret, client.secretHash())) {
            return Optional.empty();
        }
        return Optional.of(client);
    }
}
