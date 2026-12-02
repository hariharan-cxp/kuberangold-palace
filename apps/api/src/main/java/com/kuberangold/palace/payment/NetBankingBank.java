package com.kuberangold.palace.payment;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/** Banks offered under Net Banking. Names only: no bank logos are used. The first six are shown as tiles. */
public enum NetBankingBank {
    SBI("State Bank of India", true), HDFC("HDFC Bank", true), ICICI("ICICI Bank", true), AXIS("Axis Bank", true),
    KOTAK("Kotak Mahindra Bank", true), INDIAN("Indian Bank", true),
    BOB("Bank of Baroda", false), CANARA("Canara Bank", false), CUB("City Union Bank", false), FEDERAL("Federal Bank", false),
    IDFC("IDFC FIRST Bank", false), IOB("Indian Overseas Bank", false), KVB("Karur Vysya Bank", false), PNB("Punjab National Bank", false),
    TMB("Tamilnad Mercantile Bank", false), UNION("Union Bank of India", false), YES("Yes Bank", false);

    private final String label;
    private final boolean popular;

    NetBankingBank(String label, boolean popular) {
        this.label = label;
        this.popular = popular;
    }

    public String label() {
        return label;
    }

    public record View(String code, String name, boolean popular) {}

    public static List<View> views() {
        return Arrays.stream(values()).map(b -> new View(b.name(), b.label, b.popular)).toList();
    }

    public static Optional<NetBankingBank> of(String code) {
        return Arrays.stream(values()).filter(b -> b.name().equals(code)).findFirst();
    }
}
