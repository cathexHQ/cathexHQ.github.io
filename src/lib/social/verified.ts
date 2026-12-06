/** The only wallet allowed to wear the CATHEX gold check. Matching is by address, not by name. */
export const GOLD_VERIFIED = "0x7900a98a8a00b20c6a9147e66581c92f9a0177d877e0a71f1ce682414e07082e";

export function isGoldVerified(address: string | null | undefined) {
  return typeof address === "string" && address.toLowerCase() === GOLD_VERIFIED;
}
