import assert from "node:assert/strict";
import test from "node:test";
import { markPortfolio, moveOf, pointsFromCoinGecko, pointsFromLlama, pointsFromPaprika, tidyPoints } from "./history.ts";
import { holdingsOf, portfolioSupra } from "./portfolio.ts";
import { supraMainnet } from "./contracts.ts";

test("history parsers keep only real positive SUPRA prices", () => {
  const llama = pointsFromLlama({
    coins: { "coingecko:supra": { prices: [{ timestamp: 1700000000, price: 0.00012 }, { timestamp: 1, price: 50 }] } },
  });
  assert.equal(llama.length, 1);
  assert.equal(llama[0]?.t, 1700000000_000);
  const gecko = pointsFromCoinGecko({ prices: [[1700000000000, 0.0002], [1700000001000, 0]] });
  assert.equal(gecko.length, 1);
  const paprika = pointsFromPaprika([{ timestamp: "2026-11-19T00:00:00Z", price: 0.000129 }]);
  assert.equal(paprika.length, 1);
  assert.equal(tidyPoints([...llama, ...llama], 10).length, 1);
});

test("portfolio sums priced coins and scales the SUPRA chart", () => {
  const rows = holdingsOf(
    [
      { coinType: supraMainnet.native.coinType, raw: "752618913000", frozen: false },
      { coinType: "0xabc::LEO::LEO", raw: "2000000", frozen: false },
      { coinType: "0xabc::NOPE::NOPE", raw: "1000000", frozen: false },
    ],
    [
      {
        tokenId: "leo",
        symbol: "LEO",
        name: "Leo",
        kind: "coin",
        coinType: "0xabc::LEO::LEO",
        faMetadata: null,
        decimals: 6,
        holderCount: 1,
        walletHolderCount: 1,
        listing: "verified",
        logoUrl: null,
        venue: "index",
        spotSupra: "0.5",
      },
      {
        tokenId: "nope",
        symbol: "NOPE",
        name: "Nope",
        kind: "coin",
        coinType: "0xabc::NOPE::NOPE",
        faMetadata: null,
        decimals: 6,
        holderCount: 1,
        walletHolderCount: 1,
        listing: "unknown",
        logoUrl: null,
        venue: "index",
        spotSupra: null,
      },
    ],
    true,
  );
  const summary = portfolioSupra(rows);
  assert.ok(Math.abs(summary.total - (7526.18913 + 1)) < 1e-6);
  assert.equal(summary.priced, 2);
  assert.equal(summary.unpriced, 1);
  const series = markPortfolio(summary.total, [
    { t: 1, usd: 0.0001 },
    { t: 2, usd: 0.00012 },
  ], 0.00013, 3);
  assert.equal(series.length, 3);
  assert.ok(Math.abs(series[2]!.usd - summary.total * 0.00013) < 1e-8);
  const move = moveOf(series);
  assert.ok(move && move.usd > 0 && move.pct > 0);
  assert.equal(markPortfolio(0, [{ t: 1, usd: 0.1 }, { t: 2, usd: 0.2 }], 0.1).length, 0);
});
