import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { MarketView } from "@/lib/supra/types";
import { isProfileNft } from "@/lib/nft";

export type LocalPost = {
  id: string;
  author: string;
  text: string;
  createdAt: number;
  likes: number;
  tokenId?: string;
};

export type LocalLook = {
  avatar: string | null;
  banner: string | null;
  name: string;
  bio: string;
};

export const EMPTY_LOOK: LocalLook = { avatar: null, banner: null, name: "", bio: "" };

type Persisted = {
  watch: string[];
  posts: LocalPost[];
  following: string[];
  slippage: number;
  railOpen: boolean;
  looks: Record<string, LocalLook>;
};

type UiValue = Persisted & {
  q: string;
  view: MarketView;
  minHolders: number;
  setQ: (value: string) => void;
  setView: (value: MarketView) => void;
  setMinHolders: (value: number) => void;
  toggleWatch: (tokenId: string) => void;
  setSlippage: (value: number) => void;
  toggleRail: () => void;
  addPost: (post: LocalPost) => string | null;
  toggleLike: (id: string) => void;
  toggleFollow: (address: string) => void;
  setLook: (key: string, patch: Partial<LocalLook>) => void;
};

const KEY = "cathex.v1";
const UiContext = createContext<UiValue | null>(null);

const EMPTY: Persisted = {
  watch: [],
  posts: [],
  following: [],
  slippage: 1,
  railOpen: false,
  looks: {},
};

function readPersisted(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    return {
      watch: Array.isArray(parsed.watch) ? parsed.watch.filter((item) => typeof item === "string") : [],
      posts: Array.isArray(parsed.posts) ? parsed.posts.filter(isPost) : [],
      following: Array.isArray(parsed.following)
        ? parsed.following.filter((item) => typeof item === "string")
        : [],
      slippage: typeof parsed.slippage === "number" ? parsed.slippage : 1,
      railOpen: parsed.railOpen === true,
      looks: readLooks(parsed.looks),
    };
  } catch {
    return EMPTY;
  }
}

function readLooks(value: unknown): Record<string, LocalLook> {
  if (!value || typeof value !== "object") return {};
  const looks: Record<string, LocalLook> = {};
  for (const [key, row] of Object.entries(value as Record<string, unknown>)) {
    if (!row || typeof row !== "object") continue;
    const look = row as Partial<LocalLook>;
    const avatar =
      typeof look.avatar === "string" && (look.avatar.startsWith("data:image/") || isProfileNft(look.avatar))
        ? look.avatar
        : null;
    const banner = typeof look.banner === "string" && look.banner.startsWith("data:image/") ? look.banner : null;
    const name = cleanText(look.name, 32);
    const bio = cleanText(look.bio, 160);
    if (avatar || banner || name || bio) looks[key] = { avatar, banner, name, bio };
  }
  return looks;
}

function cleanText(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

function isPost(value: unknown): value is LocalPost {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<LocalPost>;
  return typeof row.id === "string" && typeof row.author === "string" && typeof row.text === "string";
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState<Persisted>(EMPTY);
  const [q, setQ] = useState("");
  const [view, setView] = useState<MarketView>("held");
  const [minHolders, setMinHolders] = useState(0);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPersisted(readPersisted());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(persisted));
    } catch {
      /* this browser refused the saved photo */
    }
  }, [persisted, ready]);

  const value = useMemo<UiValue>(() => {
    return {
      ...persisted,
      q,
      view,
      minHolders,
      setQ,
      setView,
      setMinHolders,
      toggleWatch: (tokenId) =>
        setPersisted((current) => ({
          ...current,
          watch: current.watch.includes(tokenId)
            ? current.watch.filter((id) => id !== tokenId)
            : [tokenId, ...current.watch],
        })),
      setSlippage: (slippage) => setPersisted((current) => ({ ...current, slippage })),
      toggleRail: () => setPersisted((current) => ({ ...current, railOpen: !current.railOpen })),
      addPost: (post) => {
        const latest = persisted.posts[0];
        if (latest && post.createdAt - latest.createdAt < 15_000) {
          return "Wait 15 seconds between posts.";
        }
        setPersisted((current) => ({ ...current, posts: [post, ...current.posts].slice(0, 80) }));
        return null;
      },
      toggleLike: (id) =>
        setPersisted((current) => ({
          ...current,
          posts: current.posts.map((post) =>
            post.id === id ? { ...post, likes: post.likes > 0 ? 0 : 1 } : post,
          ),
        })),
      toggleFollow: (address) =>
        setPersisted((current) => ({
          ...current,
          following: current.following.includes(address)
            ? current.following.filter((item) => item !== address)
            : [address, ...current.following],
        })),
      setLook: (key, patch) =>
        setPersisted((current) => {
          const prev = current.looks[key] ?? EMPTY_LOOK;
          const next = {
            ...prev,
            ...patch,
            name: patch.name === undefined ? prev.name : cleanText(patch.name, 32),
            bio: patch.bio === undefined ? prev.bio : cleanText(patch.bio, 160),
          };
          const looks = { ...current.looks };
          if (!next.avatar && !next.banner && !next.name && !next.bio) delete looks[key];
          else looks[key] = next;
          return { ...current, looks };
        }),
    };
  }, [persisted, q, view, minHolders]);

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const value = useContext(UiContext);
  if (!value) throw new Error("useUi requires UiProvider");
  return value;
}
