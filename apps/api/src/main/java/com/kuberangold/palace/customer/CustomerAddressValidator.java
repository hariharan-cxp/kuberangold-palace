package com.kuberangold.palace.customer;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Required fields for a delivery address, approved as D5 in the Phase 2 plan. */
public final class CustomerAddressValidator {
    public static final List<String> STATES = List.of("Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam",
        "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
        "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh",
        "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim",
        "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal");

    private CustomerAddressValidator() {}

    /** Returns a trimmed copy with the mobile normalised to +91, or throws 400 naming the first invalid field. */
    static CustomerAddress validate(CustomerAddress address) {
        if (address == null) throw invalid("Enter the delivery address.");
        String name = text(address.fullName(), 2, 80, "Enter the full name (2 to 80 characters).");
        String mobile = CustomerOtpService.normalizeIndianMobile(address.mobile());
        String line1 = text(address.line1(), 1, 120, "Enter the house or flat number and building.");
        String line2 = text(address.line2(), 1, 120, "Enter the street or area.");
        String landmark = address.landmark() == null || address.landmark().isBlank() ? null
            : text(address.landmark(), 1, 80, "Keep the landmark under 80 characters.");
        String city = text(address.city(), 2, 60, "Enter the city or town.");
        String state = address.state() == null ? "" : address.state().strip();
        if (!STATES.contains(state)) throw invalid("Choose a state.");
        String pin = address.pin() == null ? "" : address.pin().strip();
        if (!pin.matches("[1-9][0-9]{5}")) throw invalid("Enter a valid 6-digit PIN code.");
        String type = address.addressType() == null || address.addressType().isBlank() ? "home" : address.addressType().strip();
        if (!type.equals("home") && !type.equals("work")) throw invalid("Choose Home or Work.");
        return new CustomerAddress(address.id(), name, mobile, line1, line2, landmark, city, state, pin, address.isDefault(), type);
    }

    private static String text(String value, int min, int max, String message) {
        String trimmed = value == null ? "" : value.strip();
        if (trimmed.length() < min || trimmed.length() > max) throw invalid(message);
        return trimmed;
    }

    private static ResponseStatusException invalid(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
