import { supraMainnet } from "./contracts";

const RPC = supraMainnet.rpc;

type SwapBuild = {
  address: string;
  coinIn: string;
  coinOut: string;
  amountIn: string;
  minOut: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

async function fetchJson(url: string) {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`Supra RPC HTTP ${response.status}`);
  return response.json();
}

/** Serialize a Dexlyn CPMM swap for StarKey. Runs in Node, not the page. */
export async function buildDexlynSwapHex(input: SwapBuild) {
  const [account, gas] = await Promise.all([
    fetchJson(`${RPC}/rpc/v3/accounts/${input.address}`),
    fetchJson(`${RPC}/rpc/v3/transactions/estimate_gas_price`),
  ]);
  const accountRow = asRecord(account);
  const gasRow = asRecord(gas);
  const sequence = accountRow?.sequence_number;
  const price = gasRow?.median_gas_price ?? gasRow?.min_configured_gas_price ?? gasRow?.min_gas_price;
  if (sequence == null || price == null) {
    throw new Error("Supra did not return a sequence number or gas price.");
  }
  const gasUnitPrice = BigInt(String(price).split(".")[0]);
  if (gasUnitPrice <= 0n) throw new Error("Supra returned a gas price CATHEX will not use.");
  const { BCS, HexString, Network, SupraClient, TypeTagParser } = await import("supra-ts-sdk");
  const client = new SupraClient({ network: Network.MAINNET, verifyChainId: false });
  const raw = client.transaction.build.rawTxnObject({
    senderAddress: input.address,
    senderSequenceNumber: BigInt(String(sequence)),
    function: supraMainnet.dexlyn.swap,
    functionTypeArgs: [input.coinIn, input.coinOut, supraMainnet.dexlyn.curve].map(
      (tag) => new TypeTagParser(tag).parseTypeTag(),
    ),
    functionArgs: [BCS.bcsSerializeUint64(BigInt(input.amountIn)), BCS.bcsSerializeUint64(BigInt(input.minOut))],
    optionalTransactionPayloadArgs: {
      maxGas: 8000n,
      gasUnitPrice,
      txExpiryTime: BigInt(Math.floor(Date.now() / 1000) + 180),
    },
  });
  return HexString.fromUint8Array(raw.toBytes()).noPrefix();
}
