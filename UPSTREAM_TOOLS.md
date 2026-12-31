# Third-party and upstream tools

This file records every upstream source used or evaluated by the deep-research integration, so a future update or bug can be traced without guessing. Pins are reviewed manually; nothing here auto-updates.

## Integrated sources

| Source | Upstream | License | Pin or reference | Use | Update rule |
| --- | --- | --- | --- | --- | --- |
| dsh-search-tools baseline | https://github.com/ThzxxArt/dsh-search-tools | MIT | upstream `v0.1.11` | Plugin source and build baseline | Refresh only for a DSH incompatibility; review, reapply patches, test. |
| Hound | https://github.com/dondai1234/master-fetch | MIT | `hound-mcp` 12.4.1, reviewed commit `86d1b13`, with `mcp==1.27.0` (mcp 2.x breaks Hound's old `Server.list_tools` API) | External MCP `smart_search` for Stage 2 | Review new release for malware/telemetry, update pin, rerun Hound integration tests. |
| ddgs engine layer | https://github.com/deedy5/ddgs | MIT | Vendored inside Hound 12.4.1; see Hound `NOTICE.ddgs.txt` | Hound keyless engine parsers | Follow Hound updates; update ddgs notice if Hound changes it. |
| SearXNG | https://github.com/searxng/searxng | AGPL-3.0 | `2026.12.29` inspected | Trusted instances and public pool protocol | Review engine/JSON changes; test parsing and instance health. |
| SearXNG instances | https://github.com/searxng/searx-instances | LGPL-3.0 | `master` inspected 2026-12-18 | Public pool list source | Review feed/list changes; keep privacy scoring transparent. |
| searx.space feed | https://searx.space/data/instances.json | Data from searx-instances project | Live feed, cached | Public instance health and privacy signals | Treat as untrusted data; test parser and scoring after feed changes. |
| SerpApi | https://serpapi.com and https://github.com/serpapi/serpapi-javascript | Commercial API; MIT clients | API docs, no bundled client | Optional REST adapter for Google/Baidu/Yandex/Naver/Yahoo | Review API response changes; test parsing with fixtures. |
| SearchApi.io | https://www.searchapi.io | Commercial API | API docs, no bundled client | Optional REST adapter for Google/Baidu/Yandex/Naver/Yahoo | Review API response changes; test parsing with fixtures. |
| Internet Archive Wayback | https://archive.org/wayback and https://web.archive.org | Service terms | Availability API | Dead-link archive fallback | Test availability response changes; label snapshot dates. |
| Common Crawl index | https://index.commoncrawl.org | Common Crawl data terms | `collinfo.json` and CDX API | Archive lookup | Review index schema; prune if response time is poor. |
| archive.today | https://archive.today and https://archive.ph | Service terms | Newest URL | Archive fallback; Edge for bot walls | Treat walls as challenges; no bulk use. |
| Hugging Face Hub | https://huggingface.co | Service terms | Hub API and datasets-server | Dataset and dump discovery | Review API/rate-limit changes; respect gated datasets and licenses. |
| GitHub API | https://github.com | Service terms | Repository/code search API | Dumps, mirrors, issues | Use configured token when available; respect rate limits. |
| Crossref | https://api.crossref.org and https://github.com/CrossRef/rest-api-doc | API terms; docs repo | REST API | Scholarly metadata | Review response fields; test fixtures. |
| OpenAlex | https://openalex.org and https://github.com/ourresearch/OpenAlex | API terms; repository | REST API | Scholarly metadata | Review API changes and optional key. |
| arXiv | https://export.arxiv.org/api/query | API terms | Atom API | Scholarly metadata | Test Atom parsing after API changes. |
| Europe PMC | https://www.ebi.ac.uk/europepmc/webservices/rest | API terms | REST search API | PubMed/life-science metadata | Test JSON response changes. |
| agent-vm | https://github.com/Kinsman4249/agent-vm | MIT | Installed local skill/CLI; no bundled code | Optional Edge VM lifecycle and GUI | Keep independent; update only after review and live VM tests. |
| Jina Reader | https://jina.ai/reader and https://github.com/jina-ai/reader | Service terms; client repo | Configured adapter only | Optional text extraction fallback | Never auto-enable hosted endpoint; review API changes. |

## Evaluated but not integrated

| Source | Upstream | Status or reason |
| --- | --- | --- |
| Memento Time Travel | https://mementoweb.org | Optional; endpoint did not resolve at inspection. |
| URLScan | https://urlscan.io | Historical scans; candidate for live testing. |
| Unpaywall | https://unpaywall.org | Needs configured email; candidate. |
| Semantic Scholar | https://www.semanticscholar.org | Candidate; probe returned empty/rate-limited at inspection. |
| CORE | https://core.ac.uk | Needs API key; candidate. |
| Open Library | https://openlibrary.org | Candidate for book metadata. |
| Wikidata / Wikipedia | https://www.wikidata.org and https://www.wikipedia.org | Candidate for reference data. |
| Stack Exchange API | https://api.stackexchange.com | Candidate for community answers. |
| Hacker News Algolia | https://hn.algolia.com/api | Candidate for tech discussions. |
| Reddit JSON | https://www.reddit.com | Candidate; may have bot walls. |
| GDELT | https://api.gdeltproject.org | Candidate for news. |
| Federal Register | https://www.federalregister.gov/developers | Candidate for US official data. |
| data.gov CKAN | https://data.gov | Candidate for government datasets. |
| EUR-Lex | https://eur-lex.europa.eu | Candidate for EU legal data. |
| Hound BYOK | Hound providers | Serper, Tavily, Exa, Firecrawl, TinyFish; not needed for Rank 1. |
| Official Yandex Search API | https://yandex.cloud | Candidate; SerpApi/SearchApi cover Yandex initially. |
| BaiduSpider | https://github.com/aadjd/BaiduSpider | Evaluated; stale/low-star; not integrated. |
| googlesearch-python | https://github.com/Nv7-GitHub/googlesearch | Evaluated; fragile scraping; not integrated. |
| search-engine-parser | https://github.com/bisohns/search-engine-parser | Evaluated; no clear license; not integrated. |
| Whoogle | https://github.com/benbusby/whoogle-search | Archived; not integrated. |
| LibreY / 4get | GitHub search results | Evaluated; not integrated in this pass. |
| Bot-bypass catalog | https://github.com/Kinsman4249/bot-bypass | Reference-only; FlareSolverr, PyPasser, GoogleRecaptchaBypass, NOPEKA, cfsolve, playwright-bot-bypass, scrapling, CloudflareBypassForScraping, ai-captcha-bypass. |

## Review and update procedure

Live note 2026-12-31: Hound 12.4.1 with `mcp` 2.4.1 crashed during startup because the server uses the older `Server.list_tools` API. Installing with `mcp==1.27.0` fixed the handshake. Hound's DuckDuckGo/Brave results on this host returned relative `/go/v1/...` redirect paths; the adapter drops non-absolute URLs, and Yandex returned absolute URLs.

1. Identify the upstream source in `docs/upstream-tools.json`.
2. Fetch the new version or commit; review for malware, telemetry, unexpected network calls, credential logging, and analytics.
3. For external tools, update the pin, install/update the tool, and rerun its integration tests. For source dependencies, update the source and tests.
4. Update this file and the JSON record; run `node scripts/check-upstream-tools.mjs --check`.
5. Do not auto-update. Do not update npm pins just because a newer package exists.
