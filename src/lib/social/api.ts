import { createServerFn } from "@tanstack/react-start";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { getSql } from "@/lib/db";
import {
  cleanText,
  countWords,
  CALLOUT_CHARS,
  CALLOUT_WORDS,
  directMessage,
  followMessage,
  inboxMessage,
  likeMessage,
  normalizeAddress,
  postMessage,
  profileMessage,
  repostMessage,
  sessionMessage,
} from "@/lib/social/text";
import { verifySocialSignature } from "@/lib/social/verify";
import { isProfileNft } from "@/lib/nft";
import { GOLD_VERIFIED } from "@/lib/social/verified";

export type PublicCallout = {
  id: string;
  author: string;
  name: string;
  avatar: string | null;
  text: string;
  tokenId: string | null;
  parentId: string | null;
  image: string | null;
  symbol: string | null;
  tokenName: string | null;
  logoUrl: string | null;
  positionSupra: string | null;
  createdAt: number;
  expiresAt: number | null;
  likes: number;
  liked: boolean;
  reposts: number;
  reposted: boolean;
  replies: number;
  views: number;
};

export type PublicPerson = {
  address: string;
  name: string;
  bio: string;
  avatar: string | null;
  followers: number;
  following: number;
};

export type PublicProfile = PublicPerson & { banner: string | null };

export type SocialSnapshot = {
  callouts: PublicCallout[];
  people: PublicPerson[];
  traders: number;
  following: string[];
  followedBy: string[];
  me: PublicProfile | null;
  verified: PublicPerson | null;
};

export type ProfileDetail = {
  profile: PublicProfile;
  callouts: PublicCallout[];
  followers: PublicPerson[];
  following: PublicPerson[];
  youFollow: boolean;
  followsYou: boolean;
};

const AVATAR_MAX = 80_000;
const BANNER_MAX = 220_000;
const POST_IMAGE_MAX = 90_000;
const PROOF_MS = 3 * 60 * 1000;

type Proof = {
  address: string;
  publicKey: string;
  signature: string;
  issued: number;
};

type CalloutRow = {
  id: string;
  author: string;
  body: string;
  token_id: string | null;
  parent_id: string | null;
  image: string | null;
  symbol: string | null;
  token_name: string | null;
  logo_url: string | null;
  position_supra: string | null;
  created_ms: unknown;
  expires_ms: unknown;
  likes: unknown;
  liked?: unknown;
  reposts: unknown;
  reposted?: unknown;
  replies: unknown;
  views: unknown;
  name: string;
  avatar: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function num(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function numOrNull(value: unknown) {
  if (value == null) return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function mapCallout(row: CalloutRow): PublicCallout {
  return {
    id: row.id,
    author: row.author,
    name: row.name,
    avatar: row.avatar,
    text: row.body,
    tokenId: row.token_id,
    parentId: row.parent_id,
    image: row.image,
    symbol: row.symbol,
    tokenName: row.token_name,
    logoUrl: row.logo_url,
    positionSupra: row.position_supra,
    createdAt: num(row.created_ms),
    expiresAt: numOrNull(row.expires_ms),
    likes: num(row.likes),
    liked: num(row.liked) > 0,
    reposts: num(row.reposts),
    reposted: num(row.reposted) > 0,
    replies: num(row.replies),
    views: num(row.views),
  };
}

function mapPerson(row: {
  address: string;
  name: string;
  bio: string;
  avatar: string | null;
  followers: unknown;
  following: unknown;
}): PublicPerson {
  return {
    address: row.address,
    name: row.name,
    bio: row.bio,
    avatar: row.avatar,
    followers: num(row.followers),
    following: num(row.following),
  };
}

function jpeg(value: unknown, max: number, label: string) {
  if (value == null || value === "") return null;
  if (typeof value !== "string") throw new Error(`${label} must be a JPEG.`);
  if (label === "Profile photo" && isProfileNft(value)) return value;
  if (!value.startsWith("data:image/jpeg;base64,")) {
    throw new Error(`${label} must be a JPEG.`);
  }
  if (value.length > max) throw new Error(`${label} is too large to publish.`);
  return value;
}

function readProof(row: Record<string, unknown> | null): Proof {
  if (!row) throw new Error("Missing wallet signature.");
  const address = normalizeAddress(typeof row.address === "string" ? row.address : "");
  const publicKey = typeof row.publicKey === "string" ? row.publicKey.trim().toLowerCase() : "";
  const signature = typeof row.signature === "string" ? row.signature.trim().toLowerCase() : "";
  const issued = typeof row.issued === "number" ? row.issued : Number(row.issued);
  if (!/^0x[0-9a-f]{64}$/.test(publicKey)) throw new Error("StarKey did not return a public key.");
  if (!/^0x[0-9a-f]{128,130}$/.test(signature)) throw new Error("StarKey did not return a signature.");
  if (!Number.isFinite(issued) || Math.abs(Date.now() - issued) > PROOF_MS) {
    throw new Error("That signature expired. Approve it again.");
  }
  return { address, publicKey, signature, issued };
}

async function checkProof(proof: Proof, message: string) {
  await verifySocialSignature(message, proof.publicKey, proof.signature, proof.address);
}

async function consumeProof(proof: Proof) {
  const sql = await getSql();
  await sql`delete from used_proofs where expires_at <= now()`;
  const inserted = await sql<{ sig: string }>`
    insert into used_proofs (sig, expires_at)
    values (${proof.signature}, now() + interval '10 minutes')
    on conflict (sig) do nothing
    returning sig
  `;
  if (!inserted.length) throw new Error("That signature was already used.");
  return sql;
}

type Gate = { session: string | null; proof: Proof | null };

function sessionTokenOf(row: Record<string, unknown> | null) {
  const token = row && typeof row.session === "string" ? row.session.trim().toLowerCase() : "";
  if (!token) return null;
  if (!/^[0-9a-f]{64}$/.test(token)) throw new Error("Wallet session is not valid.");
  return token;
}

function gateOf(row: Record<string, unknown> | null): Gate {
  const session = sessionTokenOf(row);
  if (session) return { session, proof: null };
  return { session: null, proof: readProof(row) };
}

function tokenHash(token: string) {
  return bytesToHex(sha256(new TextEncoder().encode(token)));
}

async function touchSession(token: string) {
  const sql = await getSql();
  const rows = await sql<{ address: string }>`
    update wallet_sessions
    set expires_at = now() + interval '30 days'
    where token_hash = ${tokenHash(token)} and expires_at > now()
    returning address
  `;
  return rows[0]?.address ?? null;
}

async function authorize(gate: Gate, message?: string, consume = true) {
  if (gate.session) {
    const address = await touchSession(gate.session);
    if (!address) throw new Error("Wallet session expired. Connect StarKey again.");
    return address;
  }
  if (!gate.proof || !message) throw new Error("Connect StarKey to continue.");
  await checkProof(gate.proof, message);
  if (consume) await consumeProof(gate.proof);
  return gate.proof.address;
}

const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export const openWalletSession = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const proof = readProof(row);
    const nonce = row && typeof row.nonce === "string" ? row.nonce.trim().toLowerCase() : "";
    if (!/^[0-9a-f]{16,64}$/.test(nonce)) throw new Error("Session challenge is missing.");
    return { proof, nonce };
  })
  .handler(async ({ data }) => {
    await checkProof(data.proof, sessionMessage({ address: data.proof.address, issued: data.proof.issued, nonce: data.nonce }));
    await consumeProof(data.proof);
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const token = bytesToHex(bytes);
    const sql = await getSql();
    await sql`
      insert into wallet_sessions (token_hash, address, expires_at)
      values (${tokenHash(token)}, ${data.proof.address}, now() + interval '30 days')
    `;
    return { token, expiresAt: Date.now() + SESSION_MS };
  });

export const closeWalletSession = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const token = row && typeof row.token === "string" ? row.token.trim().toLowerCase() : "";
    if (!/^[0-9a-f]{64}$/.test(token)) return { token: "" };
    return { token };
  })
  .handler(async ({ data }) => {
    if (!data.token) return { ok: true as const };
    const sql = await getSql();
    await sql`delete from wallet_sessions where token_hash = ${tokenHash(data.token)}`;
    return { ok: true as const };
  });

export type TraderHit = {
  address: string;
  name: string;
  avatar: string | null;
  bio: string;
  followers: number;
  callouts: number;
};

export const searchTraders = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const query = cleanText(row && typeof row.query === "string" ? row.query : "", 80).toLowerCase();
    return { query };
  })
  .handler(async ({ data }): Promise<TraderHit[]> => {
    if (data.query.length < 1) return [];
    const needle = data.query.replace(/[%_\\]/g, "");
    if (!needle) return [];
    const like = `%${needle}%`;
    const prefix = `${needle}%`;
    const sql = await getSql();
    const rows = await sql<{
      address: string;
      name: string;
      bio: string;
      avatar: string | null;
      followers: unknown;
      callouts: unknown;
    }>`
      select p.address, p.name, p.bio, p.avatar,
        (select count(*)::int from follows f where f.followee = p.address) as followers,
        (select count(*)::int from callouts c where c.author = p.address and c.parent_id is null) as callouts
      from profiles p
      where lower(p.name) like ${like} or p.address like ${like}
      order by
        case
          when lower(p.name) = ${needle} or p.address = ${needle} then 0
          when lower(p.name) like ${prefix} or p.address like ${prefix} then 1
          else 2
        end,
        p.created_at desc
      limit 25
    `;
    return rows.map((row) => ({
      address: row.address,
      name: row.name,
      avatar: row.avatar,
      bio: row.bio,
      followers: num(row.followers),
      callouts: num(row.callouts),
    }));
  });

async function purge() {
  const sql = await getSql();
  await sql`delete from callout_likes where callout_id in (select id from callouts where expires_at <= now())`;
  await sql`delete from callouts where expires_at <= now()`;
  await sql`delete from used_proofs where expires_at <= now()`;
  return sql;
}

function viewerOf(input: unknown) {
  const row = asRecord(input);
  const viewer = row && typeof row.viewer === "string" ? row.viewer.trim() : "";
  if (!viewer) return null;
  return normalizeAddress(viewer);
}

export const listSocial = createServerFn({ method: "POST" })
  .validator((input: unknown) => ({ viewer: viewerOf(input) }))
  .handler(async ({ data }): Promise<SocialSnapshot> => {
    const sql = await purge();
    const viewer = data.viewer;
    const callouts = await sql<CalloutRow>`
      select c.id, c.author, c.body, c.token_id, c.parent_id, c.image, c.symbol, c.token_name, c.logo_url, c.position_supra,
        (extract(epoch from c.created_at) * 1000)::bigint as created_ms,
        (extract(epoch from c.expires_at) * 1000)::bigint as expires_ms,
        (select count(*)::int from callout_likes l where l.callout_id = c.id) as likes,
        case when ${viewer}::text is not null and exists (
          select 1 from callout_likes l where l.callout_id = c.id and l.address = ${viewer}
        ) then 1 else 0 end as liked,
        (select count(*)::int from callout_reposts r where r.callout_id = c.id) as reposts,
        case when ${viewer}::text is not null and exists (
          select 1 from callout_reposts r where r.callout_id = c.id and r.address = ${viewer}
        ) then 1 else 0 end as reposted,
        (select count(*)::int from callouts child where child.parent_id = c.id) as replies,
        c.views,
        p.name, p.avatar
      from callouts c
      join profiles p on p.address = c.author
      order by c.created_at desc
      limit 80
    `;
    const people = await sql<{
      address: string;
      name: string;
      bio: string;
      avatar: string | null;
      followers: unknown;
      following: unknown;
    }>`
      select p.address, p.name, p.bio, p.avatar,
        (select count(*)::int from follows f where f.followee = p.address) as followers,
        (select count(*)::int from follows f where f.follower = p.address) as following
      from profiles p
      order by p.created_at desc
      limit 80
    `;
    const counted = await sql<{ traders: unknown }>`select count(*)::int as traders from profiles`;
    const verifiedRows = await sql<{
      address: string;
      name: string;
      bio: string;
      avatar: string | null;
      followers: unknown;
      following: unknown;
    }>`
      select p.address, p.name, p.bio, p.avatar,
        (select count(*)::int from follows f where f.followee = p.address) as followers,
        (select count(*)::int from follows f where f.follower = p.address) as following
      from profiles p
      where p.address = ${GOLD_VERIFIED}
      limit 1
    `;
    const following = viewer
      ? await sql<{ followee: string }>`select followee from follows where follower = ${viewer}`
      : [];
    const followedBy = viewer
      ? await sql<{ follower: string }>`select follower from follows where followee = ${viewer}`
      : [];
    const meRows = viewer
      ? await sql<{
          address: string;
          name: string;
          bio: string;
          avatar: string | null;
          banner: string | null;
          followers: unknown;
          following: unknown;
        }>`
          select address, name, bio, avatar, banner,
            (select count(*)::int from follows f where f.followee = profiles.address) as followers,
            (select count(*)::int from follows f where f.follower = profiles.address) as following
          from profiles where address = ${viewer}
        `
      : [];
    const me = meRows[0];
    return {
      callouts: callouts.map(mapCallout),
      people: people.map(mapPerson),
      traders: num(counted[0]?.traders),
      following: following.map((row) => row.followee),
      followedBy: followedBy.map((row) => row.follower),
      me: me ? { ...mapPerson(me), banner: me.banner } : null,
      verified: verifiedRows[0] ? mapPerson(verifiedRows[0]) : null,
    };
  });

export const getProfile = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    return {
      address: normalizeAddress(row && typeof row.address === "string" ? row.address : ""),
      viewer: viewerOf(input),
    };
  })
  .handler(async ({ data }): Promise<ProfileDetail | null> => {
    const sql = await purge();
    const profile = (
      await sql<{
        address: string;
        name: string;
        bio: string;
        avatar: string | null;
        banner: string | null;
        followers: unknown;
        following: unknown;
      }>`
        select address, name, bio, avatar, banner,
          (select count(*)::int from follows f where f.followee = profiles.address) as followers,
          (select count(*)::int from follows f where f.follower = profiles.address) as following
        from profiles where address = ${data.address}
      `
    )[0];
    if (!profile) return null;
    const viewer = data.viewer;
    const callouts = await sql<CalloutRow>`
      select c.id, c.author, c.body, c.token_id, c.parent_id, c.image, c.symbol, c.token_name, c.logo_url, c.position_supra,
        (extract(epoch from c.created_at) * 1000)::bigint as created_ms,
        (extract(epoch from c.expires_at) * 1000)::bigint as expires_ms,
        (select count(*)::int from callout_likes l where l.callout_id = c.id) as likes,
        case when ${viewer}::text is not null and exists (
          select 1 from callout_likes l where l.callout_id = c.id and l.address = ${viewer}
        ) then 1 else 0 end as liked,
        (select count(*)::int from callout_reposts r where r.callout_id = c.id) as reposts,
        case when ${viewer}::text is not null and exists (
          select 1 from callout_reposts r where r.callout_id = c.id and r.address = ${viewer}
        ) then 1 else 0 end as reposted,
        (select count(*)::int from callouts child where child.parent_id = c.id) as replies,
        c.views,
        p.name, p.avatar
      from callouts c
      join profiles p on p.address = c.author
      where c.author = ${data.address}
      order by c.created_at desc
      limit 40
    `;
    const followers = await sql<{
      address: string;
      name: string;
      bio: string;
      avatar: string | null;
      followers: unknown;
      following: unknown;
    }>`
      select p.address, p.name, p.bio, p.avatar,
        (select count(*)::int from follows f where f.followee = p.address) as followers,
        (select count(*)::int from follows f where f.follower = p.address) as following
      from follows edge
      join profiles p on p.address = edge.follower
      where edge.followee = ${data.address}
      order by edge.created_at desc
      limit 40
    `;
    const following = await sql<{
      address: string;
      name: string;
      bio: string;
      avatar: string | null;
      followers: unknown;
      following: unknown;
    }>`
      select p.address, p.name, p.bio, p.avatar,
        (select count(*)::int from follows f where f.followee = p.address) as followers,
        (select count(*)::int from follows f where f.follower = p.address) as following
      from follows edge
      join profiles p on p.address = edge.followee
      where edge.follower = ${data.address}
      order by edge.created_at desc
      limit 40
    `;
    const youFollow = viewer
      ? await sql`select 1 as ok from follows where follower = ${viewer} and followee = ${data.address}`
      : [];
    const followsYou = viewer
      ? await sql`select 1 as ok from follows where follower = ${data.address} and followee = ${viewer}`
      : [];
    return {
      profile: { ...mapPerson(profile), banner: profile.banner },
      callouts: callouts.map(mapCallout),
      followers: followers.map(mapPerson),
      following: following.map(mapPerson),
      youFollow: youFollow.length > 0,
      followsYou: followsYou.length > 0,
    };
  });

function readProfileFields(row: Record<string, unknown>) {
  return {
    name: cleanText(typeof row.name === "string" ? row.name : "", 32),
    bio: cleanText(typeof row.bio === "string" ? row.bio : "", 160),
    avatar: jpeg(row.avatar, AVATAR_MAX, "Profile photo"),
    banner: jpeg(row.banner, BANNER_MAX, "Banner"),
  };
}

export const saveProfile = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    if (!row) throw new Error("Missing profile.");
    return { gate: gateOf(row), ...readProfileFields(row) };
  })
  .handler(async ({ data }) => {
    const sql = await getSql();
    const address = await authorize(
      data.gate,
      data.gate.proof
        ? profileMessage({
            address: data.gate.proof.address,
            issued: data.gate.proof.issued,
            name: data.name,
            bio: data.bio,
            avatar: data.avatar,
            banner: data.banner,
          })
        : undefined,
    );
    if (data.name) {
      const taken = await sql<{ address: string }>`
        select address from profiles
        where lower(name) = lower(${data.name}) and address <> ${address}
        limit 1
      `;
      if (taken.length) throw new Error("This username is already taken. Please choose another one.");
    }
    try {
      await sql`
        insert into profiles (address, name, bio, avatar, banner)
        values (${address}, ${data.name}, ${data.bio}, ${data.avatar}, ${data.banner})
        on conflict (address) do update set
          name = excluded.name,
          bio = excluded.bio,
          avatar = excluded.avatar,
          banner = excluded.banner,
          updated_at = now()
      `;
    } catch (error) {
      if (isTaken(error)) throw new Error("This username is already taken. Please choose another one.");
      throw error;
    }
    return { ok: true as const };
  });

export const publishCallout = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const gate = gateOf(row);
    const rawBody = row && typeof row.body === "string" ? row.body : "";
    if (countWords(rawBody) > CALLOUT_WORDS) throw new Error(`Callouts can be up to ${CALLOUT_WORDS} words.`);
    const body = cleanText(rawBody, CALLOUT_CHARS);
    if (body.length < 2) throw new Error("Callouts need at least 2 characters.");
    const tokenRaw = row && typeof row.tokenId === "string" ? row.tokenId.trim() : "";
    const tokenId = tokenRaw ? tokenRaw.slice(0, 180) : null;
    const parentRaw = row && typeof row.parentId === "string" ? row.parentId.trim() : "";
    const parentId = parentRaw && /^[0-9a-f-]{36}$/i.test(parentRaw) ? parentRaw : null;
    const symbol = cleanText(row && typeof row.symbol === "string" ? row.symbol : "", 16) || null;
    const tokenName = cleanText(row && typeof row.tokenName === "string" ? row.tokenName : "", 48) || null;
    const logoRaw = row && typeof row.logoUrl === "string" ? row.logoUrl.trim() : "";
    const logoUrl = /^https:\/\/[^\s]{8,300}$/.test(logoRaw) ? logoRaw : null;
    const positionRaw = row && typeof row.positionSupra === "string" ? row.positionSupra.trim() : "";
    const positionSupra = /^\d+(\.\d{1,6})?$/.test(positionRaw) ? positionRaw : null;
    const image = jpeg(row?.image, POST_IMAGE_MAX, "Attachment");
    return { gate, body, tokenId, parentId, symbol, tokenName, logoUrl, positionSupra, image };
  })
  .handler(async ({ data }) => {
    const sql = await purge();
    const address = await authorize(
      data.gate,
      data.gate.proof
        ? postMessage({
            address: data.gate.proof.address,
            issued: data.gate.proof.issued,
            body: data.body,
            tokenId: data.tokenId,
            parentId: data.parentId,
            image: data.image,
            symbol: data.symbol,
            tokenName: data.tokenName,
            positionSupra: data.positionSupra,
          })
        : undefined,
    );
    const known = await sql`select 1 as ok from profiles where address = ${address}`;
    if (!known.length) throw new Error("Connect once so CATHEX can publish your profile.");
    if (data.parentId) {
      const parent = await sql`select 1 as ok from callouts where id = ${data.parentId}`;
      if (!parent.length) throw new Error("That callout is gone.");
    }
    const recent = await sql<{ created_ms: unknown }>`
      select (extract(epoch from created_at) * 1000)::bigint as created_ms
      from callouts where author = ${address}
      order by created_at desc limit 1
    `;
    if (recent[0] && Date.now() - num(recent[0].created_ms) < 15_000) {
      throw new Error("Wait 15 seconds between posts.");
    }
    const id = crypto.randomUUID();
    await sql`
      insert into callouts (id, author, body, token_id, parent_id, image, symbol, token_name, logo_url, position_supra, expires_at)
      values (
        ${id}, ${address}, ${data.body}, ${data.tokenId}, ${data.parentId}, ${data.image},
        ${data.symbol}, ${data.tokenName}, ${data.logoUrl}, ${data.positionSupra}, null
      )
    `;
    return { id };
  });

export const deleteCallout = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const gate = gateOf(row);
    const calloutId = row && typeof row.calloutId === "string" ? row.calloutId.trim() : "";
    if (!/^[0-9a-f-]{36}$/i.test(calloutId)) throw new Error("That callout is missing.");
    return { gate, calloutId };
  })
  .handler(async ({ data }) => {
    const sql = await getSql();
    const address = (await authorize(data.gate)).toLowerCase();
    const gone = await sql<{ id: string }>`
      delete from callouts
      where id = ${data.calloutId} and lower(author) = ${address}
      returning id
    `;
    if (!gone.length) throw new Error("You can only delete your own callout.");
    return { ok: true as const };
  });

export const setFollow = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const gate = gateOf(row);
    const target = normalizeAddress(row && typeof row.target === "string" ? row.target : "");
    const on = row?.on === true;
    return { gate, target, on };
  })
  .handler(async ({ data }) => {
    const sql = await getSql();
    const address = await authorize(
      data.gate,
      data.gate.proof
        ? followMessage({ address: data.gate.proof.address, issued: data.gate.proof.issued, target: data.target, on: data.on })
        : undefined,
    );
    if (data.target === address) throw new Error("You cannot follow your own wallet.");
    const profiles = await sql<{ address: string }>`
      select address from profiles where address in (${address}, ${data.target})
    `;
    if (profiles.length < 2) throw new Error("That wallet has not joined CATHEX yet.");
    if (data.on) {
      const inserted = await sql<{ follower: string }>`
        insert into follows (follower, followee)
        values (${address}, ${data.target})
        on conflict do nothing
        returning follower
      `;
      if (inserted.length) {
        await sql`
          insert into notifications (id, recipient, kind, actor, ref)
          values (${crypto.randomUUID()}, ${data.target}, 'follow', ${address}, ${address})
        `;
      }
    } else {
      await sql`delete from follows where follower = ${address} and followee = ${data.target}`;
    }
    return { ok: true as const };
  });

export const setLike = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const gate = gateOf(row);
    const calloutId = row && typeof row.calloutId === "string" ? row.calloutId.trim() : "";
    if (!/^[0-9a-f-]{36}$/i.test(calloutId)) throw new Error("That callout is missing.");
    return { gate, calloutId, on: row?.on === true };
  })
  .handler(async ({ data }) => {
    const sql = await purge();
    const address = await authorize(
      data.gate,
      data.gate.proof
        ? likeMessage({
            address: data.gate.proof.address,
            issued: data.gate.proof.issued,
            calloutId: data.calloutId,
            on: data.on,
          })
        : undefined,
    );
    const known = await sql`select 1 as ok from profiles where address = ${address}`;
    if (!known.length) throw new Error("Connect once so CATHEX can publish your profile.");
    const post = await sql`select 1 as ok from callouts where id = ${data.calloutId}`;
    if (!post.length) throw new Error("That callout is gone.");
    if (data.on) {
      await sql`
        insert into callout_likes (callout_id, address)
        values (${data.calloutId}, ${address})
        on conflict do nothing
      `;
    } else {
      await sql`delete from callout_likes where callout_id = ${data.calloutId} and address = ${address}`;
    }
    return { ok: true as const };
  });

export const setRepost = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const gate = gateOf(row);
    const calloutId = row && typeof row.calloutId === "string" ? row.calloutId.trim() : "";
    if (!/^[0-9a-f-]{36}$/i.test(calloutId)) throw new Error("That callout is missing.");
    return { gate, calloutId, on: row?.on === true };
  })
  .handler(async ({ data }) => {
    const sql = await getSql();
    const address = await authorize(
      data.gate,
      data.gate.proof
        ? repostMessage({
            address: data.gate.proof.address,
            issued: data.gate.proof.issued,
            calloutId: data.calloutId,
            on: data.on,
          })
        : undefined,
    );
    const known = await sql`select 1 as ok from profiles where address = ${address}`;
    if (!known.length) throw new Error("Connect once so CATHEX can publish your profile.");
    const post = await sql`select 1 as ok from callouts where id = ${data.calloutId}`;
    if (!post.length) throw new Error("That callout is gone.");
    if (data.on) {
      await sql`
        insert into callout_reposts (callout_id, address)
        values (${data.calloutId}, ${address})
        on conflict do nothing
      `;
    } else {
      await sql`delete from callout_reposts where callout_id = ${data.calloutId} and address = ${address}`;
    }
    return { ok: true as const };
  });

export const recordViews = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const raw = Array.isArray(row?.ids) ? row.ids : [];
    const ids: string[] = [];
    for (const item of raw) {
      if (typeof item !== "string") continue;
      const id = item.trim();
      if (!/^[0-9a-f-]{36}$/i.test(id) || ids.includes(id)) continue;
      ids.push(id);
      if (ids.length >= 12) break;
    }
    return { ids };
  })
  .handler(async ({ data }) => {
    if (!data.ids.length) return { ok: true as const };
    const sql = await getSql();
    for (const id of data.ids) {
      await sql`update callouts set views = views + 1 where id = ${id} and views < 1000000`;
    }
    return { ok: true as const };
  });

function isTaken(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? String((error as { code: unknown }).code) : "";
  const message = error instanceof Error ? error.message : "";
  return code === "23505" || /duplicate key|profiles_name_lower/i.test(message);
}

export const checkUsername = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const name = cleanText(row && typeof row.name === "string" ? row.name : "", 32);
    const raw = row && typeof row.address === "string" ? row.address.trim() : "";
    const address = /^0x[0-9a-fA-F]{64}$/.test(raw) ? raw.toLowerCase() : null;
    return { name, address };
  })
  .handler(async ({ data }) => {
    if (!data.name) return { available: true as const };
    const sql = await getSql();
    const rows = await sql<{ address: string }>`
      select address from profiles where lower(name) = lower(${data.name}) limit 1
    `;
    const owner = rows[0]?.address ?? null;
    return { available: !owner || owner === data.address };
  });

export type NoticeItem = {
  id: string;
  kind: "follow" | "message" | "announce";
  actor: string | null;
  name: string | null;
  avatar: string | null;
  text: string;
  createdAt: number;
  unread: boolean;
};

export const unreadCount = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    return { address: normalizeAddress(row && typeof row.address === "string" ? row.address : "") };
  })
  .handler(async ({ data }) => {
    const sql = await getSql();
    const notes = await sql<{ n: unknown }>`
      select count(*)::int as n from notifications where recipient = ${data.address} and read_at is null
    `;
    const news = await sql<{ n: unknown }>`
      select count(*)::int as n from announcements a
      where not exists (
        select 1 from announcement_reads r where r.announcement_id = a.id and r.address = ${data.address}
      )
    `;
    return { count: num(notes[0]?.n) + num(news[0]?.n) };
  });

export const listNotifications = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    return { gate: gateOf(row) };
  })
  .handler(async ({ data }): Promise<NoticeItem[]> => {
    const sql = await getSql();
    const me = await authorize(
      data.gate,
      data.gate.proof ? inboxMessage({ address: data.gate.proof.address, issued: data.gate.proof.issued }) : undefined,
      false,
    );
    const notes = await sql<{
      id: string;
      kind: string;
      actor: string;
      ref: string | null;
      created_ms: unknown;
      unread: unknown;
      name: string | null;
      avatar: string | null;
      body: string | null;
    }>`
      select n.id, n.kind, n.actor, n.ref,
        (extract(epoch from n.created_at) * 1000)::bigint as created_ms,
        case when n.read_at is null then 1 else 0 end as unread,
        p.name, p.avatar, m.body
      from notifications n
      left join profiles p on p.address = n.actor
      left join messages m on m.id = n.ref and n.kind = 'message'
      where n.recipient = ${me}
      order by n.created_at desc
      limit 40
    `;
    const news = await sql<{ id: string; title: string; body: string; created_ms: unknown; unread: unknown }>`
      select a.id, a.title, a.body,
        (extract(epoch from a.created_at) * 1000)::bigint as created_ms,
        case when r.address is null then 1 else 0 end as unread
      from announcements a
      left join announcement_reads r on r.announcement_id = a.id and r.address = ${me}
      order by a.created_at desc
    `;
    await sql`update notifications set read_at = now() where recipient = ${me} and read_at is null`;
    for (const item of news) {
      if (num(item.unread) > 0) {
        await sql`
          insert into announcement_reads (announcement_id, address)
          values (${item.id}, ${me})
          on conflict do nothing
        `;
      }
    }
    const items: NoticeItem[] = news.map((item) => ({
      id: item.id,
      kind: "announce" as const,
      actor: null,
      name: item.title,
      avatar: null,
      text: item.body,
      createdAt: num(item.created_ms),
      unread: num(item.unread) > 0,
    }));
    for (const row of notes) {
      const kind = row.kind === "message" ? "message" : "follow";
      items.push({
        id: row.id,
        kind,
        actor: row.actor,
        name: row.name,
        avatar: row.avatar,
        text: kind === "message" ? row.body || "sent you a message" : "started following you",
        createdAt: num(row.created_ms),
        unread: num(row.unread) > 0,
      });
    }
    items.sort((a, b) => b.createdAt - a.createdAt);
    return items;
  });

export type DirectNote = {
  id: string;
  sender: string;
  body: string;
  createdAt: number;
  mine: boolean;
};

export const listMessages = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const gate = gateOf(row);
    const peer = normalizeAddress(row && typeof row.peer === "string" ? row.peer : "");
    return { gate, peer };
  })
  .handler(async ({ data }) => {
    const sql = await getSql();
    const me = await authorize(
      data.gate,
      data.gate.proof ? inboxMessage({ address: data.gate.proof.address, issued: data.gate.proof.issued }) : undefined,
      false,
    );
    if (data.peer === me) throw new Error("That is your own wallet.");
    const rows = await sql<{ id: string; sender: string; body: string; created_ms: unknown }>`
      select id, sender, body, (extract(epoch from created_at) * 1000)::bigint as created_ms
      from messages
      where (sender = ${me} and recipient = ${data.peer})
         or (sender = ${data.peer} and recipient = ${me})
      order by created_at asc
      limit 80
    `;
    await sql`
      update notifications set read_at = now()
      where recipient = ${me} and actor = ${data.peer} and kind = 'message' and read_at is null
    `;
    return {
      messages: rows.map((row) => ({
        id: row.id,
        sender: row.sender,
        body: row.body,
        createdAt: num(row.created_ms),
        mine: row.sender === me,
      })),
    };
  });

export const sendMessage = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const row = asRecord(input);
    const gate = gateOf(row);
    const peer = normalizeAddress(row && typeof row.to === "string" ? row.to : "");
    const body = cleanText(row && typeof row.body === "string" ? row.body : "", 500);
    if (body.length < 1) throw new Error("Write a message first.");
    return { gate, peer, body };
  })
  .handler(async ({ data }) => {
    const sql = await getSql();
    const address = await authorize(
      data.gate,
      data.gate.proof
        ? directMessage({ address: data.gate.proof.address, issued: data.gate.proof.issued, to: data.peer, body: data.body })
        : undefined,
    );
    if (data.peer === address) throw new Error("You cannot message your own wallet.");
    const profiles = await sql<{ address: string }>`
      select address from profiles where address in (${address}, ${data.peer})
    `;
    if (profiles.length < 2) throw new Error("That wallet has not joined CATHEX yet.");
    const recent = await sql<{ created_ms: unknown }>`
      select (extract(epoch from created_at) * 1000)::bigint as created_ms
      from messages where sender = ${address}
      order by created_at desc limit 1
    `;
    if (recent[0] && Date.now() - num(recent[0].created_ms) < 3_000) {
      throw new Error("Wait a moment before the next message.");
    }
    const id = crypto.randomUUID();
    await sql`
      insert into messages (id, sender, recipient, body)
      values (${id}, ${address}, ${data.peer}, ${data.body})
    `;
    await sql`
      insert into notifications (id, recipient, kind, actor, ref)
      values (${crypto.randomUUID()}, ${data.peer}, 'message', ${address}, ${id})
    `;
    return { id };
  });

