import { useEffect, useState } from "react";
import { EMPTY_LOOK, useUi } from "@/lib/ui-state";
import { checkUsername } from "@/lib/social/api";
import { useSocial } from "@/lib/social/state";
import { useWallet } from "@/lib/wallet";

export function ProfileForm({ lookKey }: { lookKey: string }) {
  const ui = useUi();
  const social = useSocial();
  const wallet = useWallet();
  const look = social.me && social.me.address === lookKey ? social.me : (ui.looks[lookKey] ?? EMPTY_LOOK);
  const [name, setName] = useState(look.name);
  const [bio, setBio] = useState(look.bio);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");

  useEffect(() => {
    if (dirty) return;
    setName(look.name);
    setBio(look.bio);
  }, [look.name, look.bio, dirty]);

  useEffect(() => {
    const trimmed = name.trim();
    if (!trimmed) {
      setStatus("idle");
      return;
    }
    let cancel = false;
    setStatus("checking");
    const timer = window.setTimeout(() => {
      const address = wallet.address ?? (/^0x[0-9a-fA-F]{64}$/.test(lookKey) ? lookKey : "");
      void checkUsername({ data: { name: trimmed, address } })
        .then((result) => {
          if (!cancel) setStatus(result.available ? "available" : "taken");
        })
        .catch(() => {
          if (!cancel) setStatus("idle");
        });
    }, 300);
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [name, wallet.address, lookKey]);

  async function save() {
    setHint(null);
    if (status === "taken") return;
    if (!wallet.address) {
      ui.setLook(lookKey, { name, bio });
      setHint("Connect StarKey to publish this. Visitors cannot see a profile until the wallet signs.");
      setDirty(false);
      return;
    }
    setPending(true);
    const error = await social.saveLook({
      name,
      bio,
      avatar: look.avatar,
      banner: look.banner,
    });
    setPending(false);
    if (error) {
      setHint(error);
      if (error.includes("already taken")) setStatus("taken");
      return;
    }
    setDirty(false);
    setSaved(true);
    setHint("Published. Anyone who opens CATHEX can see this profile.");
  }

  const blocked = pending || status === "taken" || status === "checking";

  return (
    <form
      className="mt-3 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label className="block">
        <span className="text-2xs uppercase tracking-wide text-faint">Name</span>
        <input
          value={name}
          maxLength={32}
          onChange={(event) => {
            setDirty(true);
            setSaved(false);
            setName(event.target.value);
          }}
          placeholder="Display name"
          className="mt-1 h-11 w-full rounded-2xl border border-line bg-panel px-3 text-sm outline-none"
        />
        {status === "taken" ? <span className="mt-1 block text-2xs text-sell">This username is already taken. Please choose another one.</span> : null}
        {status === "available" ? <span className="mt-1 block text-2xs text-[#3ddc97]">Username available ✓</span> : null}
      </label>
      <label className="block">
        <span className="text-2xs uppercase tracking-wide text-faint">Bio</span>
        <textarea
          value={bio}
          maxLength={160}
          rows={3}
          onChange={(event) => {
            setDirty(true);
            setSaved(false);
            setBio(event.target.value);
          }}
          placeholder="What other traders should know"
          className="mt-1 w-full resize-none rounded-2xl border border-line bg-panel px-3 py-2 text-sm outline-none"
        />
        <span className="mt-1 block text-right text-2xs text-faint">{bio.trim().length}/160</span>
      </label>
      <button type="submit" disabled={blocked} className="h-11 w-full rounded-full bg-buy text-sm font-semibold text-ink disabled:opacity-50">
        {pending ? "Waiting for StarKey" : saved ? "Published" : "Save profile"}
      </button>
      <p className="text-2xs text-faint">
        {hint ?? "Connecting StarKey is the account. Name, bio, photo, and callouts are public."}
      </p>
    </form>
  );
}
