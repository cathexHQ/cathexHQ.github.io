import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { buildSwapTransaction, readWallet } from "@/lib/supra/bootstrap";
import { dropSession, ensureSession } from "@/lib/social/session";
import type { WalletRead } from "@/lib/supra/types";

type SupraProvider = {
  connect: () => Promise<unknown>;
  disconnect?: () => Promise<unknown>;
  account?: () => Promise<unknown>;
  getChainId?: () => Promise<unknown>;
  changeNetwork?: (args: { chainId: string }) => Promise<unknown>;
  on?: (event: string, cb: (payload: unknown) => void) => void;
  signAndSubmitTransaction?: (args: unknown) => Promise<unknown>;
  sendTransaction?: (args: {
    data: string;
    from: string;
    to: string;
    value: string;
    chainId: string;
  }) => Promise<unknown>;
};

declare global {
  interface Window {
    starkey?: {
      supra?: SupraProvider;
      ethereum?: unknown;
    };
  }
}

type WalletStatus = "disconnected" | "connecting" | "connected" | "missing";

type WalletValue = {
  status: WalletStatus;
  address: string | null;
  chainId: string | null;
  chainOk: boolean;
  error: string | null;
  read: WalletRead | null;
  reading: boolean;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  refresh: () => Promise<void>;
  switchMainnet: () => Promise<void>;
  sendSwap: (input: { coinIn: string; coinOut: string; amountIn: string; minOut: string }) => Promise<string>;
};

const WalletContext = createContext<WalletValue | null>(null);

function pickAddress(value: unknown): string | null {
  if (typeof value === "string" && /^0x[0-9a-fA-F]{64}$/.test(value)) return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = pickAddress(item);
      if (found) return found;
    }
  }
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    for (const key of ["address", "account", "walletAddress"]) {
      const found = pickAddress(row[key]);
      if (found) return found;
    }
  }
  return null;
}

function normalizeChainId(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || trimmed === "[object Object]") return null;
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return normalizeChainId(JSON.parse(trimmed));
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = normalizeChainId(item);
      if (found) return found;
    }
    return null;
  }
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    for (const key of ["chainId", "chain_id", "networkId", "id"]) {
      if (key in row) {
        const found = normalizeChainId(row[key]);
        if (found) return found;
      }
    }
  }
  return null;
}

function chainOk(value: string | null) {
  if (!value) return true;
  const id = value.toLowerCase();
  return id === "8" || id === "0x8" || id === "mainnet";
}

function errorText(err: unknown) {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err.trim()) return err.trim();
  if (err && typeof err === "object" && "message" in err) {
    const message = String((err as { message: unknown }).message);
    if (message && message !== "undefined") return message;
  }
  return "StarKey rejected the request.";
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>("disconnected");
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [read, setRead] = useState<WalletRead | null>(null);
  const [reading, setReading] = useState(false);

  const loadAccount = useCallback(async (nextAddress: string, provider: SupraProvider) => {
    setAddress(nextAddress);
    setStatus("connected");
    if (provider.getChainId) {
      setChainId(normalizeChainId(await provider.getChainId()));
    }
    setReading(true);
    try {
      const snapshot = await readWallet({ data: { address: nextAddress } });
      setRead(snapshot);
      if (!snapshot.ok) setError(snapshot.error);
    } catch (err) {
      setRead(null);
      setError(err instanceof Error ? err.message : "Could not read this wallet on Supra.");
    } finally {
      setReading(false);
    }
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    const supra = window.starkey?.supra;
    if (!supra) {
      setStatus("missing");
      const framed = window.self !== window.top;
      setError(
        framed
          ? "StarKey cannot connect inside this preview pane. Open CATHEX in a browser tab, then connect."
          : window.starkey?.ethereum
            ? "StarKey's EVM provider is present, but window.starkey.supra is missing. CATHEX will not send Move trades through the EVM interface."
            : "StarKey Wallet not detected. Install StarKey, then connect.",
      );
      return;
    }
    setStatus("connecting");
    try {
      const connected = await supra.connect();
      const fromConnect = pickAddress(connected);
      const fromAccount = supra.account ? pickAddress(await supra.account()) : null;
      const next = fromAccount ?? fromConnect;
      if (!next) {
        setStatus("disconnected");
        setError("StarKey connected, but did not return a 32-byte Supra address.");
        return;
      }
      await loadAccount(next, supra);
      try {
        await ensureSession(next);
      } catch (err) {
        setError(errorText(err));
      }
    } catch (err) {
      setStatus("disconnected");
      setError(errorText(err));
    }
  }, [loadAccount]);

  const disconnect = useCallback(async () => {
    try {
      await dropSession();
    } catch {
      /* local logout still stands */
    }
    try {
      await window.starkey?.supra?.disconnect?.();
    } catch {
      /* wallet already closed */
    }
    setStatus("disconnected");
    setAddress(null);
    setChainId(null);
    setRead(null);
    setError(null);
  }, []);

  const refresh = useCallback(async () => {
    const supra = window.starkey?.supra;
    if (!supra || !address) return;
    await loadAccount(address, supra);
  }, [address, loadAccount]);

  const switchMainnet = useCallback(async () => {
    const supra = window.starkey?.supra;
    if (!supra?.changeNetwork) {
      setError("This StarKey build has no changeNetwork method.");
      return;
    }
    await supra.changeNetwork({ chainId: "8" });
    if (address) await loadAccount(address, supra);
  }, [address, loadAccount]);

  const sendSwap = useCallback(async (input: { coinIn: string; coinOut: string; amountIn: string; minOut: string }) => {
    const supra = window.starkey?.supra;
    if (!address) throw new Error("Connect StarKey before trading.");
    if (!supra?.sendTransaction) {
      throw new Error(
        window.self !== window.top
          ? "StarKey is not available in this preview pane. Open CATHEX in a browser tab and connect there."
          : "This StarKey build cannot submit a Supra transaction.",
      );
    }
    if (supra.getChainId) {
      const nextChain = normalizeChainId(await supra.getChainId());
      setChainId(nextChain);
      if (nextChain && !chainOk(nextChain)) {
        throw new Error("Switch StarKey to Supra mainnet (chain 8) before swapping.");
      }
    }
    let hex = "";
    try {
      const built = await buildSwapTransaction({
        data: { address, coinIn: input.coinIn, coinOut: input.coinOut, amountIn: input.amountIn, minOut: input.minOut },
      });
      hex = built.data;
    } catch (err) {
      throw new Error(errorText(err));
    }
    let result: unknown;
    try {
      result = await supra.sendTransaction({
        data: hex,
        from: address,
        to: "",
        value: "",
        chainId: "8",
      });
    } catch (err) {
      throw new Error(errorText(err));
    }
    const hash = findHash(result);
    if (!hash) throw new Error("StarKey did not return a transaction hash. Nothing was marked filled.");
    return hash;
  }, [address]);

  useEffect(() => {
    const supra = window.starkey?.supra;
    if (!supra?.account) return;
    let cancel = false;
    void (async () => {
      try {
        const next = pickAddress(await supra.account?.());
        if (!cancel && next) await loadAccount(next, supra);
      } catch {
        /* no wallet is authorized yet */
      }
    })();
    return () => {
      cancel = true;
    };
  }, [loadAccount]);

  useEffect(() => {
    const supra = window.starkey?.supra;
    if (!supra?.on) return;
    supra.on("networkChanged", (payload) => {
      const next = normalizeChainId(payload);
      if (next) setChainId(next);
    });
    supra.on("accountChanged", (payload) => {
      const next = pickAddress(payload);
      if (next) void loadAccount(next, supra);
    });
  }, [loadAccount]);

  const value = useMemo<WalletValue>(
    () => ({
      status,
      address,
      chainId,
      chainOk: chainId == null || chainOk(chainId),
      error,
      read,
      reading,
      connect,
      disconnect,
      refresh,
      switchMainnet,
      sendSwap,
    }),
    [status, address, chainId, error, read, reading, connect, disconnect, refresh, switchMainnet, sendSwap],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

function findHash(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^0x[0-9a-fA-F]{64}$/.test(trimmed)) return trimmed;
    if (/^[0-9a-fA-F]{64}$/.test(trimmed)) return `0x${trimmed}`;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findHash(item);
      if (found) return found;
    }
  }
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    for (const key of ["hash", "txHash", "transactionHash", "txnHash", "transaction_hash"]) {
      const found = findHash(row[key]);
      if (found) return found;
    }
  }
  return null;
}

export function useWallet() {
  const value = useContext(WalletContext);
  if (!value) throw new Error("useWallet requires WalletProvider");
  return value;
}
