export type ListedToken = {
  tokenId: string;
  symbol: string;
  name: string;
  kind: string;
  coinType: string | null;
  faMetadata: string | null;
  decimals: number;
  holderCount: number;
  walletHolderCount: number;
  listing: string;
  logoUrl: string | null;
  venue: "atmos" | "index" | "both" | "dexlyn";
  spotSupra: string | null;
};

export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

export type ResearchProbe = {
  address: string;
  sequence: string | null;
  moduleCount: number | null;
  resourceTypes: string[];
  error: string | null;
  verdict: string;
};

export type Bootstrap = {
  fetchedAt: string;
  chainId: number | null;
  gasMedian: number | null;
  rpcError: string | null;
  marketError: string | null;
  tokens: ListedToken[];
  research: ResearchProbe;
};

export type CoinBalance = {
  coinType: string;
  raw: string;
  frozen: boolean;
};

export type AtmosProfile = {
  username: string | null;
  level: string | null;
  xp: string | null;
  streak: string | null;
  followers: string | null;
  following: string | null;
  activeDays: string | null;
  missionsCompleted: string | null;
  season: string | null;
};

export type WalletRead = {
  ok: boolean;
  address: string;
  sequence: string | null;
  coins: CoinBalance[];
  atmos: AtmosProfile | null;
  error: string | null;
};

export type MarketView =
  | "held"
  | "verified"
  | "unreviewed"
  | "all"
  | "gainers"
  | "losers"
  | "volume";
