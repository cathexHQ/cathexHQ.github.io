/**
 * Honest, single source of truth for what's actually built in each of
 * the 16 modules from the rebuild directive — shown on the Status Modul
 * page so nobody (including future-us) mistakes a stub for a feature.
 *
 * Update this when a module gains real functionality. Don't mark
 * anything "working" without a passing test backing it up.
 */

export type ModuleState = 'working' | 'scaffolded' | 'not-started';

export interface ModuleEntry {
  name: string;
  state: ModuleState;
  note: string;
}

export const MODULES: ModuleEntry[] = [
  {
    name: 'Core application shell',
    state: 'working',
    note: 'Real multi-page navigation (hash router) across 9 product pages + a status page, tested.',
  },
  { name: 'Design system', state: 'scaffolded', note: 'Tokens + Button + Card only. Brand colors still placeholder.' },
  { name: 'Authentication', state: 'not-started', note: 'Needs domain-bound, server-nonce wallet-signature login (fixes F-02/F-05 from the V1 audit).' },
  {
    name: 'Wallet management',
    state: 'scaffolded',
    note: 'EIP-6963 discovery + connect flow (accounts + ensure-Core-chain) implemented and tested. MetaMask/OKX/Coinbase shortcuts, any EVM wallet works. Still missing: session persistence, chainChanged/accountsChanged live handling, disconnect.',
  },
  {
    name: 'Blockchain services',
    state: 'working',
    note: 'Core network config (chain id validation) + live native CORE balance fetch via the connected wallet provider (eth_getBalance), tested with a mocked provider.',
  },
  {
    name: 'Token discovery',
    state: 'scaffolded',
    note: 'Core-only validation implemented and tested. Live meme-coin data source still undecided — Discover page shows an honest empty state, not invented rows.',
  },
  { name: 'Trading engine', state: 'not-started', note: 'No route-building or quote comparison yet. Trade page shows the two verified DEXes but trading is disabled.' },
  {
    name: 'DEX integrations',
    state: 'scaffolded',
    note: 'ArcherSwap and IceCreamSwap router/factory addresses verified against each DEX\'s own docs and cross-checked via DefiLlama (and, for ArcherSwap, independently corroborated by a third-party Core launchpad whose tokens graduate there). On-chain bytecode has NOT been checked yet — this workspace cannot reach Core RPC directly.',
  },
  { name: 'Portfolio', state: 'working', note: 'Shows real connected-wallet address + live native CORE balance. Token holdings not shown — no verified token-list source yet.' },
  { name: 'Social feed', state: 'scaffolded', note: 'Page + layout built, demo posts only, clearly labeled. No backend.' },
  { name: 'Squads', state: 'scaffolded', note: 'New feature — did not exist in V1. Page + layout built, demo data only, clearly labeled. No backend.' },
  { name: 'User profiles', state: 'scaffolded', note: 'Shows real connected wallet address/chain. No display name, bio, or history — no backend yet.' },
  { name: 'Notifications', state: 'scaffolded', note: 'Page built, honest empty state. No backend.' },
  {
    name: 'Launchpad',
    state: 'scaffolded',
    note: 'Full token-creation FORM UI built (identity, tax/bonding-curve mechanics, launch settings, live preview). Submits nothing on-chain — launch button is locked pending CATHEX\'s own bonding-curve contract + independent security audit.',
  },
  { name: 'Database services', state: 'not-started', note: 'V2 is still a pure client-side SPA — no backend exists yet.' },
  { name: 'Administration and monitoring', state: 'not-started', note: '' },
];
