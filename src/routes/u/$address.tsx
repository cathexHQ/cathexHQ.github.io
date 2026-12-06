import { createFileRoute, getRouteApi, Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Face, age } from "@/components/face";
import { FollowButton } from "@/components/follow-button";
import { ChatSheet } from "@/components/chat-sheet";
import { PortfolioView } from "@/components/portfolio-view";
import { CatMark } from "@/components/token-mark";
import { DisplayName, VerifiedBadge } from "@/components/verified-badge";
import type { ProfileDetail } from "@/lib/social/api";
import { useSocial } from "@/lib/social/state";
import { shortAddr } from "@/lib/supra/format";
import { useWallet } from "@/lib/wallet";

const root = getRouteApi("__root__");

export const Route = createFileRoute("/u/$address")({
  component: PublicProfilePage,
});

function PublicProfilePage() {
  const { address } = Route.useParams();
  const boot = root.useLoaderData();
  const social = useSocial();
  const wallet = useWallet();
  const [detail, setDetail] = useState<ProfileDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [tab, setTab] = useState<"callouts" | "followers" | "following">("callouts");
  const [copied, setCopied] = useState(false);
  const [chat, setChat] = useState(false);
  const hash = useRouterState({ select: (state) => state.location.hash });
  const normalized = address.toLowerCase();
  const loadProfile = social.loadProfile;

  useEffect(() => {
    if (hash === "chat" || hash === "#chat") setChat(true);
  }, [hash, normalized]);

  useEffect(() => {
    let cancel = false;
    setMissing(false);
    setDetail(null);
    void loadProfile(normalized).then((next) => {
      if (cancel) return;
      setDetail(next);
      setMissing(!next);
    });
    return () => {
      cancel = true;
    };
  }, [normalized, loadProfile, social.following.length, social.followedBy.length]);

  const mine = wallet.address?.toLowerCase() === normalized;
  const profile = detail?.profile;

  return (
    <div className="scroll h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl">
        <div className="relative">
          <div className="h-40 overflow-hidden bg-panel sm:h-52">
            {profile?.banner ? (
              <img src={profile.banner} alt="" className="size-full object-cover object-center" />
            ) : (
              <div className="relative size-full bg-panel-2">
                <img src="/cathex-logo.png" alt="" className="pointer-events-none absolute right-4 bottom-0 size-28 object-contain sm:size-36" />
              </div>
            )}
          </div>
          <div className="absolute bottom-0 left-4 z-20 size-24 translate-y-1/2 md:left-8">
            {profile?.avatar ? (
              <img src={profile.avatar} alt="" className="size-24 rounded-full border-4 border-bg bg-bg object-cover object-center" />
            ) : (
              <CatMark className="size-24 rounded-full border-4 border-bg bg-bg" />
            )}
          </div>
        </div>
        <div className="px-4 pt-16 pb-8 md:px-8">
          <div className="mt-3 flex items-center gap-2">
            <h1 className="min-w-0 truncate text-3xl font-bold">{profile?.name || shortAddr(normalized)}</h1>
            <VerifiedBadge address={normalized} />
          </div>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(normalized).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1200);
              });
            }}
            className="num mt-1 text-left text-xs break-all text-faint"
          >
            {copied ? "Copied" : normalized}
          </button>
          <p className="mt-2 text-2xs text-faint">Holdings below are read from the chain. CATHEX does not store a trade profit.</p>
          {profile?.bio ? <p className="mt-2 text-sm whitespace-pre-wrap text-muted">{profile.bio}</p> : <p className="mt-2 text-sm text-muted">Supra wallet</p>}
          {profile ? (
            <p className="mt-3 text-sm text-muted">
              <span className="font-semibold text-fg">{profile.following}</span> Following
              <span className="ml-4 font-semibold text-fg">{profile.followers}</span> Followers
            </p>
          ) : null}
          {detail?.followsYou && !mine ? <p className="mt-1 text-2xs text-cyan">Follows you</p> : null}
          {profile && !mine ? (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setChat(true)}
                className="h-12 rounded-2xl bg-panel text-sm font-semibold text-muted"
              >
                Message
              </button>
              <FollowButton address={normalized} block />
            </div>
          ) : null}
          {mine ? (
            <Link to="/portfolio" className="mt-3 inline-flex h-10 items-center rounded-full bg-buy px-4 text-sm font-semibold text-ink">
              Edit your profile
            </Link>
          ) : null}
          {!profile && missing ? (
            <p className="mt-4 text-sm text-muted">This wallet has not joined CATHEX. Balances below are still read from the chain.</p>
          ) : null}
          {!profile && !missing ? <p className="mt-4 text-sm text-muted">Loading profile…</p> : null}

          <PortfolioView address={normalized} tokens={boot.tokens} />

          <div className="mt-6 flex gap-5 border-b border-line">
            {(
              [
                ["callouts", "Callouts"],
                ["followers", "Followers"],
                ["following", "Following"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`border-b-2 border-transparent pb-2 text-sm text-faint ${tab === id ? "border-fg font-semibold text-fg" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === "callouts" ? (
            <ul className="mt-2">
              {detail?.callouts.map((post) => (
                <li key={post.id} className="border-b border-line py-3">
                  <p className="text-base leading-snug whitespace-pre-wrap">{post.text}</p>
                  {post.symbol ? (
                    <p className="mt-2 text-xs text-muted">
                      {post.tokenId ? (
                        <Link to="/trade" search={{ token: post.tokenId }} className="font-semibold text-fg">
                          {post.symbol}
                        </Link>
                      ) : (
                        <span className="font-semibold text-fg">{post.symbol}</span>
                      )}
                      {post.tokenName ? ` · ${post.tokenName}` : ""}
                    </p>
                  ) : null}
                  {post.image ? <img src={post.image} alt="" className="mt-2 max-h-80 w-full rounded-2xl object-cover" /> : null}
                  <p className="mt-1 text-xs text-faint">{age(post.createdAt)}</p>
                </li>
              ))}
              {detail && !detail.callouts.length ? <li className="py-6 text-sm text-muted">No callouts yet.</li> : null}
            </ul>
          ) : null}
          {tab === "followers" ? <People rows={detail?.followers ?? []} /> : null}
          {tab === "following" ? <People rows={detail?.following ?? []} /> : null}
        </div>
      </div>
      {chat && profile && !mine ? (
        <ChatSheet peer={normalized} name={profile.name} avatar={profile.avatar} onClose={() => setChat(false)} />
      ) : null}
    </div>
  );
}

function People({ rows }: { rows: ProfileDetail["followers"] }) {
  if (!rows.length) return <p className="py-6 text-sm text-muted">No one here yet.</p>;
  return (
    <ul>
      {rows.map((person) => (
        <li key={person.address} className="flex items-center gap-2 border-b border-line py-3">
          <Link to="/u/$address" params={{ address: person.address }} className="flex min-w-0 flex-1 items-center gap-2">
            <Face avatar={person.avatar} address={person.address} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                <DisplayName name={person.name} address={person.address} />
              </span>
              <span className="block truncate text-2xs text-muted">{person.bio || shortAddr(person.address)}</span>
            </span>
          </Link>
          <FollowButton address={person.address} />
        </li>
      ))}
    </ul>
  );
}
