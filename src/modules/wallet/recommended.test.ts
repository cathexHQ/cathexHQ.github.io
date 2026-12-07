import { describe, expect, it } from 'vitest';
import { matchRecommendedWallet, RECOMMENDED_WALLETS } from './recommended';

describe('matchRecommendedWallet', () => {
  it('matches MetaMask by its confirmed rdns', () => {
    expect(matchRecommendedWallet('io.metamask')?.id).toBe('metamask');
  });

  it('matches OKX and Coinbase by their best-effort rdns hints', () => {
    expect(matchRecommendedWallet('com.okex.wallet')?.id).toBe('okx');
    expect(matchRecommendedWallet('com.coinbase.wallet')?.id).toBe('coinbase');
  });

  it('returns null for a wallet outside the shortlist, rather than forcing a guess', () => {
    expect(matchRecommendedWallet('com.example.somewallet')).toBeNull();
  });

  it('every recommended wallet has a non-empty install URL on an https origin', () => {
    for (const wallet of RECOMMENDED_WALLETS) {
      expect(wallet.installUrl.startsWith('https://')).toBe(true);
    }
  });
});
