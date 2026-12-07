/**
 * Honest, single source of truth for what's actually built in each of
 * the 16 modules from the rebuild directive — shown on the dev home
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
  { name: 'Core application shell', state: 'scaffolded', note: 'This page. No real navigation yet.' },
  { name: 'Design system', state: 'scaffolded', note: 'Tokens + Button + Card only.' },
  { name: 'Authentication', state: 'not-started', note: 'Needs domain-bound, server-nonce wallet-signature login (fixes F-02/F-05 from the V1 audit).' },
  {
    name: 'Wallet management',
    state: 'scaffolded',
    note: 'EIP-6963 discovery + connect flow (accounts + ensure-Core-chain) implemented and tested. MetaMask/OKX/Coinbase shortcuts, any EVM wallet works. Still missing: session persistence, chainChanged/accountsChanged live handling, disconnect.',
  },
  {
    name: 'Blockchain services',
    state: 'scaffolded',
    note: 'Centralized Core network config (chain id validation) only — no RPC client wired up yet.',
  },
  {
    name: 'Token discovery',
    state: 'scaffolded',
    note: 'Core-only validation implemented and tested. Live meme-coin data source still undecided — see module README for the real candidates found.',
  },
  { name: 'Trading engine', state: 'not-started', note: 'No route-building or quote comparison yet.' },
  {
    name: 'DEX integrations',
    state: 'not-started',
    note: 'ArcherSwap and IceCreamSwap router/factory addresses still need verification — not invented, not wired up.',
  },
  { name: 'Portfolio', state: 'not-started', note: '' },
  { name: 'Social feed', state: 'not-started', note: '' },
  { name: 'Squads', state: 'not-started', note: 'New feature — did not exist in V1.' },
  { name: 'User profiles', state: 'not-started', note: '' },
  { name: 'Notifications', state: 'not-started', note: '' },
  {
    name: 'Launchpad',
    state: 'not-started',
    note: 'Separate workstream — custom bonding-curve contract requires independent audit before any mainnet work.',
  },
  { name: 'Database services', state: 'not-started', note: '' },
  { name: 'Administration and monitoring', state: 'not-started', note: '' },
];
