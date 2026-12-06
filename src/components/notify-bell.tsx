import { useNavigate } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { Face } from "@/components/face";
import { DisplayName } from "@/components/verified-badge";
import { listNotifications, unreadCount, type NoticeItem } from "@/lib/social/api";
import { withSession } from "@/lib/social/session";
import { useWallet } from "@/lib/wallet";

export function NotifyBell() {
  const wallet = useWallet();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<NoticeItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const address = wallet.address?.toLowerCase() ?? null;

  useEffect(() => {
    if (!address) {
      setCount(0);
      return;
    }
    let cancel = false;
    const load = () => {
      void unreadCount({ data: { address } })
        .then((next) => {
          if (!cancel) setCount(next.count);
        })
        .catch(() => {
          if (!cancel) setCount(0);
        });
    };
    load();
    const timer = window.setInterval(load, 20_000);
    return () => {
      cancel = true;
      window.clearInterval(timer);
    };
  }, [address, open]);

  async function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setItems(null);
    setError(null);
    if (!address) {
      setError("Connect StarKey to read your notices.");
      return;
    }
    try {
      const next = await withSession(address, (session) => listNotifications({ data: { session } }));
      setItems(next);
      setCount(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open notices.");
    }
  }

  function openItem(item: NoticeItem) {
    if (!item.actor) return;
    setOpen(false);
    void navigate({
      to: "/u/$address",
      params: { address: item.actor },
      hash: item.kind === "message" ? "chat" : undefined,
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={count > 0 ? `${count} new notices` : "Notices"}
        onClick={() => void toggle()}
        className="relative grid size-10 place-items-center rounded-full border border-line text-fg"
      >
        <Bell className="size-4" />
        {count > 0 ? <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#3ddc97]" /> : null}
      </button>
      {open ? (
        <div className="absolute top-12 right-0 z-40 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-line bg-panel p-2 shadow-xl">
          <p className="px-2 py-1 text-xs font-semibold">Notices</p>
          {error ? <p className="px-2 py-3 text-xs text-sell">{error}</p> : null}
          {!error && !items ? <p className="px-2 py-3 text-xs text-muted">Opening your notices…</p> : null}
          {items?.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openItem(item)}
              className="flex w-full items-start gap-2 rounded-xl px-2 py-2 text-left"
            >
              {item.actor ? <Face avatar={item.avatar} address={item.actor} className="size-8" /> : <span className="grid size-8 place-items-center rounded-full bg-panel-2 text-2xs text-cyan">C</span>}
              <span className="min-w-0 flex-1">
                {item.actor ? (
                  <DisplayName name={item.name} address={item.actor} className="text-xs font-semibold" />
                ) : (
                  <span className="block text-xs font-semibold">{item.name}</span>
                )}
                <span className="mt-0.5 block text-2xs text-muted">{item.text}</span>
              </span>
              {item.unread ? <span className="mt-1 size-2 shrink-0 rounded-full bg-[#3ddc97]" /> : null}
            </button>
          ))}
          {items && !items.length ? <p className="px-2 py-3 text-xs text-muted">No notices yet.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
