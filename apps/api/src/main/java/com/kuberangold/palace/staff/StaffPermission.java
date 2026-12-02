package com.kuberangold.palace.staff;

import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Everything a staff role can be allowed to do. Admin-only permissions are never assignable to other
 * roles, so nobody but an Admin can change roles, staff accounts or customer-facing settings.
 */
public enum StaffPermission {
    CATALOG_MANAGE("catalog.manage", "Catalog", "Manage products, collections and prices", false),
    STOCK_ADJUST("stock.adjust", "Stock", "Adjust stock levels", false),
    STOCK_RECEIVE("stock.receive", "Stock", "Record stock receipts", false),
    VENDORS_MANAGE("vendors.manage", "Vendors", "Manage vendors", false),
    VENDORS_COST_VIEW("vendors.cost.view", "Vendors", "See vendor cost prices", false),
    ORDERS_VIEW("orders.view", "Orders", "View orders", false),
    ORDERS_RELEASE("orders.release", "Orders", "Release paid orders for packing", false),
    ORDERS_FULFIL("orders.fulfil", "Orders", "Pack, dispatch and update deliveries", false),
    ORDERS_CANCEL("orders.cancel", "Orders", "Cancel orders before dispatch", false),
    RETURNS_MANAGE("returns.manage", "Orders", "Approve, receive and inspect returns", false),
    REFUNDS_ISSUE("refunds.issue", "Payments", "Issue and retry refunds", false),
    PAYMENTS_APPROVE("payments.approve", "Payments", "Approve or reject manual payments", false),
    SHIPPING_MANAGE("shipping.manage", "Shipping", "Manage delivery PIN codes and fees", false),
    CUSTOMERS_VIEW("customers.view", "Customers", "View customers (masked mobile numbers)", false),
    SETTINGS_MANAGE("settings.manage", "Admin", "Change store settings, such as bank details", true),
    STAFF_MANAGE("staff.manage", "Admin", "Manage staff accounts and roles", true);

    public final String key;
    public final String group;
    public final String label;
    public final boolean adminOnly;

    StaffPermission(String key, String group, String label, boolean adminOnly) {
        this.key = key;
        this.group = group;
        this.label = label;
        this.adminOnly = adminOnly;
    }

    public static Set<String> assignableKeys() {
        return Arrays.stream(values()).filter(p -> !p.adminOnly).map(p -> p.key).collect(Collectors.toUnmodifiableSet());
    }

    public static Set<String> allKeys() {
        return Arrays.stream(values()).map(p -> p.key).collect(Collectors.toUnmodifiableSet());
    }

    public record View(String key, String group, String label, boolean adminOnly) {}

    public static List<View> views() {
        return Arrays.stream(values()).map(p -> new View(p.key, p.group, p.label, p.adminOnly)).toList();
    }
}
