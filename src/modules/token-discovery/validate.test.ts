import { describe, expect, it } from 'vitest';
import { assertCoreToken, isCoreToken, partitionCoreTokens, validateCoreToken } from './validate';
import type { CoreTokenRef } from './types';

const coreMeme: CoreTokenRef = {
  chainId: 1116,
  address: '0x1234567890123456789012345678901234567890',
  symbol: 'MEME',
  name: 'Example Core Meme',
  decimals: 18,
};

describe('validateCoreToken', () => {
  it('accepts a well-formed Core mainnet token', () => {
    expect(validateCoreToken(coreMeme)).toEqual({ valid: true });
  });

  it('accepts a well-formed Core testnet2 token', () => {
    expect(validateCoreToken({ ...coreMeme, chainId: 1114 })).toEqual({ valid: true });
  });

  it('rejects a token on any non-Core chain, including a plausible-looking one', () => {
    expect(validateCoreToken({ ...coreMeme, chainId: 1 })).toEqual({
      valid: false,
      reason: 'unsupported-chain',
    });
  });

  it('rejects the deprecated Core Testnet (1115), not just obviously-foreign chains', () => {
    expect(validateCoreToken({ ...coreMeme, chainId: 1115 }).valid).toBe(false);
  });

  it('rejects a malformed address', () => {
    expect(validateCoreToken({ ...coreMeme, address: '0xnothex' }).reason).toBe('malformed-address');
    expect(validateCoreToken({ ...coreMeme, address: '1234567890123456789012345678901234567890' }).reason).toBe(
      'malformed-address',
    );
  });

  it('rejects an empty symbol', () => {
    expect(validateCoreToken({ ...coreMeme, symbol: '   ' }).reason).toBe('empty-symbol');
  });

  it('rejects invalid decimals', () => {
    expect(validateCoreToken({ ...coreMeme, decimals: -1 }).reason).toBe('invalid-decimals');
    expect(validateCoreToken({ ...coreMeme, decimals: 1.5 }).reason).toBe('invalid-decimals');
  });
});

describe('isCoreToken', () => {
  it('is a plain boolean wrapper around validateCoreToken', () => {
    expect(isCoreToken(coreMeme)).toBe(true);
    expect(isCoreToken({ ...coreMeme, chainId: 56 })).toBe(false); // BNB Chain
  });
});

describe('partitionCoreTokens', () => {
  it('splits a mixed list into accepted and rejected, never silently dropping a row', () => {
    const foreign = { ...coreMeme, chainId: 137, symbol: 'FAKE' }; // Polygon
    const { accepted, rejected } = partitionCoreTokens([coreMeme, foreign]);
    expect(accepted).toEqual([coreMeme]);
    expect(rejected).toEqual([{ token: foreign, reason: 'unsupported-chain' }]);
  });
});

describe('assertCoreToken', () => {
  it('does not throw for a valid Core token', () => {
    expect(() => assertCoreToken(coreMeme)).not.toThrow();
  });

  it('throws with the symbol and reason for an invalid token, so a caller cannot ignore it', () => {
    expect(() => assertCoreToken({ ...coreMeme, chainId: 1, symbol: 'SCAM' })).toThrow(/SCAM/);
    expect(() => assertCoreToken({ ...coreMeme, chainId: 1, symbol: 'SCAM' })).toThrow(/unsupported-chain/);
  });
});
