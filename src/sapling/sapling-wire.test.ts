import { Buffer } from 'buffer';
import { describe, expect, it } from 'vitest';
import { repeatedValues } from './randomness';
import { readSaplingTransaction } from './sapling-wire';

const u32 = (value: number) => {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
};
const spend = (rk: number) =>
  Buffer.concat([
    Buffer.alloc(32, 0xc0),
    Buffer.alloc(32, 0xd0 + rk),
    Buffer.alloc(32, rk),
    Buffer.alloc(192),
    Buffer.alloc(64),
  ]);
const transaction = (...rks: number[]) => {
  const spends = Buffer.concat(rks.map(spend));
  return Buffer.concat([
    u32(spends.length),
    spends,
    u32(0),
    Buffer.alloc(64),
    Buffer.alloc(8),
    Buffer.alloc(32, 0xee),
    u32(0),
  ]).toString('hex');
};

describe('Sapling wire parser', () => {
  it('reads cv, nullifier and rk from each 352-byte spend description', () => {
    const parsed = readSaplingTransaction(transaction(1, 2));
    expect(parsed.spends).toEqual([
      { cv: 'c0'.repeat(32), nf: 'd1'.repeat(32), rk: '01'.repeat(32) },
      { cv: 'c0'.repeat(32), nf: 'd2'.repeat(32), rk: '02'.repeat(32) },
    ]);
    expect(parsed.root).toBe('ee'.repeat(32));
  });

  it('rejects a spend section that is not a whole number of descriptions', () => {
    const bytes = Buffer.from(transaction(1), 'hex');
    bytes.writeUInt32BE(351);
    expect(() => readSaplingTransaction(bytes.toString('hex'))).toThrow(
      'Invalid spend descriptions',
    );
  });
});

describe('repeated randomness', () => {
  it('reports values that occur more than once and ignores unreadable outputs', () => {
    expect(repeatedValues(['a', 'b', null, null])).toEqual([]);
    expect(repeatedValues(['a', 'b', 'a', 'a'])).toEqual(['a']);
    const parsed = readSaplingTransaction(transaction(7, 7));
    expect(repeatedValues(parsed.spends.map((item) => item.rk))).toEqual(['07'.repeat(32)]);
  });
});
