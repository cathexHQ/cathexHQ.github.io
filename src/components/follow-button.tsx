import { useState } from "react";
import { cn } from "@/lib/cn";
import { useSocial } from "@/lib/social/state";
import { useWallet } from "@/lib/wallet";

export function FollowButton({ address, block = false }: { address: string; block?: boolean }) {
  const wallet = useWallet();
  const social = useSocial();
  const [pending, setPending] = useState(false);
  const target = address.toLowerCase();
  if (wallet.address?.toLowerCase() === target) return null;
  const youFollow = social.following.includes(target);
  const followsYou = social.followedBy.includes(target);
  const label = youFollow ? "Following" : followsYou ? "Follow back" : "Follow";
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        setPending(true);
        void social.toggleFollow(target).finally(() => setPending(false));
      }}
      className={cn(
        block
          ? "h-12 w-full rounded-2xl bg-panel text-sm font-semibold disabled:opacity-50"
          : "h-8 shrink-0 rounded-full border border-line px-3 text-xs font-semibold disabled:opacity-50",
        youFollow ? "text-fg" : "text-buy",
        !block && youFollow && "bg-panel-2",
      )}
    >
      {pending ? "…" : label}
    </button>
  );
}
