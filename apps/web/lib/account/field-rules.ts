/** Client-side checks that mirror the API's rules, so shoppers see the problem before submitting. */
export const mobilePattern = /^[6-9]\d{9}$/;
export const emailPattern = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;

export function mobileError(value: string) {
  if (!value) return "Enter your mobile number.";
  return mobilePattern.test(value) ? undefined : "Enter a valid 10-digit mobile number.";
}

/** Sign-in accepts a mobile number (digits only) or an email. */
export function identifierError(value: string) {
  const v = value.trim();
  if (!v) return "Enter your mobile number or email.";
  if (/^[\d\s+-]+$/.test(v)) {
    const digits = v.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    return mobilePattern.test(digits) ? undefined : "Enter a valid 10-digit mobile number.";
  }
  return emailPattern.test(v) ? undefined : "Enter a valid email ID.";
}

export function newPasswordError(password: string) {
  if (password.length < 8) return "Use 8 or more characters.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Use at least one letter and one number.";
  return undefined;
}
