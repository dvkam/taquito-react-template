# Privacy scope and next experiment

The funded cycle tests accounting and Sapling execution. Published fixture seeds provide no secrecy. The local verifier can also observe submission timing and network requests. This run cannot establish an anonymity set or comparative unlinkability.

## What this implementation reduces

All outer operations use one independent public bootstrap payer. Alice and Bob hold separate Sapling keys in a browser worker. Their Sapling keys do not sign outer Tezos operations. The withdrawing recipient differs from the payer. This avoids requiring Bob to fund an outer-operation account just to withdraw in the local flow. It is not a production relayer and does not hide who funds that payer.

An unrelated recipient viewing key must recover zero owned notes. Alice retains legitimate outgoing viewing access to the transfer she sent. Viewing-only entry does not fetch proving parameters. These are tested properties of access to data, not a comparison with Tornado's anonymity.

## Randomness per output and spend

Each Sapling output commits to its value and recipient with a random commitment trapdoor (rcm). Each spend publishes a re-randomized verification key `rk`, derived from the spender's key and a fresh randomizer. The lab uses `@taquito/sapling` 25.2.0, which draws a new rcm for every output and a new randomizer for every input.

Taquito 25.1.2 and older, and 25.2.0-beta0 to beta4, drew one rcm per transaction and one randomizer per call ([GHSA-6r9w-cxjj-5776](https://github.com/ecadlabs/taquito/security/advisories/GHSA-6r9w-cxjj-5776), fixed in 25.1.3 and 25.2.0). Two effects follow:

- A recipient who decrypts their own note learns the rcm of every other output in the same transaction and can test guesses of those amounts and addresses. In the lab's payment of 3 with change 7, Bob could confirm Alice's change.
- All spends in a transaction show the same `rk`, so anyone can see that one key authorized every input.

Earlier evidence in this branch was produced with such builds; see [the evidence index](evidence/README.md). `pnpm test` checks the committed evidence and `pnpm test:proofs` checks freshly built transactions: every output trapdoor and every spend `rk` in a transaction must be distinct.

## What remains visible

The contract, payer, deposit amount, withdrawal amount and public recipient remain visible. Serialized sizes expose input/output counts. Timing, network metadata and a small participant set can support correlation. One Alice/Bob round trip is especially easy to correlate even if its note contents are encrypted.

## A measurable anonymity experiment

Use a public-chain observer with access to operation sender, time, amount, size and recipient, but no viewing keys or network/service logs. Separately test a stronger observer with service timing logs. Define the observer before collecting results.

Compare the same synthetic multi-person transaction workload with direct persona fee payers, then an independent shared payer. Later compare immediate submission with a documented randomized-delay policy and consistent transaction shapes. Never represent a deliberately weakened comparison as Tornado's actual behavior. Run matched workloads and fixed seeds, preserving correctness and withdrawal-recipient binding.

Measure remaining candidate senders for each withdrawal, top-choice linkage accuracy against held-out ground truth, and the effect of amount and timing filters. Report workload size, assumptions, distributions, failures and confidence intervals. A larger candidate set in this experiment supports only that stated observer/workload result. It does not establish cryptographic security or superiority to Tornado Nova.

Before making an advantage claim, implement the compared policies, retain an unmodified baseline, reproduce the result and include an amount/timing counterexample. Larger independent participation, external analysis and deployment-specific network behavior remain outside this local milestone.

## Output-order experiment

By default the Taquito builder creates recipient outputs in request order and appends a change output last when change is needed. Input selection follows incoming-note order until the requested amount is covered. This is source evidence, not a measured deanonymization result. See [the 25.2.0 transaction builder](https://github.com/ecadlabs/taquito/blob/v25.2.0/packages/taquito-sapling/src/sapling-tx-builder/sapling-transactions-builder.ts) and [input selection](https://github.com/ecadlabs/taquito/blob/v25.2.0/packages/taquito-sapling/src/taquito-sapling.ts).

A bounded candidate is to shuffle recipient and change outputs before creating the binding signature, using suitable randomness. Compare output-position classification against the unchanged builder on a matched workload with independently known ownership. Confirm every proof with Octez, preserve sums and memos, and test exact-spend transactions where no change exists. Variable input/output counts and timing remain visible. A successful result would demonstrate removal of that deterministic position signal relative to this Taquito baseline, not an overall anonymity advantage over Tornado.

The opt-in policy shipped in [Taquito PR #3499](https://github.com/ecadlabs/taquito/pull/3499). The ordinary lab keeps the default preserved order. See the [current experiment](../experiments/output-order/README.md) for separate default/preserve/randomized comparisons. The [November refresh](sdk-refresh-2026-11-20.md) position measurements still hold, but its transactions came from a build with the rcm and `rk` reuse described above.
