# Taquito 25.2.0 randomness evidence, 3 December 2026

`@taquito/sapling` 25.2.0 from npm, Node 24.23.0, Octez 25.3 `octez-client` with SHA-256 `2e03901d…511b63`, Tallinn mockup `PtTALLiNtPec7mE7yY4m3k26J8Qukef3E3ehzhfXgFZKGtDdAXu`, canonical Sapling parameters from `pnpm sapling:setup`.

## What ran

`pnpm test:proofs` runs `src/sapling/randomness.proof.test.ts` once with `outputOrder` omitted and once with `randomized`. Each run creates a fresh privacy pool in an Octez mockup and builds five real transactions with the SDK and its WASM prover:

| Step                                                    | Spends | Outputs |
| ------------------------------------------------------- | ------ | ------- |
| Shield 6 to Alice and 4 to Bob                          | 0      | 2       |
| Shield 5 more to Alice                                  | 0      | 1       |
| Alice pays Bob 3, change 3                              | 1      | 2       |
| Alice pays the unrelated key 7 from two notes, change 1 | 2      | 2       |
| Bob withdraws 2, change 2                               | 1      | 1       |

For every transaction the test reads each spend's `rk` from the bytes and decrypts each output with the fixture keys to get its commitment trapdoor. Octez applied all ten transactions. Final viewing-key balances are Alice 1, Bob 5 and the unrelated key 7 test XTZ. The pool holds 13 and the public recipient received 2.

`default-order.json` and `randomized-order.json` hold every transaction, operation hash, `rk` list and the final public snapshot. `pnpm test` decrypts them again in `src/sapling/evidence-randomness.test.ts`.

## Red, then green

- `proofs-red-d2915a1b.log`: the same test against the previously vendored `d2915a1b` build fails in both modes. The two-output shield, the payment with change and the two-input payment share one rcm across their outputs, and the two-input payment shows the same `rk` twice.
- `evidence-check-red-before-stale-marking.log`: the evidence check, run before `stale.json` existed, fails on 10 of the 13 older files that contain transactions. The other three hold single-output shields.
- `proofs-green-25.2.0.log`: both modes pass on 25.2.0 and every value is distinct.

## Not rerun

The browser evidence was not regenerated. Playwright browsers are not installed on this machine. With them installed, these commands repeat it:

```sh
pnpm exec playwright install chromium firefox webkit
PORT=4194 PAGES_BASE_PATH=/proof-lab/ pnpm test:sapling
PORT=4195 pnpm experiment:order:browser
```

The older browser proof files hold a one-output shield with no spend, so they carry no reused value. The older browser pool files record pool snapshots but not transaction bytes, so the check cannot group their outputs by transaction. Their Alice to Bob payment came from `d2915a1b` and shares one rcm between payment and change. See [the index](../README.md).
