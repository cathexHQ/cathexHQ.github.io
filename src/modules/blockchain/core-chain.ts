/**
 * Centralized Core Chain network configuration.
 *
 * CATHEX V2 runs on Core Chain ONLY. Every module that needs a chain id,
 * RPC URL, explorer URL, or native currency must import from here —
 * never hardcode these values elsewhere. This is what lets us reject
 * any asset, price, or transaction that isn't actually on Core.
 *
 * Values cross-checked against two independent sources on 2026-12-07
 * (not just the project's own directive docs):
 *   - https://chainlist.org/chain/1114 (name, native currency, explorer)
 *   - https://docs.sequence.xyz/solutions/chainlist/non-integrated/core-blockchain (mainnet RPC, currency)
 *   - https://routeme.sh/chain/evm/1114-core-blockchain-testnet2
 *   - https://www.datawallet.com/crypto/add-core-dao-to-metamask (full set for both networks)
 * Hex chain ids are plain decimal-to-hex conversions, verified by
 * arithmetic, not taken on faith from any single source.
 *
 * Still worth re-verifying before mainnet launch: RPC endpoints can
 * change, and this list isn't exhaustive — see `FALLBACK_RPC_URLS`.
 */

export type CoreNetworkId = 'core-mainnet' | 'core-testnet2';

export interface CoreNetworkConfig {
  id: CoreNetworkId;
  /** Human label for UI. */
  name: string;
  /** Decimal EIP-155 chain id. */
  chainId: number;
  /** Hex chain id as wallets expect it for wallet_addEthereumChain / EIP-1193. */
  chainIdHex: `0x${string}`;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: 18;
  };
  /** Always has at least one entry. */
  rpcUrls: readonly string[];
  /** Always has at least one entry. */
  blockExplorerUrls: readonly string[];
  /** True only for the network real user funds move on. */
  isProduction: boolean;
}

export const CORE_MAINNET: CoreNetworkConfig = Object.freeze({
  id: 'core-mainnet',
  name: 'Core Blockchain Mainnet',
  chainId: 1116,
  chainIdHex: '0x45c',
  nativeCurrency: { name: 'Core', symbol: 'CORE', decimals: 18 as const },
  rpcUrls: ['https://rpc.coredao.org/'],
  blockExplorerUrls: ['https://scan.coredao.org'],
  isProduction: true,
});

export const CORE_TESTNET2: CoreNetworkConfig = Object.freeze({
  id: 'core-testnet2',
  name: 'Core Blockchain Testnet2',
  chainId: 1114,
  chainIdHex: '0x45a',
  nativeCurrency: { name: 'Test Core', symbol: 'tCORE2', decimals: 18 as const },
  rpcUrls: ['https://rpc.test2.btcs.network'],
  blockExplorerUrls: ['https://scan.test2.btcs.network'],
  isProduction: false,
});

/**
 * Explicitly NOT supported. Core Testnet (chain id 1115, the
 * predecessor to Testnet2) is decommissioned — kept here only so a
 * stray reference to it fails loudly instead of silently connecting
 * to a dead network.
 */
export const DEPRECATED_CORE_TESTNET_CHAIN_ID = 1115;

export const SUPPORTED_NETWORKS: readonly CoreNetworkConfig[] = Object.freeze([
  CORE_MAINNET,
  CORE_TESTNET2,
]);

const byChainId = new Map<number, CoreNetworkConfig>(
  SUPPORTED_NETWORKS.map((n) => [n.chainId, n]),
);

/** Returns the matching Core network config, or null if the chain id isn't ours. */
export function getNetworkByChainId(chainId: number): CoreNetworkConfig | null {
  return byChainId.get(chainId) ?? null;
}

/** True only for a chain id this build of CATHEX actually supports. */
export function isSupportedChainId(chainId: number): boolean {
  return byChainId.has(chainId);
}

/**
 * The network a connected wallet is on, by chain id. Call this on every
 * wallet connect and on every `chainChanged` event — never assume the
 * network hasn't changed mid-session. Trading and launchpad modules must
 * refuse to build a transaction when this returns null (fail closed).
 */
export function assertSupportedChainId(chainId: number): CoreNetworkConfig {
  const network = getNetworkByChainId(chainId);
  if (!network) {
    throw new UnsupportedChainError(chainId);
  }
  return network;
}

export class UnsupportedChainError extends Error {
  readonly chainId: number;
  constructor(chainId: number) {
    super(
      `Chain id ${chainId} is not a supported Core Chain network. ` +
        `CATHEX V2 only operates on Core Mainnet (1116) and Core Testnet2 (1114).`,
    );
    this.name = 'UnsupportedChainError';
    this.chainId = chainId;
  }
}
