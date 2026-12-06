import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Face } from "@/components/face";
import { DisplayName } from "@/components/verified-badge";
import { listMessages, sendMessage, type DirectNote } from "@/lib/social/api";
import { withSession } from "@/lib/social/session";
import { useWallet } from "@/lib/wallet";

export function ChatSheet({
  peer,
  name,
  avatar,
  onClose,
}: {
  peer: string;
  name: string | null;
  avatar: string | null;
  onClose: () => void;
}) {
  const wallet = useWallet();
  const [rows, setRows] = useState<DirectNote[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const address = wallet.address?.toLowerCase() ?? null;

  useEffect(() => {
    if (!address) {
      setError("Connect StarKey to open this chat.");
      return;
    }
    let cancel = false;
    setError(null);
    void withSession(address, (session) => listMessages({ data: { session, peer } }))
      .then((next) => {
        if (!cancel) setRows(next.messages);
      })
      .catch((err) => {
        if (!cancel) setError(err instanceof Error ? err.message : "Could not open this chat.");
      });
    return () => {
      cancel = true;
    };
  }, [address, peer]);

  async function send() {
    if (!address) {
      setError("Connect StarKey to send a message.");
      return;
    }
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      await withSession(address, (session) => sendMessage({ data: { session, to: peer, body } }));
      setRows((current) => [...current, { id: `${Date.now()}`, sender: address, body, createdAt: Date.now(), mine: true }]);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send that message.");
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Private chat"
        className="flex h-[min(36rem,92dvh)] w-full flex-col rounded-t-3xl bg-bg sm:max-w-md sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Face avatar={avatar} address={peer} />
          <DisplayName name={name} address={peer} className="text-sm font-semibold" />
          <button type="button" aria-label="Close chat" onClick={onClose} className="ml-auto grid size-9 place-items-center text-faint">
            <X className="size-4" />
          </button>
        </header>
        <div className="scroll min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3">
          {rows.map((row) => (
            <p
              key={row.id}
              className={row.mine ? "ml-10 rounded-2xl bg-buy/20 px-3 py-2 text-sm" : "mr-10 rounded-2xl bg-panel px-3 py-2 text-sm"}
            >
              {row.body}
            </p>
          ))}
          {!rows.length && !error ? <p className="text-sm text-muted">No messages yet.</p> : null}
          {error ? <p className="text-sm text-sell">{error}</p> : null}
        </div>
        <form
          className="flex items-center gap-2 border-t border-line px-3 py-3"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <input
            value={text}
            maxLength={500}
            onChange={(event) => setText(event.target.value)}
            placeholder="Message"
            className="h-11 min-w-0 flex-1 rounded-full border border-line bg-panel px-4 text-sm outline-none"
          />
          <button type="submit" disabled={busy || !text.trim()} className="h-11 rounded-full bg-buy px-4 text-sm font-semibold text-ink disabled:opacity-50">
            {busy ? "Sending" : "Send"}
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}
