/**
 * Native CORE balance for a connected wallet.
 *
 * This is genuinely live, not demo data: it calls `eth_getBalance`
 * straight through the user's OWN connected wallet provider (MetaMask /
 * OKX / Coinbase / any EIP-1193 wallet), the same provider `connect.ts`
 * already holds a reference to. That request runs in the user's own
 * browser against whatever RPC their wallet is configured with — it
 * does not go through this project's own sandboxed network, so it
 * works even though this workspace's own egress is restricted to
 * package registries and GitHub.
 *
 * Spec reference (checked 2026-12-07): eth_getBalance is part of the
 * standard Ethereum JSON-RPC API (https://ethereum.org/en/developers/docs/apis/json-rpc/#eth_getbalance),
 * which every EIP-1193 wallet provider exposes identically regardless
 * of chain — nothing Core-specific is needed here beyond already being
 * connected to a Core network via `connect.ts`.
 */

import type { EIP1193Provider } from '../wallet/discovery';

/** Thrown when the wallet returns something that isn't a hex quantity string. */
export class InvalidBalanceResponseError extends Error {
  constructor(received: unknown) {
    super(`Wallet returned a non-hex balance: ${JSON.stringify(received)}`);
    this.name = 'InvalidBalanceResponseError';
  }
}

const HEX_QUANTITY_RE = /^0x[0-9a-fA-F]+$/;

/**
 * Fetches the native CORE balance (in wei) for `address`, via the
 * already-connected wallet's own provider. Never estimates, caches, or
 * falls back to a placeholder number — if the call fails, it throws,
 * and the caller must show that failure rather than a stale or made-up
 * figure.
 */
export async function fetchNativeBalance(provider: EIP1193Provider, address: string): Promise<bigint> {
  const result = await provider.request({
    method: 'eth_getBalance',
    params: [address, 'latest'],
  });
  if (typeof result !== 'string' || !HEX_QUANTITY_RE.test(result)) {
    throw new InvalidBalanceResponseError(result);
  }
  return BigInt(result);
}

/**
 * Formats a wei amount as a human-readable CORE amount string, e.g.
 * `1234500000000000000n` -> `"1.2345"`. Pure and side-effect free so it
 * can be unit tested without a wallet.
 */
export function formatCoreAmount(wei: bigint, decimals = 18, maxFractionDigits = 4): string {
  if (wei < 0n) {
    throw new RangeError('formatCoreAmount does not support negative amounts.');
  }
  const base = 10n ** BigInt(decimals);
  const whole = wei / base;
  const remainder = wei % base;

  if (remainder === 0n) {
    return whole.toString();
  }

  const fractionFull = remainder.toString().padStart(decimals, '0');
  const fractionTrimmed = fractionFull.slice(0, maxFractionDigits).replace(/0+$/, '');

  return fractionTrimmed.length > 0 ? `${whole}.${fractionTrimmed}` : whole.toString();
}
