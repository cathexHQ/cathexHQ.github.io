import { shortAddr } from "@/lib/supra/format";

export function Face({ avatar, address, className = "size-10" }: { avatar: string | null; address: string; className?: string }) {
  if (avatar) return <img src={avatar} alt="" className={`${className} rounded-full object-cover`} />;
  return (
    <span className={`grid ${className} place-items-center rounded-full bg-panel-2 text-xs font-semibold text-cyan`}>
      {shortAddr(address).replace("…", "").slice(2, 4).toUpperCase()}
    </span>
  );
}

export function age(createdAt: number) {
  const minutes = Math.max(0, Math.round((Date.now() - createdAt) / 60_000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}

export function timeLeft(expiresAt: number) {
  const ms = expiresAt - Date.now();
  if (ms <= 0) return "expiring";
  const hours = Math.max(1, Math.round(ms / 3_600_000));
  if (hours < 48) return `${hours}h left`;
  return "2d left";
}
