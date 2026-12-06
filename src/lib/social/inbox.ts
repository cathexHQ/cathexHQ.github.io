import { signSocialMessage, type SignedProof } from "@/lib/social/sign";
import { inboxMessage } from "@/lib/social/text";

let cache: { address: string; proof: SignedProof; exp: number } | null = null;

/** One StarKey approval opens notices and chats for a few minutes. Reads do not spend the signature. */
export async function inboxProof(address: string) {
  const now = Date.now();
  if (cache && cache.address === address.toLowerCase() && cache.exp > now + 8_000) return cache.proof;
  const issued = Date.now();
  const proof = await signSocialMessage(inboxMessage({ address: address.toLowerCase(), issued }), issued, address);
  cache = { address: proof.address, proof, exp: issued + 150_000 };
  return proof;
}
