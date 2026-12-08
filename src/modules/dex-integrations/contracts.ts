/**
 * Known ArcherSwap and IceCreamSwap contract addresses on Core Chain.
 *
 * STATUS: addresses only. No quote-building, routing, or swap-execution
 * code is built on top of these yet — see trading/README.md and this
 * module's README for what's still missing. Nothing in CATHEX V2 may
 * import this module to show a price or build a transaction until that
 * code also does its own on-chain verification (see "Still missing"
 * below). This file exists so there is exactly ONE real, sourced place
 * to read these addresses from — never copy them inline elsewhere.
 *
 * Verification performed 2026-12-07:
 *   - ArcherSwap: read directly from ArcherSwap's own published developer
 *     docs (https://docs.archerswap.finance/developer-resources/smart-contracts),
 *     which list a WCORE (wrapped CORE) token address alongside these
 *     contracts. Cross-checked against DefiLlama
 *     (https://defillama.com/protocol/archerswap), which independently
 *     confirms "ArcherSwap operates on CORE only" — 100% of its tracked
 *     TVL is on the Core chain.
 *   - IceCreamSwap: read directly from IceCreamSwap's own wiki
 *     (https://wiki.icecreamswap.com/intro/contracts/v2), under a section
 *     explicitly titled "Core Blockchain Mainnet" (a stronger signal than
 *     ArcherSwap's docs, which don't print a network name next to the
 *     addresses). Cross-checked against CoinMarketCap, CoinGecko, and
 *     DefiLlama (https://defillama.com/protocol/icecreamswap), which all
 *     separately list "IceCreamSwap (Core)" as a distinct Core-chain DEX.
 *
 * Still missing before this can back a real trade:
 *   - Neither source prints the numeric chain id 1116 directly next to
 *     the addresses. Confidence rests on network-name / WCORE-presence
 *     inference plus independent third-party corroboration (DefiLlama,
 *     CoinMarketCap, CoinGecko) — not a first-party numeric chain-id
 *     match.
 *   - No on-chain bytecode check (`eth_getCode`) has been run against
 *     any address below. This workspace's outbound network access is
 *     restricted to package registries and GitHub, so rpc.coredao.org
 *     could not be reached from here (confirmed — the request was
 *     refused by the egress proxy with a 403). Before any swap-execution
 *     code ships, run `eth_getCode` for every address below against a
 *     real Core RPC (e.g. from the running app in a real browser, or by
 *     looking each address up on https://scan.coredao.org) and confirm
 *     non-empty, verified-source bytecode.
 *   - No ABI has been fetched or verified. This file is addresses only,
 *     on purpose, so a wrong guess at an ABI never silently rides along
 *     with a correct address.
 *
 * All addresses below are Core Mainnet (chain id 1116) only — neither
 * DEX publishes a Core Testnet2 deployment, so dex-integrations has
 * nothing to test a swap path against on testnet yet.
 */

import { CORE_MAINNET } from '../blockchain/core-chain';

export type EvmAddress = `0x${string}`;

const EVM_ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

/** True only if the string is a syntactically well-formed EVM address — NOT proof a contract exists there. */
export function isWellFormedAddress(value: string): value is EvmAddress {
  return EVM_ADDRESS_RE.test(value);
}

export interface DexContracts {
  id: 'archerswap' | 'icecreamswap';
  displayName: string;
  /** Always CORE_MAINNET.chainId — neither DEX has a known testnet deployment. */
  chainId: number;
  factory: EvmAddress;
  router: EvmAddress;
  /** Docs page this was read from, for re-verification. */
  sourceUrl: string;
  /** How this was cross-checked, beyond the primary source above. */
  crossCheckedVia: readonly string[];
}

export const ARCHERSWAP: DexContracts = Object.freeze({
  id: 'archerswap',
  displayName: 'ArcherSwap',
  chainId: CORE_MAINNET.chainId,
  factory: '0xe0b8838e8d73ff1ca193e8cc2bc0ebf7cf86f620',
  router: '0x74f56a7560ef0c72cf6d677e3f5f51c2d579ff15',
  sourceUrl: 'https://docs.archerswap.finance/developer-resources/smart-contracts',
  crossCheckedVia: Object.freeze(['https://defillama.com/protocol/archerswap']),
});

export const ICECREAMSWAP: DexContracts = Object.freeze({
  id: 'icecreamswap',
  displayName: 'IceCreamSwap',
  chainId: CORE_MAINNET.chainId,
  factory: '0x9E6d21E759A7A288b80eef94E4737D313D31c13f',
  router: '0xBb5e1777A331ED93E07cF043363e48d320eb96c4',
  sourceUrl: 'https://wiki.icecreamswap.com/intro/contracts/v2',
  crossCheckedVia: Object.freeze([
    'https://defillama.com/protocol/icecreamswap',
    'coinmarketcap.com (IceCreamSwap, Core)',
    'coingecko.com (IceCreamSwap, Core)',
  ]),
});

export const SUPPORTED_DEXES: readonly DexContracts[] = Object.freeze([ARCHERSWAP, ICECREAMSWAP]);

/** Looks up one of the two known Core DEXes by id, or null. */
export function getDexById(id: DexContracts['id']): DexContracts | null {
  return SUPPORTED_DEXES.find((d) => d.id === id) ?? null;
}
