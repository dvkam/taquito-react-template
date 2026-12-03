import type { TzReadProvider } from '@taquito/taquito';
import type { InMemorySpendingKey, SaplingTransactionViewer } from '@taquito/sapling';
import { readSaplingTransaction } from './sapling-wire';

type ViewerClass = typeof SaplingTransactionViewer;

export interface RandomnessReport {
  spends: number;
  outputs: number;
  rks: string[];
  // Trapdoor of each output, or null when none of the keys can decrypt it.
  rcms: (string | null)[];
  repeatedRks: string[];
  repeatedRcms: string[];
}

export function repeatedValues(values: readonly (string | null)[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const value of values) {
    if (value === null) continue;
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated];
}

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

/**
 * Reads every spend rk from the transaction bytes and decrypts every output with the given keys
 * (as recipient with the IVK, or as sender with the OVK) to recover its commitment trapdoor rcm.
 * A correct builder draws a fresh rcm per output and a fresh re-randomizer per spend,
 * so neither list may contain a repeated value.
 */
export async function inspectRandomness(
  transactionHex: string,
  keys: readonly InMemorySpendingKey[],
  Viewer: ViewerClass,
): Promise<RandomnessReport> {
  const transaction = readSaplingTransaction(transactionHex);
  const rks = transaction.spends.map((spend) => spend.rk);
  const viewingKeys = await Promise.all(
    keys.map(async (key) => key.getSaplingViewingKeyProvider()),
  );
  const rcms: (string | null)[] = [];
  for (const output of transaction.outputs) {
    const diff = { root: transaction.root, commitments_and_ciphertexts: [output], nullifiers: [] };
    const provider = {
      getSaplingDiffByContract: async () => structuredClone(diff),
    } as unknown as TzReadProvider;
    let rcm: string | null = null;
    for (const viewingKey of viewingKeys) {
      const viewer = new Viewer(viewingKey, { contractAddress: 'KT1-not-read' }, provider);
      const raw = await viewer.getIncomingAndOutgoingTransactionsRaw();
      const found = raw.incoming[0] ?? raw.outgoing[0];
      if (found) {
        rcm = hex(found.randomCommitmentTrapdoor);
        break;
      }
    }
    rcms.push(rcm);
  }
  return {
    spends: rks.length,
    outputs: rcms.length,
    rks,
    rcms,
    repeatedRks: repeatedValues(rks),
    repeatedRcms: repeatedValues(rcms),
  };
}
