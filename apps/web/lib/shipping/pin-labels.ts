/** "*" is the rule for every PIN code not listed; staff URLs call it "all". */
export const pinLabel = (pin: string) => pin === "*" ? "All other PIN codes" : pin;
export const pinSlug = (pin: string) => pin === "*" ? "all" : pin;
