/** Built-in CATHEX profile cats. Only these paths may be stored as an avatar URL. */
export const PROFILE_NFTS = [
  { id: "angel", src: "/nft/angel.png" },
  { id: "spiral", src: "/nft/spiral.png" },
  { id: "suit", src: "/nft/suit.png" },
  { id: "bow", src: "/nft/bow.png" },
  { id: "rider", src: "/nft/rider.png" },
  { id: "yellow", src: "/nft/yellow.png" },
  { id: "keffiyeh", src: "/nft/keffiyeh.png" },
  { id: "vampire", src: "/nft/vampire.png" },
  { id: "green", src: "/nft/green.png" },
  { id: "chain", src: "/nft/chain.png" },
  { id: "safari", src: "/nft/safari.png" },
  { id: "knit", src: "/nft/knit.png" },
  { id: "beanie", src: "/nft/beanie.png" },
  { id: "shades", src: "/nft/shades.png" },
  { id: "hood", src: "/nft/hood.png" },
] as const;

const NFT_SRC = new Set<string>(PROFILE_NFTS.map((item) => item.src));

export function isProfileNft(value: string | null | undefined): value is string {
  return typeof value === "string" && NFT_SRC.has(value);
}
