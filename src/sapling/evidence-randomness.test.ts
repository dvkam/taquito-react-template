// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { InMemorySpendingKey, SaplingTransactionViewer } from '@taquito/sapling';
import { beforeAll, describe, expect, it } from 'vitest';
import { fixture } from './fixture';
import { inspectRandomness } from './randomness';
import { readSaplingTransaction } from './sapling-wire';

const evidenceRoot = join(import.meta.dirname, '../../docs/evidence');
const status = JSON.parse(readFileSync(join(evidenceRoot, 'stale.json'), 'utf8')) as {
  advisory: string;
  directories: string[];
  filesWithReuse: string[];
};

function jsonFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return jsonFiles(path);
    return entry.name.endsWith('.json') ? [path] : [];
  });
}

function transactions(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(transactions);
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) =>
    key === 'transactionHex' && typeof item === 'string' ? [item] : transactions(item),
  );
}

const files = jsonFiles(evidenceRoot)
  .map((path) => relative(evidenceRoot, path).split('\\').join('/'))
  .map((name) => ({
    name,
    stale: status.directories.some((directory) => name.startsWith(directory + '/')),
    transactions: [
      ...new Set(transactions(JSON.parse(readFileSync(join(evidenceRoot, name), 'utf8')))),
    ],
  }))
  .filter((file) => file.transactions.length > 0);

let keys: InMemorySpendingKey[] = [];
beforeAll(async () => {
  keys = await Promise.all(
    Object.values(fixture.mnemonics).map(async (mnemonic) =>
      InMemorySpendingKey.fromMnemonic(mnemonic),
    ),
  );
});

async function reuse(file: (typeof files)[number]) {
  const found: string[] = [];
  for (const [index, transactionHex] of file.transactions.entries()) {
    const report = await inspectRandomness(transactionHex, keys, SaplingTransactionViewer);
    expect(
      report.rcms,
      `${file.name} transaction ${index} has an output no fixture key reads`,
    ).not.toContain(null);
    if (report.repeatedRks.length)
      found.push(`transaction ${index}: ${report.spends} spends share rk`);
    if (report.repeatedRcms.length)
      found.push(`transaction ${index}: ${report.outputs} outputs share rcm`);
  }
  return found;
}

describe('committed Sapling evidence', () => {
  it('includes current evidence with multi-output and multi-spend transactions', () => {
    const parsed = files
      .filter((file) => !file.stale)
      .flatMap((file) => file.transactions.map(readSaplingTransaction));
    expect(parsed.some((transaction) => transaction.spends.length >= 2)).toBe(true);
    expect(parsed.some((transaction) => transaction.outputs.length >= 2)).toBe(true);
  });

  it.each(files.filter((file) => !file.stale).map((file) => [file.name, file] as const))(
    '%s uses a fresh rcm per output and a fresh rk per spend',
    async (_name, file) => {
      expect(await reuse(file)).toEqual([]);
    },
    60_000,
  );
});

describe('stale Sapling evidence', () => {
  it.each(status.directories)('%s carries a stale notice naming the advisory', (directory) => {
    const notice = readFileSync(join(evidenceRoot, directory, 'README.md'), 'utf8');
    expect(notice).toMatch(/^> \*\*Stale\.\*\*/m);
    expect(notice).toContain(status.advisory);
  });

  it('lists exactly the stale files whose transactions reuse rcm or rk', async () => {
    const flagged: string[] = [];
    for (const file of files.filter((item) => item.stale))
      if ((await reuse(file)).length) flagged.push(file.name);
    expect(flagged.sort()).toEqual([...status.filesWithReuse].sort());
  }, 120_000);
});
