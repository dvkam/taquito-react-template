# Taquito React template

A React starter for connecting a Tezos wallet, sending test XTZ, and calling a counter contract on Shadownet.

## Local Sapling proof experiment

The local branch includes a real browser-worker proof lab with an independent Octez checker. It uses the published `@taquito/sapling` 25.2.0. Read [setup, operation, and verification instructions](docs/sapling-experiment.md). The proof-only mode uses disposable public fixture keys and submits no transaction. The funded local cycle is described below. Its verifier runs only through the local experiment server.

The lab is only built with `VITE_SAPLING_LAB=1`. Without it, as on GitHub Pages, the app has no lab button, chunks, workers or WASM; `tools/check-lab-gate.mjs` checks this after every build.

## Run locally

Use Node 24 and pnpm 12.14.0. The repository pins both versions.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. Connect a Shadownet wallet. Test tokens have no monetary value. The counter is shared with other users. See [the counter configuration and deployment guide](docs/counter.md).

## Build and checks

```sh
pnpm build
pnpm preview
```

The build runs type-aware Oxlint, Oxfmt, strict TypeScript checks for the app and tools, Vitest tests, Vite's production build and the lab gate check. GitHub Actions runs the same command on pushes and pull requests, then builds once more with the lab. Wallet tests use controlled responses and need no account or private key of your own. The Sapling tests and the lab use the three published BIP39 test mnemonics in `src/sapling/fixture.ts`; never fund those accounts.

`pnpm test:proofs` is separate because it needs `pnpm sapling:setup` (Octez and about 49 MiB of proving parameters) and takes about ten minutes. It builds real Sapling transactions and checks that each output has its own commitment trapdoor and each spend its own `rk`.

Use `pnpm test`, `pnpm check`, or `pnpm format` for individual tasks. `pnpm-workspace.yaml` enables automatic deduplication. Keep `pnpm-lock.yaml` committed.

## Code structure

- `src/Wallet.ts` owns the SDK instances, account subscription, network validation, and confirmed writes.
- `src/useWalletSession.ts` manages display state and rejects stale results after account changes.
- `src/transfer.ts` validates addresses and converts decimal XTZ to exact mutez.
- `src/network.ts` configures Shadownet and the verified counter address.
- `src/App.tsx` contains accessible wallet, transfer, and counter controls.

Balances and counter values remain decimal strings. Conflicting writes share a pending guard. A failed read after a confirmed write does not erase the operation receipt or trigger another write.

The wallet controls use Taquito's supported wallet exports and default pairing UI. The Sapling lab contains published disposable spending keys for its local tests. They are not wallet credentials. Never put keys into a Vite environment variable, since those values can enter the browser bundle.

## React Compiler and browser support

The Vite React plugin uses the experimental native Oxc React Compiler. `oxc-transform-react` is pinned to the plugin's compatible version. Oxlint handles static checks; the compiler generates memoization. Compiler diagnostics are enabled during development and builds.

Vite targets ES2023-capable browsers. Buffer, stream, and util compatibility support remains for the wallet dependency graph. The app uses `globalThis` rather than a synthetic global object.

## Dependency maintenance

Refresh compatible dependencies with `pnpm update`, then run `pnpm build` and `pnpm audit`. Do not force a major transitive override solely to clear the audit count. The current wallet dependency tree still includes advisories for `decode-uri-component` and `elliptic`. The decoder's patched release changes module format, and elliptic has no patched release. Track upstream fixes and assess affected APIs before adding an override.

The wallet libraries still account for most of the production bundle. Splitting them into a chunk does not remove their download cost when restoring a wallet on startup.

## GitHub Pages

Live demo: [dvkam.github.io/taquito-react-template](https://dvkam.github.io/taquito-react-template/).

The Pages workflow deploys pushes to `master` after the full build and checks pass. It can also be run manually from that branch. It does not set `VITE_SAPLING_LAB`, so the deployed site has no Sapling lab. The workflow uses GitHub Pages metadata to set the asset base path, while local development keeps `/`.

To build the Pages layout locally:

```sh
PAGES_BASE_PATH=/taquito-react-template/ pnpm build
PAGES_BASE_PATH=/taquito-react-template/ pnpm preview
```

GitHub Pages must use the GitHub Actions publishing source. Deployments use the `github-pages` environment and GitHub's short-lived deployment token. No separate deployment secret is required.

### Funded local Sapling cycle

The Sapling lab also has a **Run local payment cycle** control. It creates an isolated local Octez pool, shields 10 test XTZ, privately sends 3 to Bob and withdraws 2. The result reports Alice's 7, Bob's 1, contract backing of 8 and a recipient payout of 2, with payer fees and storage costs separate. It uses published disposable identities and no public network.

See [the local pool guide](docs/sapling-pool.md) for setup and independent acceptance checks, and [the privacy experiment](docs/sapling-privacy.md) for the observer model and limits on anonymity claims.

### Output-order privacy experiment

The local [output-order experiment](experiments/output-order/README.md) compares omitted, preserve and randomized modes in the installed `@taquito/sapling` 25.2.0. Its mocked position measurements and real protocol compatibility checks are separate. Output ordering shipped in [Taquito PR #3499](https://github.com/ecadlabs/taquito/pull/3499). The ordinary app keeps the default preserved order. Read the [historical results](docs/sapling-output-order-experiment.md) for the scope and limits.

### Inspect the funded cycle

The local cycle has separate Public observer, Alice, and Bob reports. See [perspective usage](docs/sapling-perspectives.md) and [executed evidence](docs/sapling-perspectives-evidence.md). The selector uses published demo keys and provides no access control.

The [evidence index](docs/evidence/README.md) lists every run and its status. The [28 October refresh](docs/evidence/sapling-refresh-2026-10-28/README.md) and the [November SDK refresh](docs/sdk-refresh-2026-11-20.md) used Taquito builds affected by [GHSA-6r9w-cxjj-5776](https://github.com/ecadlabs/taquito/security/advisories/GHSA-6r9w-cxjj-5776) and are kept as stale records.
