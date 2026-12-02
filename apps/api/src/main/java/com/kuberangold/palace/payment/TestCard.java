package com.kuberangold.palace.payment;

import java.util.Optional;

/**
 * Card numbers the local test gateway accepts. They are the widely published test numbers, not real cards.
 * Any other number is refused, so a real card is never entered against the test gateway.
 */
enum TestCard {
    VISA_APPROVED("4111111111111111", "Visa", true),
    MASTERCARD_APPROVED("5555555555554444", "Mastercard", true),
    RUPAY_APPROVED("6521111111111110", "RuPay", true),
    VISA_DECLINED("4000000000000002", "Visa", false);

    private final String number;
    private final String brand;
    private final boolean approves;

    TestCard(String number, String brand, boolean approves) {
        this.number = number;
        this.brand = brand;
        this.approves = approves;
    }

    String brand() {
        return brand;
    }

    boolean approves() {
        return approves;
    }

    static Optional<TestCard> of(String number) {
        for (TestCard card : values()) if (card.number.equals(number)) return Optional.of(card);
        return Optional.empty();
    }
}
