/**
 * Core-only token validation. This is the gate the project directive
 * requires: "only display Core Chain meme coins... never mix tokens,
 * liquidity, prices, or transactions from other networks." Every token
 * CATHEX V2 shows, trades, or stores must pass `assertCoreToken` (or at
 * least `isCoreToken`) — including ones that come back from a trusted
 * API, since an API can still return a cross-chain duplicate or a bad
 * row.
 */

import { isSupportedChainId } from '../blockchain/core-chain';
import type { CoreTokenRef } from './types';

const EVM_ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

export type TokenRejectionReason =
  | 'unsupported-chain'
  | 'malformed-address'
  | 'empty-symbol'
  | 'invalid-decimals';

export interface TokenValidationResult {
  valid: boolean;
  /** Present only when valid is false. */
  reason?: TokenRejectionReason;
}

/**
 * Checks a token reference against every Core-only rule CATHEX
 * currently enforces. Does NOT check whether the contract actually
 * exists on chain or is verified — that needs an RPC/explorer call,
 * which belongs in `blockchain services`, not here. This is the fast,
 * synchronous, no-network gate that runs on every row before it's ever
 * rendered.
 */
export function validateCoreToken(token: CoreTokenRef): TokenValidationResult {
  if (!isSupportedChainId(token.chainId)) {
    return { valid: false, reason: 'unsupported-chain' };
  }
  if (!EVM_ADDRESS_RE.test(token.address)) {
    return { valid: false, reason: 'malformed-address' };
  }
  if (token.symbol.trim().length === 0) {
    return { valid: false, reason: 'empty-symbol' };
  }
  if (!Number.isInteger(token.decimals) || token.decimals < 0 || token.decimals > 255) {
    return { valid: false, reason: 'invalid-decimals' };
  }
  return { valid: true };
}

export function isCoreToken(token: CoreTokenRef): boolean {
  return validateCoreToken(token).valid;
}

/** Filters a list down to tokens that actually belong on Core — logs nothing, drops silently is wrong here, so callers should report `rejected`. */
export function partitionCoreTokens(tokens: CoreTokenRef[]): {
  accepted: CoreTokenRef[];
  rejected: Array<{ token: CoreTokenRef; reason: TokenRejectionReason }>;
} {
  const accepted: CoreTokenRef[] = [];
  const rejected: Array<{ token: CoreTokenRef; reason: TokenRejectionReason }> = [];
  for (const token of tokens) {
    const result = validateCoreToken(token);
    if (result.valid) {
      accepted.push(token);
    } else {
      rejected.push({ token, reason: result.reason! });
    }
  }
  return { accepted, rejected };
}

/** Throws instead of returning a boolean — for call sites where showing an invalid token would be a security bug, not just a UI nit (e.g. right before building a trade). */
export function assertCoreToken(token: CoreTokenRef): void {
  const result = validateCoreToken(token);
  if (!result.valid) {
    throw new Error(
      `Refusing to use token ${token.symbol || '(no symbol)'} at ${token.address}: ${result.reason}.`,
    );
  }
}
