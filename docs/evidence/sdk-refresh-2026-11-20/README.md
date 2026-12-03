# SDK refresh evidence, 20 November 2026

> **Stale.** This run used a Taquito source build at `d2915a1b` (2026-11-19), seven commits before the fix for [GHSA-6r9w-cxjj-5776](https://github.com/ecadlabs/taquito/security/advisories/GHSA-6r9w-cxjj-5776). That build draws one commitment trapdoor (rcm) per transaction and one spend re-randomizer per call. Every multi-output transaction in `protocol/` shares one rcm across its outputs. The two-input spends in `current-default-output-order-evidence.json` and `current-randomized-output-order-evidence.json` show the same `rk`. The position measurements use mocked cryptography and still describe output order. Do not use these transactions as examples of correct Sapling construction. See [the evidence index](../README.md) for the current run.

The write-up for this run is [docs/sdk-refresh-2026-11-20.md](../../sdk-refresh-2026-11-20.md). `evidence-hashes.json` lists the files as archived; this notice was added afterwards.
