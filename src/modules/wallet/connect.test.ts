import { describe, expect, it, vi } from 'vitest';
import { connectWallet, ensureChain, NoAccountError, UserRejectedError } from './connect';
import { CORE_MAINNET, CORE_TESTNET2 } from '../blockchain/core-chain';
import type { EIP1193Provider } from './discovery';

function fakeProvider(handlers: Record<string, (params?: unknown) => unknown>): EIP1193Provider {
  return {
    request: vi.fn(async ({ method, params }: { method: string; params?: unknown }) => {
      if (!(method in handlers)) {
        throw new Error(`fakeProvider: no handler for ${method}`);
      }
      return handlers[method](params);
    }),
  };
}

describe('connectWallet', () => {
  it('returns the address and chain id when already on the target chain', async () => {
    const provider = fakeProvider({
      eth_requestAccounts: () => ['0xabc123'],
      eth_chainId: () => CORE_MAINNET.chainIdHex,
    });

    const result = await connectWallet(provider, CORE_MAINNET);

    expect(result.address).toBe('0xabc123');
    expect(result.chainId).toBe(1116);
    // No switch should have been attempted — only the two reads + accounts request.
    expect((provider.request as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0].method)).toEqual([
      'eth_requestAccounts',
      'eth_chainId',
      'eth_chainId',
    ]);
  });

  it('switches chain when the wallet is on a different network', async () => {
    let currentChain = '0x1'; // Ethereum mainnet
    const provider = fakeProvider({
      eth_requestAccounts: () => ['0xabc123'],
      eth_chainId: () => currentChain,
      wallet_switchEthereumChain: () => {
        currentChain = CORE_MAINNET.chainIdHex;
        return null;
      },
    });

    const result = await connectWallet(provider, CORE_MAINNET);
    expect(result.chainId).toBe(1116);
  });

  it('falls back to wallet_addEthereumChain when the wallet does not know Core Testnet2 (error 4902)', async () => {
    let currentChain = '0x1';
    let addCalledWith: unknown = null;
    const provider = fakeProvider({
      eth_requestAccounts: () => ['0xabc123'],
      eth_chainId: () => currentChain,
      wallet_switchEthereumChain: () => {
        throw { code: 4902 };
      },
      wallet_addEthereumChain: (params) => {
        addCalledWith = params;
        currentChain = CORE_TESTNET2.chainIdHex;
        return null;
      },
    });

    const result = await connectWallet(provider, CORE_TESTNET2);
    expect(result.chainId).toBe(1114);
    expect(addCalledWith).toEqual([
      expect.objectContaining({
        chainId: '0x45a',
        nativeCurrency: { name: 'Test Core', symbol: 'tCORE2', decimals: 18 },
      }),
    ]);
  });

  it('throws NoAccountError when the wallet returns an empty account list', async () => {
    const provider = fakeProvider({
      eth_requestAccounts: () => [],
      eth_chainId: () => CORE_MAINNET.chainIdHex,
    });
    await expect(connectWallet(provider, CORE_MAINNET)).rejects.toBeInstanceOf(NoAccountError);
  });

  it('throws UserRejectedError, not a generic error, when the user declines the connect prompt', async () => {
    const provider = fakeProvider({
      eth_requestAccounts: () => {
        throw { code: 4001 };
      },
    });
    await expect(connectWallet(provider, CORE_MAINNET)).rejects.toBeInstanceOf(UserRejectedError);
  });

  it('throws UserRejectedError when the user declines the chain switch, without silently continuing', async () => {
    const provider = fakeProvider({
      eth_requestAccounts: () => ['0xabc123'],
      eth_chainId: () => '0x1',
      wallet_switchEthereumChain: () => {
        throw { code: 4001 };
      },
    });
    await expect(connectWallet(provider, CORE_MAINNET)).rejects.toBeInstanceOf(UserRejectedError);
  });

  it('ensureChain does nothing special beyond requesting the switch when the wallet already knows the chain', async () => {
    const provider = fakeProvider({ wallet_switchEthereumChain: () => null });
    await expect(ensureChain(provider, CORE_MAINNET)).resolves.toBeUndefined();
  });

  it('propagates an unexpected provider error instead of swallowing it', async () => {
    const provider = fakeProvider({
      eth_requestAccounts: () => ['0xabc123'],
      eth_chainId: () => {
        throw new Error('RPC is down');
      },
    });
    await expect(connectWallet(provider, CORE_MAINNET)).rejects.toThrow('RPC is down');
  });
});
