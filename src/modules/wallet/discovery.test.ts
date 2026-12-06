import { describe, expect, it, vi } from 'vitest';
import {
  discoverEip6963Providers,
  getLegacyInjectedProvider,
  type EIP6963ProviderDetail,
} from './discovery';

function fakeProvider() {
  return { request: vi.fn() };
}

describe('discoverEip6963Providers', () => {
  it('requests providers immediately on start', () => {
    const target = new EventTarget();
    const dispatchSpy = vi.spyOn(target, 'dispatchEvent');
    discoverEip6963Providers(target, () => {});
    expect(dispatchSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'eip6963:requestProvider' }),
    );
  });

  it('reports a wallet that announces itself', () => {
    const target = new EventTarget();
    const seen: EIP6963ProviderDetail[] = [];
    discoverEip6963Providers(target, (detail) => seen.push(detail));

    const detail: EIP6963ProviderDetail = {
      info: { uuid: 'a', name: 'Some Wallet', icon: 'data:image/png;base64,', rdns: 'com.example.wallet' },
      provider: fakeProvider(),
    };
    target.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail }));

    expect(seen).toHaveLength(1);
    expect(seen[0].info.rdns).toBe('com.example.wallet');
  });

  it('never restricts to a single wallet — multiple distinct wallets are all reported', () => {
    const target = new EventTarget();
    const seen: EIP6963ProviderDetail[] = [];
    discoverEip6963Providers(target, (detail) => seen.push(detail));

    for (const rdns of ['com.wallet.one', 'com.wallet.two', 'com.wallet.three']) {
      target.dispatchEvent(
        new CustomEvent('eip6963:announceProvider', {
          detail: { info: { uuid: rdns, name: rdns, icon: '', rdns }, provider: fakeProvider() },
        }),
      );
    }

    expect(seen.map((d) => d.info.rdns)).toEqual(['com.wallet.one', 'com.wallet.two', 'com.wallet.three']);
  });

  it('dedupes a wallet that announces itself more than once (e.g. re-announcing after a late request event)', () => {
    const target = new EventTarget();
    const seen: EIP6963ProviderDetail[] = [];
    discoverEip6963Providers(target, (detail) => seen.push(detail));

    const detail: EIP6963ProviderDetail = {
      info: { uuid: 'a', name: 'Some Wallet', icon: '', rdns: 'com.example.wallet' },
      provider: fakeProvider(),
    };
    target.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail }));
    target.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail }));

    expect(seen).toHaveLength(1);
  });

  it('ignores a malformed announcement instead of throwing', () => {
    const target = new EventTarget();
    const onProvider = vi.fn();
    discoverEip6963Providers(target, onProvider);

    expect(() =>
      target.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: {} })),
    ).not.toThrow();
    expect(onProvider).not.toHaveBeenCalled();
  });

  it('stops reporting after the returned cleanup function is called', () => {
    const target = new EventTarget();
    const onProvider = vi.fn();
    const stop = discoverEip6963Providers(target, onProvider);
    stop();

    target.dispatchEvent(
      new CustomEvent('eip6963:announceProvider', {
        detail: { info: { uuid: 'a', name: 'W', icon: '', rdns: 'com.example.wallet' }, provider: fakeProvider() },
      }),
    );
    expect(onProvider).not.toHaveBeenCalled();
  });
});

describe('getLegacyInjectedProvider', () => {
  it('returns window.ethereum when present', () => {
    const provider = fakeProvider();
    expect(getLegacyInjectedProvider({ ethereum: provider })).toBe(provider);
  });

  it('returns null when nothing is injected', () => {
    expect(getLegacyInjectedProvider(undefined)).toBeNull();
    expect(getLegacyInjectedProvider({})).toBeNull();
  });
});
