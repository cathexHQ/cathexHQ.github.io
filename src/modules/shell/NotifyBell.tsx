import { useState } from 'react';
import { Bell } from 'lucide-react';

/**
 * Header notifications bell, visually matching CATHEX V1
 * (checkpoint/v1-source-extracted, src/components/notify-bell.tsx).
 * V1's version polls a notifications backend for an unread count and a
 * list; V2 has no social/notifications backend yet, so this is an
 * honest empty state rather than a fake unread dot or invented items.
 */
export function NotifyBell() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifikasi"
        onClick={() => setOpen((v) => !v)}
        className="relative grid size-10 place-items-center rounded-full border border-line text-fg"
      >
        <Bell className="size-4" />
      </button>
      {open ? (
        <div className="absolute top-12 right-0 z-40 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-line bg-panel p-2 shadow-xl">
          <p className="px-2 py-1 text-xs font-semibold text-fg">Notifikasi</p>
          <p className="px-2 py-3 text-xs text-muted">
            Belum ada notifikasi — modul sosial belum terhubung ke backend apa pun.
          </p>
        </div>
      ) : null}
    </div>
  );
}
