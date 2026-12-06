import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";

export const ADDRESS_RE = /^0x[0-9a-f]{64}$/;

export function normalizeAddress(value: string) {
  const address = value.trim().toLowerCase();
  if (!ADDRESS_RE.test(address)) throw new Error("That is not a Supra address.");
  return address;
}

export const CALLOUT_WORDS = 500;
export const CALLOUT_CHARS = 8_000;

export function countWords(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function cleanText(value: string, max: number) {
  return value.replace(/\r/g, "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

export function imageDigest(value: string | null) {
  if (!value) return "-";
  return bytesToHex(sha256(new TextEncoder().encode(value)));
}

export type ProfileFields = {
  address: string;
  issued: number;
  name: string;
  bio: string;
  avatar: string | null;
  banner: string | null;
};

export function sessionMessage(input: { address: string; issued: number; nonce: string }) {
  return [
    "CATHEX social v1",
    "action:session",
    `address:${input.address}`,
    `issued:${input.issued}`,
    `nonce:${input.nonce}`,
  ].join("\n");
}

export function profileMessage(input: ProfileFields) {
  return [
    "CATHEX social v1",
    "action:profile",
    `address:${input.address}`,
    `issued:${input.issued}`,
    `name:${input.name}`,
    `bio:${input.bio}`,
    `avatar:${imageDigest(input.avatar)}`,
    `banner:${imageDigest(input.banner)}`,
  ].join("\n");
}

export function postMessage(input: {
  address: string;
  issued: number;
  body: string;
  tokenId: string | null;
  parentId: string | null;
  image: string | null;
  symbol: string | null;
  tokenName: string | null;
  positionSupra: string | null;
}) {
  return [
    "CATHEX social v1",
    "action:post",
    `address:${input.address}`,
    `issued:${input.issued}`,
    `token:${input.tokenId ?? "-"}`,
    `parent:${input.parentId ?? "-"}`,
    `symbol:${input.symbol ?? "-"}`,
    `name:${input.tokenName ?? "-"}`,
    `position:${input.positionSupra ?? "-"}`,
    `image:${imageDigest(input.image)}`,
    `body:${input.body}`,
  ].join("\n");
}

export function repostMessage(input: { address: string; issued: number; calloutId: string; on: boolean }) {
  return [
    "CATHEX social v1",
    "action:repost",
    `address:${input.address}`,
    `issued:${input.issued}`,
    `callout:${input.calloutId}`,
    `on:${input.on ? "1" : "0"}`,
  ].join("\n");
}

export function inboxMessage(input: { address: string; issued: number }) {
  return ["CATHEX social v1", "action:inbox", `address:${input.address}`, `issued:${input.issued}`].join("\n");
}

export function directMessage(input: { address: string; issued: number; to: string; body: string }) {
  return [
    "CATHEX social v1",
    "action:message",
    `address:${input.address}`,
    `issued:${input.issued}`,
    `to:${input.to}`,
    `body:${input.body}`,
  ].join("\n");
}

export function followMessage(input: { address: string; issued: number; target: string; on: boolean }) {
  return [
    "CATHEX social v1",
    "action:follow",
    `address:${input.address}`,
    `issued:${input.issued}`,
    `target:${input.target}`,
    `on:${input.on ? "1" : "0"}`,
  ].join("\n");
}

export function likeMessage(input: { address: string; issued: number; calloutId: string; on: boolean }) {
  return [
    "CATHEX social v1",
    "action:like",
    `address:${input.address}`,
    `issued:${input.issued}`,
    `callout:${input.calloutId}`,
    `on:${input.on ? "1" : "0"}`,
  ].join("\n");
}
