import assert from "node:assert/strict";
import test from "node:test";
import { isNativeCoin, supraMainnet } from "./contracts.ts";
import { readSupraUsd } from "./usd.ts";

const OFFICIAL =
  "0x0000000000000000000000000000000000000000000000000000000000000001::supra_coin::SupraCoin";

test("native coin is the official SupraCoin, including the short RPC form", () => {
  assert.equal(supraMainnet.native.coinType, OFFICIAL);
  assert.equal(isNativeCoin(OFFICIAL), true);
  assert.equal(isNativeCoin("0x1::supra_coin::SupraCoin"), true);
  assert.equal(isNativeCoin("0x01::supra_coin::SupraCoin"), true);
  assert.equal(isNativeCoin("0x1::supra_coin::Other"), false);
  assert.equal(isNativeCoin("0x2::supra_coin::SupraCoin"), false);
});

test("live SUPRA/USD quote is a real market price", async () => {
  const usd = await readSupraUsd();
  assert.equal(typeof usd, "number");
  assert.ok(usd != null && usd > 0 && usd < 1, `unexpected SUPRA price ${usd}`);
  const position = 967.222535 * usd;
  assert.ok(position > 0.01 && position < 5, `967 SUPRA became $${position}`);
});
