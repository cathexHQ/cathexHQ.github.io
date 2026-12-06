import { closeWalletSession, openWalletSession } from "@/lib/social/api";
import { signSocialMessage } from "@/lib/social/sign";
import { sessionMessage } from "@/lib/social/text";

const KEY = "cathex.wallet-session";

type Bag = { address: string; token: string; exp: number };

function readBag(): Bag | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "") as Partial<Bag>;
    if (typeof parsed.token !== "string" || !/^[0-9a-f]{64}$/.test(parsed.token)) return null;
    if (typeof parsed.address !== "string" || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Date.now()) return null;
    return { address: parsed.address, token: parsed.token, exp: parsed.exp };
  } catch {
    return null;
  }
}

function nonceOf() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

let inflight: Promise<string> | null = null;
let inflightFor = "";

/** One StarKey signature opens a session. Later social actions reuse it. */
export async function ensureSession(address: string) {
  const want = address.toLowerCase();
  const bag = readBag();
  if (bag && bag.address === want) return bag.token;
  if (inflight && inflightFor === want) return inflight;
  inflightFor = want;
  inflight = mint(want).finally(() => {
    inflight = null;
  });
  return inflight;
}

async function mint(address: string) {
  const issued = Date.now();
  const nonce = nonceOf();
  const proof = await signSocialMessage(sessionMessage({ address, issued, nonce }), issued, address);
  if (proof.address !== address) throw new Error("StarKey signed a different wallet than the one connected.");
  const opened = await openWalletSession({
    data: {
      address: proof.address,
      publicKey: proof.publicKey,
      signature: proof.signature,
      issued,
      nonce,
    },
  });
  const bag: Bag = { address: proof.address, token: opened.token, exp: opened.expiresAt };
  localStorage.setItem(KEY, JSON.stringify(bag));
  return opened.token;
}

export async function withSession<T>(address: string, run: (token: string) => Promise<T>) {
  try {
    return await run(await ensureSession(address));
  } catch (err) {
    const text = err instanceof Error ? err.message : "";
    if (!/session expired/i.test(text)) throw err;
    localStorage.removeItem(KEY);
    return run(await ensureSession(address));
  }
}

export async function dropSession() {
  const bag = readBag();
  localStorage.removeItem(KEY);
  if (!bag) return;
  try {
    await closeWalletSession({ data: { token: bag.token } });
  } catch {
    /* local logout still stands */
  }
}
