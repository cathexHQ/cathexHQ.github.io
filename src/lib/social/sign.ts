import { cleanText, type ProfileFields } from "@/lib/social/text";

export type SignedProof = {
  address: string;
  publicKey: string;
  signature: string;
  issued: number;
};

function hexOf(bytes: Uint8Array) {
  let out = "";
  for (const byte of bytes) out += byte.toString(16).padStart(2, "0");
  return out;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function pickString(value: unknown, keys: string[]): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = pickString(item, keys);
      if (found) return found;
    }
  }
  const row = asRecord(value);
  if (!row) return null;
  for (const key of keys) {
    const direct = row[key];
    if (typeof direct === "string" && direct.trim()) return direct.trim();
  }
  for (const nested of Object.values(row)) {
    if (!nested || typeof nested !== "object") continue;
    const found = pickString(nested, keys);
    if (found) return found;
  }
  return null;
}

export async function signSocialMessage(message: string, issued: number, expected: string): Promise<SignedProof> {
  const supra = window.starkey?.supra as { signMessage?: (args: { message: string }) => Promise<unknown> } | undefined;
  if (!supra?.signMessage) {
    throw new Error(
      window.self !== window.top
        ? "StarKey cannot sign inside this preview. Open CATHEX in a browser tab and connect there."
        : "This StarKey build cannot sign a profile message. Update StarKey, then connect again.",
    );
  }
  const hex = `0x${hexOf(new TextEncoder().encode(message))}`;
  let response: unknown;
  try {
    response = await supra.signMessage({ message: hex });
  } catch (err) {
    const text = err instanceof Error ? err.message : "";
    throw new Error(text && text !== "undefined" ? text : "StarKey declined the signature.");
  }
  const found = pickString(response, ["address", "account"]);
  const address = (found ?? expected).toLowerCase();
  const publicKey = pickString(response, ["publicKey", "public_key"]);
  const signature = pickString(response, ["signature", "sig"]);
  if (!publicKey || !signature) throw new Error("StarKey did not return a signature.");
  return { address: address.toLowerCase(), publicKey, signature, issued };
}

export function fieldsOf(
  address: string,
  look: { name: string; bio: string; avatar: string | null; banner: string | null },
  issued: number,
): ProfileFields {
  return {
    address: address.toLowerCase(),
    issued,
    name: cleanText(look.name, 32),
    bio: cleanText(look.bio, 160),
    avatar: look.avatar,
    banner: look.banner,
  };
}
