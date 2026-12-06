import { Camera, Download, ImageIcon } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { fitImageFile } from "@/lib/fit-image";
import { PROFILE_NFTS } from "@/lib/nft";
import { CatMark } from "@/components/token-mark";

export function PhotoSheet({
  avatar,
  connected,
  onClose,
  onCommit,
}: {
  avatar: string | null;
  connected: boolean;
  onClose: () => void;
  onCommit: (avatar: string | null) => Promise<void>;
}) {
  const [draft, setDraft] = useState<string | null>(avatar);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function useFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    try {
      setDraft(await fitImageFile(file, 128, 128, 0.72));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not use that image.");
    }
  }

  function download() {
    if (!draft) return;
    const link = document.createElement("a");
    link.href = draft;
    link.download = draft.startsWith("/nft/") ? "cathex-avatar.png" : "cathex-avatar.jpg";
    link.click();
  }

  async function done() {
    setBusy(true);
    setError(null);
    try {
      await onCommit(draft);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that photo.");
      setBusy(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Edit profile photo"
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-bg px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-md sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
        <h2 className="text-center text-lg font-semibold">Edit profile photo</h2>
        <div className="relative mx-auto mt-4 size-28">
          {draft ? (
            <img src={draft} alt="" className="size-28 rounded-full border-4 border-bg bg-bg object-cover object-center" />
          ) : (
            <CatMark className="size-28 rounded-full border-4 border-bg bg-bg" />
          )}
          {draft ? (
            <button
              type="button"
              aria-label="Download photo"
              onClick={download}
              className="absolute -right-1 -bottom-1 grid size-9 place-items-center rounded-full bg-panel-2 text-fg"
            >
              <Download className="size-4" />
            </button>
          ) : null}
        </div>
        <div className="mt-5 overflow-hidden rounded-2xl bg-panel">
          <label className="flex h-12 cursor-pointer items-center gap-3 px-4 text-sm">
            <Camera className="size-4 text-muted" />
            Take a photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="user"
              className="sr-only"
              suppressHydrationWarning
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                void useFile(file);
              }}
            />
          </label>
          <label className="flex h-12 cursor-pointer items-center gap-3 border-t border-line px-4 text-sm">
            <ImageIcon className="size-4 text-muted" />
            Choose from library
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              className="sr-only"
              suppressHydrationWarning
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                void useFile(file);
              }}
            />
          </label>
        </div>
        <p className="mt-4 text-sm text-muted">Pick Avatar</p>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {PROFILE_NFTS.map((nft) => (
            <button
              key={nft.id}
              type="button"
              aria-label={`Use ${nft.id} as photo`}
              aria-pressed={draft === nft.src}
              onClick={() => setDraft(nft.src)}
              className={cn(
                "size-14 shrink-0 overflow-hidden rounded-full border-2",
                draft === nft.src ? "border-buy" : "border-transparent",
              )}
            >
              <img src={nft.src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
        {draft ? (
          <button type="button" onClick={() => setDraft(null)} className="mt-3 text-2xs text-faint">
            Remove photo
          </button>
        ) : null}
        {error ? <p className="mt-2 text-xs text-sell">{error}</p> : null}
        {!connected ? <p className="mt-2 text-2xs text-faint">Saved on this device. Connect StarKey to publish the photo.</p> : null}
        <button
          type="button"
          disabled={busy}
          onClick={() => void done()}
          className="mt-4 h-12 w-full rounded-2xl bg-buy text-sm font-semibold text-ink disabled:opacity-50"
        >
          {busy ? "Saving" : "Done"}
        </button>
      </div>
    </div>,
    document.body,
  );
}
