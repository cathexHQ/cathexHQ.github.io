import { describe, expect, it, vi } from 'vitest';
import { fetchNativeBalance, formatCoreAmount, InvalidBalanceResponseError } from './nativeBalance';
import type { EIP1193Provider } from '../wallet/discovery';

function mockProvider(response: unknown): EIP1193Provider {
  return { request: vi.fn().mockResolvedValue(response) };
}

describe('fetchNativeBalance', () => {
  it('calls eth_getBalance with the address and "latest", and parses the hex result', async () => {
    const provider = mockProvider('0xde0b6b3a7640000'); // 1e18 wei = 1 CORE
    const balance = await fetchNativeBalance(provider, '0xabc0000000000000000000000000000000000f');
    expect(provider.request).toHaveBeenCalledWith({
      method: 'eth_getBalance',
      params: ['0xabc0000000000000000000000000000000000f', 'latest'],
    });
    expect(balance).toBe(1_000_000_000_000_000_000n);
  });

  it('handles zero balance', async () => {
    const provider = mockProvider('0x0');
    expect(await fetchNativeBalance(provider, '0xabc')).toBe(0n);
  });

  it('throws InvalidBalanceResponseError on a non-hex response', async () => {
    const provider = mockProvider('not-a-hex-value');
    await expect(fetchNativeBalance(provider, '0xabc')).rejects.toThrow(InvalidBalanceResponseError);
  });

  it('throws InvalidBalanceResponseError when the wallet returns null', async () => {
    const provider = mockProvider(null);
    await expect(fetchNativeBalance(provider, '0xabc')).rejects.toThrow(InvalidBalanceResponseError);
  });

  it('propagates a provider rejection (e.g. RPC error) instead of swallowing it', async () => {
    const provider: EIP1193Provider = { request: vi.fn().mockRejectedValue(new Error('RPC down')) };
    await expect(fetchNativeBalance(provider, '0xabc')).rejects.toThrow('RPC down');
  });
});

describe('formatCoreAmount', () => {
  it('formats a whole-number wei amount with no fraction', () => {
    expect(formatCoreAmount(5_000_000_000_000_000_000n)).toBe('5');
  });

  it('formats a fractional amount, trimmed to the default 4 decimal places', () => {
    expect(formatCoreAmount(1_234_567_800_000_000_000n)).toBe('1.2345');
  });

  it('trims trailing zeros in the fraction', () => {
    expect(formatCoreAmount(1_500_000_000_000_000_000n)).toBe('1.5');
  });

  it('formats zero as "0"', () => {
    expect(formatCoreAmount(0n)).toBe('0');
  });

  it('respects a custom maxFractionDigits', () => {
    expect(formatCoreAmount(1_234_567_800_000_000_000n, 18, 2)).toBe('1.23');
  });

  it('respects a custom decimals value', () => {
    // 1_500_000 with 6 decimals = 1.5
    expect(formatCoreAmount(1_500_000n, 6)).toBe('1.5');
  });

  it('throws on a negative amount instead of printing a nonsense string', () => {
    expect(() => formatCoreAmount(-1n)).toThrow(RangeError);
  });

  it('rounds an amount too small for the fraction window down to the whole part ("0"), not a broken string', () => {
    // 1 wei out of 1e18, with only 4 fraction digits shown, has nothing left after trimming zeros.
    expect(formatCoreAmount(1n)).toBe('0');
  });
});
