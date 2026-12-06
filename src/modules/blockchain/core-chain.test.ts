import { describe, expect, it } from 'vitest';
import {
  CORE_MAINNET,
  CORE_TESTNET2,
  DEPRECATED_CORE_TESTNET_CHAIN_ID,
  UnsupportedChainError,
  assertSupportedChainId,
  getNetworkByChainId,
  isSupportedChainId,
} from './core-chain';

describe('Core network config', () => {
  it('mainnet has the correct chain id, hex id, and native currency', () => {
    expect(CORE_MAINNET.chainId).toBe(1116);
    expect(CORE_MAINNET.chainIdHex).toBe('0x45c');
    expect(CORE_MAINNET.nativeCurrency).toEqual({
      name: 'Core',
      symbol: 'CORE',
      decimals: 18,
    });
    expect(CORE_MAINNET.isProduction).toBe(true);
  });

  it('testnet2 has the correct chain id and hex id', () => {
    expect(CORE_TESTNET2.chainId).toBe(1114);
    expect(CORE_TESTNET2.chainIdHex).toBe('0x45a');
    expect(CORE_TESTNET2.isProduction).toBe(false);
  });

  it('hex chain ids are consistent with their decimal chain ids', () => {
    // Guards against a typo'd hex literal drifting from the decimal one.
    expect(parseInt(CORE_MAINNET.chainIdHex, 16)).toBe(CORE_MAINNET.chainId);
    expect(parseInt(CORE_TESTNET2.chainIdHex, 16)).toBe(CORE_TESTNET2.chainId);
  });

  it('looks up a supported network by chain id', () => {
    expect(getNetworkByChainId(1116)?.id).toBe('core-mainnet');
    expect(getNetworkByChainId(1114)?.id).toBe('core-testnet2');
  });

  it('rejects chain ids that are not Core Chain, including the deprecated testnet', () => {
    expect(getNetworkByChainId(1)).toBeNull(); // Ethereum mainnet
    expect(getNetworkByChainId(DEPRECATED_CORE_TESTNET_CHAIN_ID)).toBeNull(); // old Testnet (1115)
    expect(isSupportedChainId(DEPRECATED_CORE_TESTNET_CHAIN_ID)).toBe(false);
  });

  it('assertSupportedChainId throws UnsupportedChainError for a foreign chain', () => {
    expect(() => assertSupportedChainId(56)).toThrow(UnsupportedChainError); // BNB Chain
    expect(() => assertSupportedChainId(DEPRECATED_CORE_TESTNET_CHAIN_ID)).toThrow(
      /not a supported Core Chain network/,
    );
  });

  it('assertSupportedChainId returns the network config for a supported chain', () => {
    expect(assertSupportedChainId(1116)).toBe(CORE_MAINNET);
  });
});
