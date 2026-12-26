# AGENTS.md

dsh-search-tools is a pinned copy of npm package dsh-search-tools@0.1.11.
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
  reapply patches/*.patch (none yet)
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

Boundaries:
- Keep AGENTS.md, UPSTREAM.md, patches/, scripts/ repo-owned.
- Keep LICENSE and upstream attribution.
- The npm tarball carries built `lib/`; upstream source/build configs are not
  in the tarball. Fetch upstream when a source change needs a build.
- Local changes: none yet.
