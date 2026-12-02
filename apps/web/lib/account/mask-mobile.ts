/** +919876543210 → +91 98••• ••210, so a shared screen does not reveal the full number. */
export function maskMobile(mobile: string) {
  const digits = mobile.replace(/^\+91/, "");
  return digits.length === 10 ? `+91 ${digits.slice(0, 2)}••• ••${digits.slice(7)}` : mobile;
}
