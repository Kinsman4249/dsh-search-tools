# AGENTS.md

dsh-search-tools is a pinned copy of upstream npm package dsh-search-tools@0.1.11; the local package name is `@Kinsman4249/dsh-search-tools`.
Upstream source repo: https://github.com/ThzxxArt/dsh-search-tools.
Baseline tag: upstream/0.1.11.

Commands:
  pnpm install
  node --check lib/index.js
  # Upstream build/test commands when source changes are made:
  # pnpm build, pnpm test

Install into DSH:
  dsh plugin --profile <profile> add ~/github/dsh-search-tools
  or plugin_manager install_bundle with the absolute repo path.

Do not auto-update from npm. Refresh only when a DSH update causes an incompatibility:
  scripts/refresh-npm.sh <new-version>
  reapply patches/*.patch
  pnpm install
  pnpm build / pnpm test when source changes
  update compatibility fields
  commit and tag the new baseline

Supply chain:
- Pin exact versions; keep pnpm-lock.yaml.
- Review install/build scripts and all third-party code for malicious code
  before the first run.
- Check the code for malware every time a new version is downloaded from npm,
  git, or any other source, before running it.
- Never run an automatic latest update.

## Upstream research tools
- `UPSTREAM_TOOLS.md` and `docs/upstream-tools.json` record every third-party source used or evaluated by the deep-research integration.
- Before changing a pin, review the new upstream version for malware, telemetry, credential logging, and unexpected network calls; then rerun the relevant tests and update both notes files.
- Do not auto-update Hound, SearXNG, SerpApi/SearchApi, agent-vm, or any lateral provider. Hound is pinned external code; it is not ported or vendored.
- `wishlist.md` is the exhaustive Stage 3+ backlog. Live-test pruning removes candidates from the live path, not from the record.

Boundaries:
- Keep AGENTS.md, UPSTREAM.md, patches/, scripts/ repo-owned.
- Keep LICENSE and upstream attribution.
- The npm tarball carries built `lib/`; upstream source/build configs are not
  in the tarball. Fetch upstream when a source change needs a build.
- Current `main` targets DSH 0.4.0-rc.1: `engines.dsh` and DSH peer ranges are
  `^0.4.0-rc.1` only; client inject key `remote.credentials` migrated to
  `remote:credentials` in `patches/remote-credentials-colon.patch`. DSH 0.4
  still silently normalizes dotted associated keys, but the compatibility layer
  is temporary.
- Legacy branch `linux-0.3` holds pristine `0.1.11` (tag `upstream/0.1.11`) for
  Linux web on DSH 0.3.0-rc.4/rc.5.
