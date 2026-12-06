import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getProfile, listSocial, publishCallout, recordViews, saveProfile, setFollow, setLike, setRepost, deleteCallout, type ProfileDetail, type SocialSnapshot } from "@/lib/social/api";
import { fieldsOf } from "@/lib/social/sign";
import { withSession } from "@/lib/social/session";
import { cleanText, CALLOUT_CHARS, CALLOUT_WORDS, countWords } from "@/lib/social/text";
import { EMPTY_LOOK, useUi, type LocalLook } from "@/lib/ui-state";
import { useWallet } from "@/lib/wallet";

const EMPTY: SocialSnapshot = {
  callouts: [],
  people: [],
  traders: 0,
  following: [],
  followedBy: [],
  me: null,
  verified: null,
};

type SocialValue = SocialSnapshot & {
  loaded: boolean;
  registering: boolean;
  notice: string | null;
  refresh: () => Promise<SocialSnapshot | null>;
  publish: (draft: CalloutDraft) => Promise<string | null>;
  toggleFollow: (address: string) => Promise<string | null>;
  toggleLike: (id: string) => Promise<string | null>;
  toggleRepost: (id: string) => Promise<string | null>;
  removeCallout: (id: string) => Promise<string | null>;
  markSeen: (ids: string[]) => Promise<void>;
  saveLook: (look: LocalLook) => Promise<string | null>;
  loadProfile: (address: string) => Promise<ProfileDetail | null>;
  retryRegister: () => void;
};

const SocialContext = createContext<SocialValue | null>(null);

export type CalloutDraft = {
  text: string;
  tokenId?: string | null;
  parentId?: string | null;
  image?: string | null;
  symbol?: string | null;
  tokenName?: string | null;
  logoUrl?: string | null;
  positionSupra?: string | null;
};

function errorText(err: unknown) {
  if (err instanceof Error && err.message) return err.message;
  return "Could not reach CATHEX profiles.";
}

export function SocialProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const ui = useUi();
  const [snap, setSnap] = useState<SocialSnapshot>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [registerTick, setRegisterTick] = useState(0);
  const viewerRef = useRef<string | null>(null);
  const looksRef = useRef(ui.looks);
  const attempted = useRef<string | null>(null);
  const seq = useRef(0);
  looksRef.current = ui.looks;
  viewerRef.current = wallet.address?.toLowerCase() ?? null;

  const refresh = useCallback(async () => {
    const id = ++seq.current;
    const viewer = viewerRef.current;
    try {
      const next = await listSocial({ data: { viewer } });
      if (id !== seq.current) return next;
      setSnap(next);
      setLoaded(true);
      setNotice(null);
      return next;
    } catch (err) {
      if (id === seq.current) {
        setLoaded(true);
        setNotice(errorText(err));
      }
      return null;
    }
  }, []);

  const saveLook = useCallback(
    async (look: LocalLook) => {
      const address = viewerRef.current;
      if (!address) return "Connect StarKey to publish your profile.";
      try {
        const fields = fieldsOf(address, look, Date.now());
        await withSession(address, (session) =>
          saveProfile({
            data: {
              session,
              name: fields.name,
              bio: fields.bio,
              avatar: fields.avatar,
              banner: fields.banner,
            },
          }),
        );
        ui.setLook(fields.address, look);
        await refresh();
        setNotice(null);
        return null;
      } catch (err) {
        const text = errorText(err);
        setNotice(text);
        return text;
      }
    },
    [refresh, ui],
  );

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 20_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    const address = wallet.address?.toLowerCase() ?? null;
    if (!address) return;
    let cancel = false;
    void (async () => {
      const next = await refresh();
      if (cancel || !next || next.me) return;
      if (attempted.current === address) return;
      attempted.current = address;
      const local = looksRef.current[address] ?? looksRef.current.device ?? EMPTY_LOOK;
      if (!looksRef.current[address] && looksRef.current.device) ui.setLook(address, looksRef.current.device);
      setRegistering(true);
      const error = await saveLook(local);
      if (!cancel) {
        setRegistering(false);
        setNotice(error);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [wallet.address, registerTick, refresh, saveLook, ui]);

  const publish = useCallback(
    async (draft: CalloutDraft) => {
      const address = viewerRef.current;
      if (!address) return "Connect StarKey to post. Connecting creates your public profile.";
      try {
        if (!snap.me) {
          const local = looksRef.current[address] ?? EMPTY_LOOK;
          const created = await saveLook(local);
          if (created) return created;
        }
        if (countWords(draft.text) > CALLOUT_WORDS) return `Callouts can be up to ${CALLOUT_WORDS} words.`;
        const body = cleanText(draft.text, CALLOUT_CHARS);
        if (body.length < 2) return "Callouts need at least 2 characters.";
        await withSession(address, (session) =>
          publishCallout({
            data: {
              session,
              body,
              tokenId: draft.tokenId ?? null,
              parentId: draft.parentId ?? null,
              image: draft.image ?? null,
              symbol: draft.symbol ?? null,
              tokenName: draft.tokenName ?? null,
              logoUrl: draft.logoUrl ?? null,
              positionSupra: draft.positionSupra ?? null,
            },
          }),
        );
        await refresh();
        setNotice(null);
        return null;
      } catch (err) {
        const message = errorText(err);
        setNotice(message);
        return message;
      }
    },
    [refresh, saveLook, snap.me],
  );

  const toggleFollow = useCallback(
    async (target: string) => {
      const address = viewerRef.current;
      if (!address) return "Connect StarKey to follow.";
      const normalized = target.toLowerCase();
      const on = !snap.following.includes(normalized);
      try {
        await withSession(address, (session) =>
          setFollow({ data: { session, target: normalized, on } }),
        );
        await refresh();
        setNotice(null);
        return null;
      } catch (err) {
        const message = errorText(err);
        setNotice(message);
        return message;
      }
    },
    [refresh, snap.following],
  );

  const toggleLike = useCallback(
    async (calloutId: string) => {
      const address = viewerRef.current;
      if (!address) return "Connect StarKey to like a callout.";
      const on = !snap.callouts.some((post) => post.id === calloutId && post.liked);
      try {
        await withSession(address, (session) => setLike({ data: { session, calloutId, on } }));
        await refresh();
        return null;
      } catch (err) {
        const message = errorText(err);
        setNotice(message);
        return message;
      }
    },
    [refresh, snap.callouts],
  );

  const toggleRepost = useCallback(
    async (calloutId: string) => {
      const address = viewerRef.current;
      if (!address) return "Connect StarKey to repost.";
      const on = !snap.callouts.some((post) => post.id === calloutId && post.reposted);
      try {
        await withSession(address, (session) => setRepost({ data: { session, calloutId, on } }));
        await refresh();
        return null;
      } catch (err) {
        const message = errorText(err);
        setNotice(message);
        return message;
      }
    },
    [refresh, snap.callouts],
  );

  const removeCallout = useCallback(
    async (calloutId: string) => {
      const address = viewerRef.current;
      if (!address) return "Connect StarKey to delete a callout.";
      try {
        await withSession(address, (session) => deleteCallout({ data: { session, calloutId } }));
        await refresh();
        return null;
      } catch (err) {
        const message = errorText(err);
        setNotice(message);
        return message;
      }
    },
    [refresh],
  );

  const markSeen = useCallback(async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await recordViews({ data: { ids } });
    } catch {
      /* a missed view is not a failed trade */
    }
  }, []);

  const loadProfile = useCallback(async (address: string) => {
    try {
      return await getProfile({ data: { address, viewer: viewerRef.current } });
    } catch (err) {
      setNotice(errorText(err));
      return null;
    }
  }, []);

  const value = useMemo<SocialValue>(
    () => ({
      ...snap,
      loaded,
      registering,
      notice,
      refresh,
      publish,
      toggleFollow,
      toggleLike,
      toggleRepost,
      removeCallout,
      markSeen,
      saveLook,
      loadProfile,
      retryRegister: () => {
        attempted.current = null;
        setRegisterTick((n) => n + 1);
      },
    }),
    [snap, loaded, registering, notice, refresh, publish, toggleFollow, toggleLike, toggleRepost, removeCallout, markSeen, saveLook, loadProfile],
  );

  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>;
}

export function useSocial() {
  const value = useContext(SocialContext);
  if (!value) throw new Error("useSocial requires SocialProvider");
  return value;
}
