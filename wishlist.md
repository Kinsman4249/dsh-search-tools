# Stage 3+ wishlist and live-test backlog

This is the exhaustive list of search, fetch, archive, dataset, scholarly, community, official, and browser sources discussed for the deep-research plugin. It is ranked by expected useful-result yield and reasonable response time. Candidates stay listed after pruning; pruning removes them from the live path, not from this record.

## Rank 1: implemented in this pass

1. Stage 1 narrow private search: trusted SearXNG, DuckDuckGo, Brave.
2. Direct fetch and page-declared alternatives: AMP, print, mobile, canonical, text-only, RSS/Atom, sitemap/robots, JSON/API endpoints, oEmbed, OpenGraph/JSON-LD, site search, GitHub repos/issues, docs mirrors, syndication feeds.
3. Dead-link and archive ladder: Wayback availability/CDX, Common Crawl index, archive.today/archive.ph through Edge, configured Jina Reader.
4. Hound external MCP `smart_search` for Stage 2.
5. Public SearXNG round-robin pool for Stage 2.
6. SerpApi and SearchApi.io REST adapters for Stage 2 (Google/Yandex/Baidu and other engines).
7. Targeted dataset/dump lookup: Hugging Face Hub and datasets-server, GitHub repository/code search, Internet Archive item search.
8. High-yield scholarly APIs: DOI resolver, Crossref, OpenAlex, arXiv, PubMed/Europe PMC.
9. Edge VM and vision subagent for page challenges, archive.ph, and Stage 3 Google/Yandex/Baidu search.
10. Non-blocking fan-out offer and automatic approved run.

## Rank 2: implement after live tests if gaps remain

- Memento Time Travel if reachable.
- URLScan historical scans.
- Internet Archive advanced metadata search.
- Unpaywall with configured email.
- Semantic Scholar.
- CORE.
- Open Library.
- Wikidata.
- Wikipedia API.
- Stack Exchange API.
- Hacker News Algolia.
- Reddit JSON.
- GDELT.
- Federal Register.
- data.gov CKAN.
- EUR-Lex.
- Hound BYOK providers: Serper, Tavily, Exa, Firecrawl, TinyFish.
- Official Yandex Search API.
- Jina Reader variants beyond the configured adapter.
- Bot-bypass tools: FlareSolverr, PyPasser, GoogleRecaptchaBypass, NopeCHA, cfsolve, playwright-bot-bypass, scrapling, CloudflareBypassForScraping, ai-captcha-bypass.

## Rank 3: evaluated, deferred, or rejected

- BaiduSpider: stale/low-star; use public SearXNG or a commercial SERP adapter for Baidu.
- googlesearch-python: fragile direct Google scraping; use Hound or a commercial API.
- search-engine-parser: no clear license; not integrated.
- Direct ddgs: Hound already vendors the engine layer; use Hound MCP.
- Whoogle: archived; not integrated.
- LibreY and 4get: evaluated, not integrated in this pass.
- Paid solver services: not used; Edge plus vision subagent is bounded and model-assisted.
- Full Hound port: rejected; Hound stays pinned external code called over MCP.
- Explicit Proton VPN routing feature in agent-vm: deferred to the agent-vm repo/skill.

## Live-test pruning

| Provider or path | Median latency | Yield | Circuit rate | Decision |
| --- | --- | --- | --- | --- |
| Private search | pending live test | pending | pending | keep |
| Wayback | pending live test | pending | pending | keep if under Stage 1 budget |
| Common Crawl | pending live test | pending | pending | prune if slow or low yield |
| Hound MCP | pending live test | pending | pending | keep; prerequisite check required |
| Public SearXNG pool | pending live test | pending | pending | keep if healthy instances fit budget |
| SerpApi/SearchApi | pending live test | pending | pending | keep when credentials configured |
| Hugging Face/GitHub/IA datasets | pending live test | pending | pending | keep targeted row lookup |
| Scholarly APIs | pending live test | pending | pending | keep high-yield sources |
| Edge + vision subagent | pending live test | pending | pending | keep bounded and opt-in |

Rules:

- Target budgets: Stage 1 <= 15s, Stage 2 <= 30s, Stage 3 <= 90s; all configurable.
- Every provider has a per-call timeout and circuit breaker. A provider failure is a note and moves to the next source.
- Keep providers that fit budgets and improve coverage. Mark others too-slow, low-yield, or deferred; do not delete them from this list.
