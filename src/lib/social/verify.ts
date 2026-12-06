import { sha3_256 } from "@noble/hashes/sha3.js";
import { bytesToHex } from "@noble/hashes/utils.js";

type NaclSign = {
  sign: {
    detached: {
      verify: (message: Uint8Array, signature: Uint8Array, publicKey: Uint8Array) => boolean;
    };
  };
};

function hexToBytes(hex: string) {
  const raw = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (!/^[0-9a-fA-F]*$/.test(raw) || raw.length % 2 !== 0) throw new Error("Signature hex is not valid.");
  const out = new Uint8Array(raw.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = Number.parseInt(raw.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function addressFromPublicKey(publicKey: Uint8Array) {
  if (publicKey.length !== 32) throw new Error("StarKey public key must be 32 bytes.");
  const preimage = new Uint8Array(33);
  preimage.set(publicKey);
  preimage[32] = 0;
  return `0x${bytesToHex(sha3_256(preimage))}`;
}

async function naclSign() {
  const mod = (await import("tweetnacl")) as unknown as NaclSign & { default?: NaclSign };
  return mod.default ?? mod;
}

/** Prove the StarKey signature matches this action and this Supra address. */
export async function verifySocialSignature(message: string, publicKeyHex: string, signatureHex: string, address: string) {
  const publicKey = hexToBytes(publicKeyHex);
  let signature = hexToBytes(signatureHex);
  if (signature.length === 65) signature = signature.slice(0, 64);
  if (signature.length !== 64) throw new Error("StarKey returned a signature CATHEX cannot check.");
  const derived = addressFromPublicKey(publicKey);
  if (derived !== address) {
    throw new Error("This signature's key does not match that Supra address.");
  }
  const utf8 = new TextEncoder().encode(message);
  const passedToWallet = new TextEncoder().encode(`0x${bytesToHex(utf8)}`);
  const nacl = await naclSign();
  const ok =
    nacl.sign.detached.verify(utf8, signature, publicKey) ||
    nacl.sign.detached.verify(passedToWallet, signature, publicKey);
  if (!ok) throw new Error("StarKey signature did not match this action.");
}
