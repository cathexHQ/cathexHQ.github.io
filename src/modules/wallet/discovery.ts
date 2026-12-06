/**
 * Wallet discovery: EIP-6963 (multi-wallet discovery) with a legacy
 * `window.ethereum` (EIP-1193) fallback for wallets that don't speak
 * EIP-6963 yet.
 *
 * Spec reference (verified 2026-12-07): https://eips.ethereum.org/EIPS/eip-6963
 *   - Announce event (wallet -> dapp): "eip6963:announceProvider"
 *   - Request event  (dapp -> wallet): "eip6963:requestProvider"
 *
 * This module intentionally does NOT special-case any single wallet
 * brand. Per the project directive, CATHEX must never restrict users
 * to one wallet provider — any EIP-6963/EIP-1193 wallet the user has
 * installed should show up here.
 *
 * This only discovers providers. It does not request accounts, sign
 * anything, or touch chain switching — that's the connection-flow
 * module, not yet implemented.
 */

export interface EIP1193Provider {
  request(args: { method: string; params?: unknown[] | object }): Promise<unknown>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
}

export interface EIP6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

export interface EIP6963ProviderDetail {
  info: EIP6963ProviderInfo;
  provider: EIP1193Provider;
}

interface EIP6963AnnounceProviderEvent extends Event {
  detail: EIP6963ProviderDetail;
}

/** The minimal event-target surface this module needs — easy to fake in tests. */
export interface DiscoveryTarget {
  addEventListener(type: string, listener: (event: Event) => void): void;
  removeEventListener(type: string, listener: (event: Event) => void): void;
  dispatchEvent(event: Event): boolean;
}

const ANNOUNCE_EVENT = 'eip6963:announceProvider';
const REQUEST_EVENT = 'eip6963:requestProvider';

/**
 * Listens for EIP-6963 wallet announcements and reports each distinct
 * wallet (deduped by rdns) via `onProvider`. Dispatches the request
 * event immediately so already-loaded wallets announce themselves.
 *
 * Returns a cleanup function — call it on unmount so listeners don't
 * pile up across route changes.
 */
export function discoverEip6963Providers(
  target: DiscoveryTarget,
  onProvider: (detail: EIP6963ProviderDetail) => void,
): () => void {
  const seenByRdns = new Set<string>();

  const handleAnnounce = (event: Event) => {
    const detail = (event as EIP6963AnnounceProviderEvent).detail;
    if (!detail?.info?.rdns || !detail.provider) {
      return; // malformed announcement — ignore rather than crash discovery
    }
    if (seenByRdns.has(detail.info.rdns)) {
      return; // a wallet re-announcing after our request event
    }
    seenByRdns.add(detail.info.rdns);
    onProvider(detail);
  };

  target.addEventListener(ANNOUNCE_EVENT, handleAnnounce);
  target.dispatchEvent(new CustomEvent(REQUEST_EVENT));

  return () => target.removeEventListener(ANNOUNCE_EVENT, handleAnnounce);
}

/**
 * Legacy fallback for wallets that only inject `window.ethereum` and
 * don't implement EIP-6963. Only used when nothing announced itself
 * via EIP-6963 after a short grace period — EIP-6963 is preferred
 * because it supports multiple simultaneously-installed wallets
 * without them fighting over `window.ethereum`.
 */
export function getLegacyInjectedProvider(
  globalObject: { ethereum?: EIP1193Provider } | undefined,
): EIP1193Provider | null {
  return globalObject?.ethereum ?? null;
}
