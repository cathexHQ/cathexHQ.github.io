import type { ReactNode } from 'react';

/**
 * Shared honesty banner. Used on every page that shows placeholder
 * content, so "this isn't real yet" is stated the same way everywhere
 * instead of being easy to forget on any one page. Never delete this
 * from a page until what it describes is actually wired to a real,
 * verified data source or working feature.
 */
interface DemoNoticeProps {
  children: ReactNode;
}

export function DemoNotice({ children }: DemoNoticeProps) {
  return (
    <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
      <span className="font-semibold">Belum real: </span>
      {children}
    </div>
  );
}

interface NotStartedNoticeProps {
  children: ReactNode;
}

export function NotStartedNotice({ children }: NotStartedNoticeProps) {
  return (
    <div className="rounded-lg border border-cathex-muted/30 bg-cathex-surface px-3 py-2 text-xs text-cathex-muted">
      <span className="font-semibold text-cathex-text">Belum dimulai: </span>
      {children}
    </div>
  );
}
