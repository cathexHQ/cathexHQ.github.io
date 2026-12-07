/**
 * Wallets CATHEX V2 highlights in the connect UI, per the project
 * directive: MetaMask, OKX Wallet, and Coinbase Wallet. This is a
 * curated SHORTLIST for the UI only — it never restricts who can
 * connect. `discovery.ts`'s EIP-6963 listener reports every wallet the
 * user has installed, including ones not in this list, and any of
 * those remain fully connectable. Per project rules, CATHEX must never
 * lock users into a single wallet provider.
 *
 * rdns verification status (checked 2026-12-07):
 *   - MetaMask's "io.metamask" is confirmed directly from MetaMask's
 *     own docs (docs.metamask.io / support.metamask.io).
 *   - OKX Wallet's and Coinbase Wallet's exact rdns strings were NOT
 *     confirmed from an official source in the time available — official
 *     EIP-6963 announcements from OKX's and Coinbase's own docs don't
 *     publish the literal string. The values below are the
 *     widely-used, de-facto ones seen across open-source dapp
 *     integrations, but treat them as best-effort hints, not verified
 *     fact.
 *
 * Because of that, rdns matching here is COSMETIC ONLY: it decides
 * whether a wallet already shows as "installed" under its shortlist
 * tile. A wrong or missing match never blocks connecting — the wallet
 * still appears (and works) via the generic EIP-6963 list in
 * `discovery.ts`, just without the shortlist's special treatment.
 *
 * Install links point at each wallet's own root marketing domain
 * (never a specific extension-store deep link or third-party "guide"
 * page) because a plain web search for "<wallet> download" is heavily
 * poisoned with phishing pages impersonating all three of these
 * wallets — confirmed first-hand while researching this file. Re-check
 * these URLs before shipping to production.
 */

export interface RecommendedWallet {
  id: 'metamask' | 'okx' | 'coinbase';
  displayName: string;
  /** Best-effort EIP-6963 rdns hints used only to highlight an already-installed wallet. */
  rdnsHints: readonly string[];
  /** Official root domain to send the user to when the wallet isn't detected. */
  installUrl: string;
}

export const RECOMMENDED_WALLETS: readonly RecommendedWallet[] = Object.freeze([
  {
    id: 'metamask',
    displayName: 'MetaMask',
    rdnsHints: ['io.metamask'],
    installUrl: 'https://metamask.io/download/',
  },
  {
    id: 'okx',
    displayName: 'OKX Wallet',
    rdnsHints: ['com.okex.wallet', 'com.okx.wallet'],
    installUrl: 'https://www.okx.com/web3',
  },
  {
    id: 'coinbase',
    displayName: 'Coinbase Wallet',
    rdnsHints: ['com.coinbase.wallet'],
    installUrl: 'https://www.coinbase.com/wallet',
  },
]);

/** Matches a discovered EIP-6963 rdns against the shortlist, or null if it's some other wallet. */
export function matchRecommendedWallet(rdns: string): RecommendedWallet | null {
  return RECOMMENDED_WALLETS.find((w) => w.rdnsHints.includes(rdns)) ?? null;
}
