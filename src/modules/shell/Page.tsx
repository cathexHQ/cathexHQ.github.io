import type { ReactNode } from 'react';

/** Ported from CATHEX V1 (checkpoint/v1-source-extracted, src/components/page.tsx). */
export function Page({
  title,
  note,
  wide,
  children,
}: {
  title: string;
  note?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="scroll h-full w-full overflow-y-auto pb-6">
      <header className="border-b border-line px-4 py-4 md:px-8">
        <h1 className="text-base font-semibold">{title}</h1>
        {note ? <p className="mt-1 max-w-3xl text-xs text-muted">{note}</p> : null}
      </header>
      <div className={wide ? 'p-4 md:p-8 xl:grid xl:grid-cols-2 xl:items-start xl:gap-x-12' : 'mx-auto w-full max-w-6xl p-4 md:p-8'}>
        {children}
      </div>
    </div>
  );
}
