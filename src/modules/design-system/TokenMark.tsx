import { useEffect, useState } from 'react';
import { cn } from '../../lib/cn';

/**
 * Token logo badge, ported from CATHEX V1 (checkpoint/v1-source-extracted,
 * src/components/token-mark.tsx) — falls back to the symbol's first two
 * letters when there's no safe logo URL, instead of a broken image or an
 * invented picture.
 */
export function TokenMark({
  symbol,
  verified,
  logoUrl,
  className,
}: {
  symbol: string;
  verified?: boolean;
  logoUrl?: string | null;
  className?: string;
}) {
  const official =
    logoUrl && !logoUrl.includes('IMAGE_NOT_FOUND') && !/\.svg($|\?)/i.test(logoUrl) && !/ipfs\.io|pinata|mypinata/.test(logoUrl)
      ? logoUrl
      : '';
  const sources = official ? [official] : [];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    setIndex(0);
  }, [symbol, official]);
  const src = sources[index];
  if (src) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        decoding="async"
        className={cn('size-11 shrink-0 rounded-2xl bg-panel-2 object-cover', className)}
        onError={() => setIndex((current) => current + 1)}
      />
    );
  }
  const letters = symbol.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '•';
  return (
    <span
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-2xl border bg-panel-2 text-xs font-semibold',
        verified ? 'border-buy text-buy' : 'border-line text-muted',
        className,
      )}
      aria-hidden
    >
      {letters}
    </span>
  );
}

/** CATHEX's own logo mark — used for own-brand spots (leaderboard self-card, empty avatar). */
export function CatMark({ className }: { className?: string }) {
  return <img src="/cathex-logo.png" alt="" className={cn('object-contain', className)} />;
}
