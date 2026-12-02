// Indian rupee formatting for prices shown to customers and staff.

/** Formats a decimal string from the Palace API, keeping paise. */
export const formatPrice = (value: string) =>
  Number(value).toLocaleString("en-IN", { style: "currency", currency: "INR" });

/** Formats a whole-rupee amount without paise. */
export const formatWholeRupees = (value: number) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
