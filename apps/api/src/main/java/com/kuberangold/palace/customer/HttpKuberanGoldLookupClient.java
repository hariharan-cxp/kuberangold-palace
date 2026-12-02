package com.kuberangold.palace.customer;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Calls the KuberanGold customer lookup endpoint with a service credential. The mobile number travels
 * only in the POST body. Any timeout, non-200 answer or unreadable body is treated as retryable.
 */
final class HttpKuberanGoldLookupClient implements KuberanGoldLookupClient {
    private static final Duration TIMEOUT = Duration.ofSeconds(2);
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT).build();
    private final URI endpoint;
    private final String secret;
    private final ObjectMapper json;

    HttpKuberanGoldLookupClient(URI endpoint, String secret, ObjectMapper json) {
        this.endpoint = endpoint;
        this.secret = secret;
        this.json = json;
    }

    @Override
    public LookupResult lookup(String mobile, UUID palaceCustomerId) {
        String body = json.writeValueAsString(Map.of("mobile", mobile, "palaceCustomerId", palaceCustomerId.toString(),
            "requestId", UUID.randomUUID().toString()));
        HttpRequest request = HttpRequest.newBuilder(endpoint).timeout(TIMEOUT)
            .header("Authorization", "Bearer " + secret).header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body)).build();
        HttpResponse<String> response;
        try {
            response = http.send(request, HttpResponse.BodyHandlers.ofString());
        } catch (IOException exception) {
            throw new LookupUnavailableException("network_error");
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new LookupUnavailableException("interrupted");
        }
        if (response.statusCode() != 200) throw new LookupUnavailableException("http_" + response.statusCode());
        try {
            JsonNode answer = json.readTree(response.body());
            return switch (answer.path("result").asString("")) {
                case "NO_MATCH" -> LookupResult.NO_MATCH;
                case "MATCH" -> new LookupResult(true, UUID.fromString(answer.path("customerId").asString()),
                    "ACTIVE".equals(answer.path("status").asString("")), answer.path("walletPaymentsEligible").asBoolean(false));
                default -> throw new LookupUnavailableException("unexpected_response");
            };
        } catch (RuntimeException exception) {
            if (exception instanceof LookupUnavailableException unavailable) throw unavailable;
            throw new LookupUnavailableException("unreadable_response");
        }
    }
}
