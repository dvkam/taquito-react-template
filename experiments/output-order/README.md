# Local output-order experiment

The playground and this experiment use the published `@taquito/sapling` 25.2.0 package. Output ordering shipped in [Taquito PR #3499](https://github.com/ecadlabs/taquito/pull/3499). This harness compares the same installed package with omitted `outputOrder`, explicit `preserve`, and explicit `randomized` modes.

## Current proof and privacy checks

Use Linux x64, Node 24 and the pinned pnpm version:

```sh
pnpm install --frozen-lockfile
pnpm sapling:setup
pnpm experiment:order:measure
PORT=4195 pnpm experiment:order:browser
```

`experiment:order:measure` writes the construction corpus to `.cache/output-order-current/privacy/`. The 4,096-sample corpus per mode and output count uses mocked proof and encryption work, including a constant `randR`. It measures only output position. It cannot see commitment trapdoor or spend randomizer reuse; `pnpm test:proofs` checks those on real transactions.

`experiment:order:browser` builds the browser bundle into `.cache/output-order-current/browser-dist` and runs five Chromium scenarios against pinned Octez 25.3/Tallinn. They exercise omitted/default, preserve and randomized modes, later spending of moved change, exact spends, multiple recipients, Unicode memos and literal withdrawal recipient bytes. Reordered signed outputs and altered recipients must be rejected without changing state. Preparation retries select moved cases for compatibility coverage only; they are excluded from the unbiased privacy corpus. Raw evidence is under `test-results/output-order-current`.

## Historical evidence

The October and November reports were produced with Taquito builds that reused one commitment trapdoor per transaction and one spend randomizer per call ([GHSA-6r9w-cxjj-5776](https://github.com/ecadlabs/taquito/security/advisories/GHSA-6r9w-cxjj-5776)). Their position percentages still describe output order, but their transactions are not examples of correct Sapling construction. See [the evidence index](../../docs/evidence/README.md).

## Ordinary playground compatibility

```sh
PAGES_BASE_PATH=/proof-lab/ VITE_SAPLING_LAB=1 pnpm build
pnpm test:compat
pnpm verify:pool-session
PORT=4194 PAGES_BASE_PATH=/proof-lab/ pnpm test:browser
```

These checks are separate from output-order privacy measurements. The ordinary app preserves output order. Published fixture keys provide no secrecy, and these checks do not establish public-network or real-wallet validation.
