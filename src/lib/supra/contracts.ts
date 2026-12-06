/** Verified Supra mainnet endpoints. No router address is invented here. */
export const supraMainnet = {
  name: "Supra Mainnet",
  vm: "move" as const,
  chainId: 8,
  rpc: "https://rpc-mainnet.supra.com",
  explorer: "https://suprascan.io",
  native: {
    symbol: "SUPRA",
    decimals: 8,
    /** Official Supra mainnet coin. Short `0x1::` is the same address. */
    coinType:
      "0x0000000000000000000000000000000000000000000000000000000000000001::supra_coin::SupraCoin",
  },
  index: {
    name: "RBB public holder index",
    url: "https://api.robbiesuprameme.xyz/api/v1/holders/tokens",
    note: "Unauthenticated. Price, trade, pool, and candle routes on this host return 401 without an API key.",
  },
  atmosList: "https://raw.githubusercontent.com/AtmosExchange/supra-token-list/main/token-list.json",
  dexlyn: {
    quote:
      "0xdc694898dff98a1b0447e0992d0413e123ea80da1021d464a4fbaf0265870d8::router::get_amount_out",
    swap: "0xdc694898dff98a1b0447e0992d0413e123ea80da1021d464a4fbaf0265870d8::scripts::swap",
    curve:
      "0xdc694898dff98a1b0447e0992d0413e123ea80da1021d464a4fbaf0265870d8::curves::Uncorrelated",
    chart: "https://app.dexlyn.com/api/get-chart-data",
    logo: "https://prod-cdn.dexlyn.com/tokens",
    note: "api.dexlyn.com rejects reads without an API key. Charts and the CPMM swap entry are public.",
  },
  /** Mainnet push oracle. `get_price(500)` is the live SUPRA/USDT S-value. */
  oracle: {
    package: "0xe3948c9e3a24c51c4006ef2acc44606055117d021158f320062df099c4a94150",
    module: "supra_oracle_storage",
    supraUsdtPair: 500,
    maxAgeMs: 15 * 60_000,
  },
  /** Account supplied for research. Live probe confirms it is not a swap router. */
  researchedAccount:
    "0xec7be0f0800b5469da30721ced4d0f3b610b7b309b62990b5b27e3b6643859b2",
  integrations: [
    {
      id: "oracle",
      name: "Supra oracle",
      status: "live" as const,
      docs: "https://docs.supra.com/oracles/data-feeds/push-oracle",
      site: "https://docs.supra.com/oracles",
      note: "Portfolio USD uses the mainnet push feed SUPRA/USDT (pair 500) when that update is under 15 minutes old. A public market quote is only the fallback.",
    },
    {
      id: "atmos",
      name: "Atmos aggregator",
      status: "waiting-on-public-host" as const,
      docs: "https://knowledge.atmos.ag/developer-resources/swap-aggregator/api",
      site: "https://app.atmos.ag/",
      note: "Docs list quote fields (srcCoin, dstCoin, srcAmount, dstAddress, slippage) and a rate-limited public key, but no stable base URL was published on that page. CATHEX does not guess the host and does not embed the key.",
    },
    {
      id: "wars",
      name: "WARs DEX",
      status: "not-integrated" as const,
      docs: "https://supwars.fun/",
      site: "https://supwars.fun/",
      note: "Referenced as a Supra liquidity venue. No verified router entry function is configured.",
    },
  ],
} as const;

export function isNativeCoin(coinType: string | null | undefined) {
  if (!coinType) return false;
  const parts = coinType.toLowerCase().split("::");
  if (parts.length !== 3) return false;
  if (`${parts[1]}::${parts[2]}` !== "supra_coin::supracoin") return false;
  const hex = parts[0].startsWith("0x") ? parts[0].slice(2) : parts[0];
  return /^0*1$/.test(hex);
}

export const INFRA_SYMBOLS = new Set([
  "SUPRA",
  "DEXLYNUSDC",
  "CASH",
  "STSUPRA",
  "BCASH",
  "SUPUSDC",
  "SUPETH",
  "ISUPRA",
  "SOLID",
]);
