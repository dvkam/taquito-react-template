// @vitest-environment node
// Real proofs and a local Octez mockup. Run `pnpm sapling:setup`, then `pnpm test:proofs`.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  InMemorySpendingKey,
  SaplingToolkit,
  SaplingTransactionViewer,
  initSapling,
  preloadSaplingParams,
} from '@taquito/sapling';
import type { TzReadProvider } from '@taquito/taquito';
import { beforeAll, describe, expect, it } from 'vitest';
import { createPool, type MockupSnapshot } from '../../tools/privacy-pool.mjs';
import { fixture } from './fixture';
import { inspectRandomness, type RandomnessReport } from './randomness';

const root = join(import.meta.dirname, '../..');
const cache = join(root, '.cache/sapling');
const evidenceDirectory = join(root, 'test-results/randomness');

let keys: { alice: InMemorySpendingKey; bob: InMemorySpendingKey; unrelated: InMemorySpendingKey };
let address: { alice: string; bob: string; unrelated: string };

beforeAll(async () => {
  for (const file of ['octez-client', 'zcash-params/sapling-spend.params'])
    if (!existsSync(join(cache, file))) throw new Error('Run pnpm sapling:setup first.');
  await initSapling({
    params: {
      spendParamsPath: join(cache, 'zcash-params/sapling-spend.params'),
      outputParamsPath: join(cache, 'zcash-params/sapling-output.params'),
      spendParamsSha256: fixture.spendHash,
      outputParamsSha256: fixture.outputHash,
    },
  });
  await preloadSaplingParams();
  const key = async (mnemonic: string) => InMemorySpendingKey.fromMnemonic(mnemonic);
  const [alice, bob, unrelated] = await Promise.all([
    key(fixture.mnemonics.alice),
    key(fixture.mnemonics.bob),
    key(fixture.mnemonics.unrelated),
  ]);
  keys = { alice, bob, unrelated };
  const of = async (spendingKey: InMemorySpendingKey) =>
    (await (await spendingKey.getSaplingViewingKeyProvider()).getAddress()).address;
  address = { alice: await of(alice), bob: await of(bob), unrelated: await of(unrelated) };
}, 120_000);

describe.each([['default'], ['randomized']] as const)('%s output order', (outputOrder) => {
  it('draws a fresh rcm for every output and a fresh rk for every spend', async () => {
    const pool = await createPool();
    let snapshot: MockupSnapshot = await pool.snapshot();
    const provider = new Proxy(
      {},
      {
        get(_target, property) {
          if (property === 'getChainId') return async () => snapshot.chainId;
          if (property === 'getSaplingDiffByContract')
            return async () => structuredClone(snapshot.diff);
          throw new Error(`Unexpected read: ${String(property)}`);
        },
      },
    ) as TzReadProvider;
    const toolkit = (key: InMemorySpendingKey) =>
      new SaplingToolkit(
        { saplingSigner: key },
        {
          contractAddress: snapshot.contractAddress,
          memoSize: fixture.memoSize,
          ...(outputOrder === 'randomized' ? { outputOrder } : {}),
        },
        provider,
      );
    const steps = [
      {
        action: 'shield to two recipients',
        amountMutez: '10000000',
        spends: 0,
        outputs: 2,
        build: () =>
          toolkit(keys.alice).prepareShieldedTransaction([
            { to: address.alice, amount: 6_000_000, mutez: true, memo: 'seed A' },
            { to: address.bob, amount: 4_000_000, mutez: true, memo: 'seed B' },
          ]),
      },
      {
        action: 'shield a second note',
        amountMutez: '5000000',
        spends: 0,
        outputs: 1,
        build: () =>
          toolkit(keys.alice).prepareShieldedTransaction([
            { to: address.alice, amount: 5_000_000, mutez: true, memo: 'seed C' },
          ]),
      },
      {
        action: 'transfer with change',
        amountMutez: '0',
        spends: 1,
        outputs: 2,
        build: () =>
          toolkit(keys.alice).prepareSaplingTransaction([
            { to: address.bob, amount: 3_000_000, mutez: true, memo: 'pay é' },
          ]),
      },
      {
        action: 'two-input transfer with change',
        amountMutez: '0',
        spends: 2,
        outputs: 2,
        build: () =>
          toolkit(keys.alice).prepareSaplingTransaction([
            { to: address.unrelated, amount: 7_000_000, mutez: true, memo: 'two in' },
          ]),
      },
      {
        action: 'withdraw with change',
        amountMutez: '0',
        spends: 1,
        outputs: 1,
        build: () =>
          toolkit(keys.bob).prepareUnshieldedTransaction({
            to: snapshot.recipient,
            amount: 2_000_000,
            mutez: true,
          }),
      },
    ];
    const records: (RandomnessReport & {
      action: string;
      transactionHex: string;
      operationHash: string | undefined;
    })[] = [];
    for (const step of steps) {
      const transactionHex = await step.build();
      const report = await inspectRandomness(
        transactionHex,
        Object.values(keys),
        SaplingTransactionViewer,
      );
      expect([report.spends, report.outputs], step.action).toEqual([step.spends, step.outputs]);
      expect(report.rcms, step.action).not.toContain(null);
      const result = await pool.submit({
        version: snapshot.version,
        transactionHex,
        amountMutez: step.amountMutez,
      });
      expect(result.accepted, step.action).toBe(true);
      snapshot = result.snapshot;
      records.push({
        action: step.action,
        operationHash: result.operationHash,
        transactionHex,
        ...report,
      });
    }
    const balances = await Promise.all(
      Object.values(keys).map(async (key) =>
        (await toolkit(key).getSaplingTransactionViewer()).getBalance(),
      ),
    );
    expect(balances.map((balance) => balance.toFixed())).toEqual(['1000000', '5000000', '7000000']);
    expect([snapshot.poolMutez, snapshot.recipientMutez]).toEqual(['13000000', '2000000']);
    const sapling = JSON.parse(
      await readFile(join(root, 'node_modules/@taquito/sapling/package.json'), 'utf8'),
    ) as { version: string };
    await mkdir(evidenceDirectory, { recursive: true });
    await writeFile(
      join(evidenceDirectory, `${outputOrder}-order.json`),
      JSON.stringify(
        {
          outputOrder,
          sdk: `@taquito/sapling ${sapling.version}`,
          node: process.version,
          protocol: snapshot.protocol,
          steps: records.map(({ rcms: _rcms, ...record }) => record),
          balances: { alice: '1000000', bob: '5000000', unrelated: '7000000' },
          public: snapshot,
        },
        null,
        2,
      ) + '\n',
    );
    // Checked last so a reused value still leaves the full run on disk for inspection.
    expect(
      records.flatMap((record) => [
        ...record.repeatedRcms.map(() => `${record.action}: outputs share rcm`),
        ...record.repeatedRks.map(() => `${record.action}: spends share rk`),
      ]),
    ).toEqual([]);
  }, 900_000);
});
