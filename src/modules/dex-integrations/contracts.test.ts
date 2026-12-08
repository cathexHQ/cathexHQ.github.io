import { describe, expect, it } from 'vitest';
import { ARCHERSWAP, ICECREAMSWAP, SUPPORTED_DEXES, getDexById, isWellFormedAddress } from './contracts';
import { CORE_MAINNET } from '../blockchain/core-chain';

describe('isWellFormedAddress', () => {
  it('accepts a valid 20-byte hex address', () => {
    expect(isWellFormedAddress('0x74f56a7560ef0c72cf6d677e3f5f51c2d579ff15')).toBe(true);
  });

  it('accepts mixed-case (checksummed) addresses', () => {
    expect(isWellFormedAddress('0xBb5e1777A331ED93E07cF043363e48d320eb96c4')).toBe(true);
  });

  it('rejects a short address', () => {
    expect(isWellFormedAddress('0x1234')).toBe(false);
  });

  it('rejects a value missing the 0x prefix', () => {
    expect(isWellFormedAddress('74f56a7560ef0c72cf6d677e3f5f51c2d579ff15')).toBe(false);
  });

  it('rejects a 32-byte hash mistaken for an address', () => {
    expect(
      isWellFormedAddress('0xa496ce5b8348c4a27befb2616addacbfdd5beaf87f2e951c1f8910fd0d3bf9c0'),
    ).toBe(false);
  });
});

describe('ARCHERSWAP / ICECREAMSWAP contract records', () => {
  it('both declare Core Mainnet as their chain id', () => {
    expect(ARCHERSWAP.chainId).toBe(CORE_MAINNET.chainId);
    expect(ICECREAMSWAP.chainId).toBe(CORE_MAINNET.chainId);
  });

  it('every router and factory address is well-formed', () => {
    for (const dex of SUPPORTED_DEXES) {
      expect(isWellFormedAddress(dex.factory)).toBe(true);
      expect(isWellFormedAddress(dex.router)).toBe(true);
    }
  });

  it('every entry documents a source URL and at least one cross-check', () => {
    for (const dex of SUPPORTED_DEXES) {
      expect(dex.sourceUrl.startsWith('https://')).toBe(true);
      expect(dex.crossCheckedVia.length).toBeGreaterThan(0);
    }
  });

  it('SUPPORTED_DEXES contains exactly archerswap and icecreamswap, no duplicates', () => {
    const ids = SUPPORTED_DEXES.map((d) => d.id);
    expect(ids).toEqual(['archerswap', 'icecreamswap']);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('getDexById', () => {
  it('finds ArcherSwap by id', () => {
    expect(getDexById('archerswap')?.displayName).toBe('ArcherSwap');
  });

  it('finds IceCreamSwap by id', () => {
    expect(getDexById('icecreamswap')?.displayName).toBe('IceCreamSwap');
  });
});
