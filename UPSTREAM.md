# Upstream

- Package: `dsh-search-tools` (upstream); local package: `@Kinsman4249/dsh-search-tools`
- Pinned version: `0.1.11`
- Upstream source: https://github.com/ThzxxArt/dsh-search-tools
- Baseline tag: `upstream/0.1.11`
- Pristine tarball: `dsh-search-tools-0.1.11.tgz`
- npm shasum: `12199c685f487b05a5fdbc3cff16d9a72fc5ea1f`
- npm integrity:
  `sha512-LdIQtqYAgAQmz[...]7Pd65OX1dgWKA==`
- Local changes: current `main` declares `engines.dsh` and DSH peer ranges for
  `^0.4.0-rc.1` only; client inject key `remote.credentials` migrated to
  `remote:credentials` (`patches/remote-credentials-colon.patch`). The
  `ctx.remote.credentials` property access stays dotted.
- Legacy branch `linux-0.3` holds pristine `0.1.11` (tag `upstream/0.1.11`)
  with the old dot key and old ranges for Linux web on DSH
  0.3.0-rc.4/rc.5.

Refresh only when a DSH update causes an incompatibility:

1. Download the new package with `npm pack dsh-search-tools@<version>`.
2. Extract it and replace package files while keeping `AGENTS.md`,
   `UPSTREAM.md`, `patches/`, and `scripts/`.
3. Commit the new baseline and tag it `upstream/<version>`.
4. Reapply `patches/*.patch` (`remote-credentials-colon.patch`).
5. Run `pnpm install`; follow upstream build/test steps when source changes.
6. Update compatibility fields and `UPSTREAM.md`, then commit/push.

Retain upstream `LICENSE` and attribution.
