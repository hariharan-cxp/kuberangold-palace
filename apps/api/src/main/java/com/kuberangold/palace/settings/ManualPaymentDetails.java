package com.kuberangold.palace.settings;

/** Palace's bank account and UPI ID that customers pay into for Manual payment. */
public record ManualPaymentDetails(String accountName, String accountNumber, String ifsc, String bankName, String branch, String upiId) {}
