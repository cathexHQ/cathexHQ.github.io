/**
 * Wallet connect flow: request accounts, then make sure the wallet is
 * actually on Core Chain before CATHEX treats the session as usable.
 *
 * Every chain id and RPC value here comes from
 * `modules/blockchain/core-chain.ts` — this file never hardcodes one,
 * so there's exactly one place to fix if a value ever needs to change.
 *
 * Spec references (checked 2026-12-07):
 *   - eth_requestAccounts: https://eips.ethereum.org/EIPS/eip-1102
 *   - wallet_switchEthereumChain: https://eips.ethereum.org/EIPS/eip-3326
 *   - wallet_addEthereumChain:    https://eips.ethereum.org/EIPS/eip-3085
 *
 * What this module deliberately does NOT do: ask for a seed phrase or
 * private key (impossible over EIP-1193 anyway), sign or send any
 * transaction, or switch chains silently — `wallet_switchEthereumChain`
 * and `wallet_addEthereumChain` always show the wallet's own approval
 * prompt; CATHEX only ever requests, never forces, a switch.
 */

import type { EIP1193Provider } from './discovery';
import type { CoreNetworkConfig } from '../blockchain/core-chain';

export interface ConnectedWallet {
  address: string;
  chainId: number;
  provider: EIP1193Provider;
}

/** The wallet reported it has no accounts authorized (user has a wallet but it's locked/empty). */
export class NoAccountError extends Error {
  constructor() {
    super('The wallet returned no accounts.');
    this.name = 'NoAccountError';
  }
}

/** The user (or the wallet) rejected a request — EIP-1193 error code 4001. */
export class UserRejectedError extends Error {
  constructor(action: string) {
    super(`User rejected the request: ${action}.`);
    this.name = 'UserRejectedError';
  }
}

function isUserRejection(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && (err as { code: unknown }).code === 4001;
}

/** "Unrecognized chain" — EIP-3326 error code 4902, the signal to fall back to wallet_addEthereumChain. */
function isUnrecognizedChain(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && (err as { code: unknown }).code === 4902;
}

function toAddEthereumChainParams(network: CoreNetworkConfig) {
  return {
    chainId: network.chainIdHex,
    chainName: network.name,
    nativeCurrency: network.nativeCurrency,
    rpcUrls: [...network.rpcUrls],
    blockExplorerUrls: [...network.blockExplorerUrls],
  };
}

/**
 * Asks the wallet to switch to `network`, adding it first if the wallet
 * doesn't know it yet. Throws `UserRejectedError` if the user declines
 * either prompt — callers must not treat that as success.
 */
export async function ensureChain(provider: EIP1193Provider, network: CoreNetworkConfig): Promise<void> {
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: network.chainIdHex }],
    });
  } catch (err) {
    if (isUserRejection(err)) {
      throw new UserRejectedError('switch network');
    }
    if (!isUnrecognizedChain(err)) {
      throw err;
    }
    try {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [toAddEthereumChainParams(network)],
      });
    } catch (addErr) {
      if (isUserRejection(addErr)) {
        throw new UserRejectedError('add network');
      }
      throw addErr;
    }
  }
}

/**
 * Full connect flow: request accounts, read the wallet's current chain,
 * and ensure it's on `targetNetwork` (prompting a switch/add if not).
 * Returns the connected address and the chain id the wallet ends up on
 * — callers must still re-check this on every `chainChanged` event,
 * since the user can switch networks again at any time after connecting.
 */
export async function connectWallet(
  provider: EIP1193Provider,
  targetNetwork: CoreNetworkConfig,
): Promise<ConnectedWallet> {
  let accounts: unknown;
  try {
    accounts = await provider.request({ method: 'eth_requestAccounts' });
  } catch (err) {
    if (isUserRejection(err)) {
      throw new UserRejectedError('connect wallet');
    }
    throw err;
  }
  if (!Array.isArray(accounts) || accounts.length === 0 || typeof accounts[0] !== 'string') {
    throw new NoAccountError();
  }
  const address = accounts[0];

  const currentChainIdHex = await provider.request({ method: 'eth_chainId' });
  if (currentChainIdHex !== targetNetwork.chainIdHex) {
    await ensureChain(provider, targetNetwork);
  }

  // Re-read after a possible switch — don't trust the request resolving
  // as proof the wallet actually ended up on the chain we asked for.
  const finalChainIdHex = await provider.request({ method: 'eth_chainId' });
  const finalChainId = parseInt(String(finalChainIdHex), 16);

  return { address, chainId: finalChainId, provider };
}
