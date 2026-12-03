import { readSaplingTransaction } from './sapling-wire';

// Used only by the local experiment, which fixes the memo size at eight bytes.
export function readOrderTransaction(hex: string) {
  const { spends: _spends, ...transaction } = readSaplingTransaction(hex);
  if (transaction.slices.some(({ payloadLength }) => payloadLength !== 79))
    throw new Error('Expected the memo-8 ciphertext length');
  return transaction;
}
