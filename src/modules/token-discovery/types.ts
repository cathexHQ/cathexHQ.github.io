/**
 * A token reference as CATHEX V2 handles it internally — always tagged
 * with the chain it actually lives on, so nothing downstream (trading,
 * portfolio, social cards) can display or trade a token without that
 * check happening first.
 */
export interface CoreTokenRef {
  chainId: number;
  /** Checksummed or lowercase 0x-prefixed contract address. */
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoUrl?: string;
}

/**
 * Where a token listing ultimately comes from. CATHEX V2 doesn't wire
 * up a live implementation of this yet — see token-discovery/README.md
 * for the real, verified candidates found (CoinGecko on-chain/
 * GeckoTerminal API, CoinMarketCap DexScan) and why none is wired up
 * yet. Only `validate.ts`'s Core-only checks are real right now.
 */
export interface TokenSource {
  listTrendingTokens(network: { chainId: number }): Promise<CoreTokenRef[]>;
  searchTokens(query: string, network: { chainId: number }): Promise<CoreTokenRef[]>;
}
