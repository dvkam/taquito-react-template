# Evidence index

| Directory                     | Taquito build                           | Status  |
| ----------------------------- | --------------------------------------- | ------- |
| `sdk-25.2.0-2026-12-03/`      | `@taquito/sapling` 25.2.0 from npm      | current |
| `sdk-refresh-2026-11-20/`     | source build `d2915a1b`                 | stale   |
| `sapling-refresh-2026-10-28/` | source builds `e9a573bb` and `179d34c3` | stale   |

The current run covers real transactions applied by Octez in Node. The browser runs were not repeated; [its README](sdk-25.2.0-2026-12-03/README.md) lists the commands.

## Why the older runs are stale

Both runs used Taquito builds from before the fix for [GHSA-6r9w-cxjj-5776](https://github.com/ecadlabs/taquito/security/advisories/GHSA-6r9w-cxjj-5776), which shipped in `@taquito/sapling` 25.1.3 and 25.2.0. Those builds drew one commitment trapdoor (rcm) per transaction and one spend re-randomizer per call:

- All outputs of a transaction share rcm. A recipient who decrypts their own note learns the trapdoor of the other outputs and can test guesses of their amount and address. In the lab's Alice to Bob payment of 3 with change 7, Bob can confirm Alice's change.
- All spends of a transaction show the same `rk` on chain. Anyone can see that the inputs were authorized by one key.

The output-position measurements in these runs use mocked cryptography and still describe output order. Protocol acceptance still holds: Octez accepts transactions with reused randomness. The transactions are not examples of correct construction.

## Automated check

`src/sapling/evidence-randomness.test.ts` runs with `pnpm test`. It parses every `transactionHex` under this directory, reads each spend's `rk` from the bytes, and decrypts each output with the published fixture keys to recover its rcm. Evidence outside the stale directories must have distinct values. For the stale directories, `stale.json` lists the files that show reuse, and the test fails if that list drifts.
