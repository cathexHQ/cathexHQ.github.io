import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { addressFromPublicKey, verifySocialSignature } from "./verify.ts";

const require = createRequire(import.meta.url);
const nacl = require("tweetnacl") as {
  sign: {
    keyPair: () => { publicKey: Uint8Array; secretKey: Uint8Array };
    detached: (message: Uint8Array, secretKey: Uint8Array) => Uint8Array;
  };
};

test("ed25519 signature binds the derived Supra address", async () => {
  const pair = nacl.sign.keyPair();
  const address = addressFromPublicKey(pair.publicKey);
  const message = "CATHEX social v1\naction:profile\nhello";
  const signature = nacl.sign.detached(new TextEncoder().encode(message), pair.secretKey);
  const publicKey = `0x${Buffer.from(pair.publicKey).toString("hex")}`;
  const sig = `0x${Buffer.from(signature).toString("hex")}`;
  await verifySocialSignature(message, publicKey, sig, address);
  await assert.rejects(() => verifySocialSignature(message, publicKey, sig, `0x${"11".repeat(32)}`));
  await assert.rejects(() => verifySocialSignature(`${message}\n`, publicKey, sig, address));
});
