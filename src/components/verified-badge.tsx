import { useState } from "react";
import { shortAddr } from "@/lib/supra/format";
import { isGoldVerified } from "@/lib/social/verified";

/** Gold starburst for the one official wallet. Click or hover explains it. */
export function VerifiedBadge({ address }: { address: string }) {
  const [open, setOpen] = useState(false);
  if (!isGoldVerified(address)) return null;
  return (
    <span className="relative inline-flex shrink-0">
      <span
        role="button"
        tabIndex={0}
        title="Verified CATHEX Account"
        aria-label="Verified CATHEX Account"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className="grid size-4 place-items-center"
      >
        <img src="/gold-check.png" alt="" className="size-4 object-contain" />
      </span>
      {open ? (
        <span className="absolute top-5 left-1/2 z-30 -translate-x-1/2 rounded-lg bg-panel-2 px-2 py-1 text-2xs whitespace-nowrap text-fg">
          Verified CATHEX Account
        </span>
      ) : null}
    </span>
  );
}

export function DisplayName({
  name,
  address,
  className = "",
}: {
  name?: string | null;
  address: string;
  className?: string;
}) {
  const label = name?.trim() || shortAddr(address);
  return (
    <span className={`inline-flex max-w-full min-w-0 items-center gap-1 ${className}`}>
      <span className="truncate">{label}</span>
      <VerifiedBadge address={address} />
    </span>
  );
}
