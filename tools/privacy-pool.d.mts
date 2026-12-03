import type { PoolSnapshot } from '../src/sapling/pool-protocol';

export type MockupSnapshot = PoolSnapshot & {
  protocol: string;
  storage: unknown;
  depositedMutez: string;
  uncertain: boolean;
};
export type SubmitResult = {
  accepted: boolean;
  operationHash?: string;
  reason?: string;
  snapshot: MockupSnapshot;
};
export function createPool(): Promise<{
  snapshot(): Promise<MockupSnapshot>;
  submit(input: {
    version: number;
    transactionHex: string;
    amountMutez: string;
  }): Promise<SubmitResult>;
}>;
