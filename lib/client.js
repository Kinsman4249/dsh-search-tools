window.__ModuleLoader__.load({
	id: "dsh-search-tools",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region src/client/ActivationHint.tsx
		function ActivationHint({ t, onDismiss }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dshst-card dshst-activation",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-card-title",
						children: t("activationTitle")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-card-desc",
						children: t("activationHint")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-actions",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							size: "sm",
							variant: "outline",
							onClick: onDismiss,
							children: t("activationDismiss")
						})
					})
				]
			});
		}
		//#endregion
		//#region src/client/api.ts
		function endpoint(path) {
			return new URL(`api/dsh-search-tools/${path}`, document.baseURI).toString();
		}
		async function fetchStatus(signal) {
			return await getJson("status", signal);
		}
		async function fetchAdapters(signal) {
			return await getJson("adapters", signal);
		}
		async function probeSearch(adapter, config, signal) {
			return await postJson("probe", {
				kind: "search",
				adapter,
				config
			}, signal);
		}
		async function previewSearch(adapter, query, config, signal) {
			return await postJson("search-preview", {
				adapter,
				query,
				config
			}, signal);
		}
		async function previewFetch(adapter, url, config, signal) {
			return await postJson("fetch-preview", {
				adapter,
				url,
				config
			}, signal);
		}
		async function clearCache() {
			return await postJson("cache/clear", {}, void 0);
		}
		async function clearDiagnostics() {
			return await postJson("diagnostics/clear", {}, void 0);
		}
		async function decideOffer(sessionId, offerId, decision) {
			return await postJson("offer", {
				sessionId,
				offerId,
				decision
			}, void 0);
		}
		async function getJson(path, signal) {
			const response = await fetch(endpoint(path), {
				method: "GET",
				credentials: "same-origin",
				...signal === void 0 ? {} : { signal }
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return await response.json();
		}
		async function postJson(path, body, signal) {
			const response = await fetch(endpoint(path), {
				method: "POST",
				credentials: "same-origin",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body),
				...signal === void 0 ? {} : { signal }
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return await response.json();
		}
		//#endregion
		//#region src/client/ResearchCard.tsx
		/** Conversation card for `web_research`; falls back to a compact row on bad meta. */
		function ResearchCard(props) {
			const { t } = props;
			const block = props.block;
			const args = typeof block.args === "object" && block.args !== null ? block.args : {};
			const meta = normalizeMeta(block.meta);
			const query = meta?.query ?? (typeof args.query === "string" ? args.query : "web research");
			const phase = props.phase;
			const [offerState, setOfferState] = (0, react.useState)("idle");
			const [offerMessage, setOfferMessage] = (0, react.useState)("");
			const decide = async (decision) => {
				if (meta?.offerId === void 0 || offerState === "working") return;
				setOfferState("working");
				setOfferMessage("");
				try {
					const sessionId = props.sessionId;
					if (sessionId === void 0) {
						setOfferState("failed");
						setOfferMessage(t("offerFailed"));
						return;
					}
					const result = await decideOffer(sessionId, meta.offerId, decision);
					if (!result.ok) {
						setOfferState("failed");
						setOfferMessage(result.reason ?? t("offerFailed"));
						return;
					}
					setOfferState(decision === "allow" ? "allowed" : "kept");
				} catch {
					setOfferState("failed");
					setOfferMessage(t("offerFailed"));
				}
			};
			if (phase !== "result" || meta === void 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-research-head",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, { state: "ongoing" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: query }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
						tone: "outline",
						children: t("researchCardSearchFetch")
					})
				]
			});
			const fetched = meta.fetched ?? [];
			const failed = fetched.filter((page) => page.error !== void 0).length;
			const fetchedOk = fetched.length - failed;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-research-head",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, { state: failed > 0 ? "warning" : "done" }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: query }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
							tone: "outline",
							children: t("researchCardSources", { n: meta.sourceCount ?? meta.sources?.length ?? 0 })
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
							tone: "outline",
							children: failed > 0 ? t("researchCardFetchedPartial", {
								ok: fetchedOk,
								n: fetched.length
							}) : t("researchCardFetched", { n: fetched.length })
						}),
						meta.truncated === true ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
							tone: "warning",
							children: t("researchCardTruncated")
						}) : null,
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
							tone: "quiet",
							children: t("researchCardUntrusted")
						})
					]
				}),
				meta.sources !== void 0 && meta.sources.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
					className: "dshst-research-list",
					children: meta.sources.map((source, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: source.url === void 0 ? source.title ?? source.domain : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
						href: source.url,
						target: "_blank",
						rel: "noopener noreferrer",
						children: source.title ?? source.domain ?? source.url
					}) }, `${source.url ?? source.title ?? "source"}-${index}`))
				}) : null,
				meta.fetched !== void 0 && meta.fetched.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
					className: "dshst-details",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", { children: t("researchCardDetails") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: "dshst-research-list",
						children: meta.fetched.map((page, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", { children: [
							page.title ?? page.url,
							" · ",
							page.chars ?? 0,
							" ",
							t("researchCardChars"),
							page.error === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "dshst-error",
								children: [" · ", page.error]
							})
						] }, `${page.url ?? "page"}-${index}`))
					})]
				}) : null,
				meta.notes !== void 0 && meta.notes.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
					className: "dshst-details",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", { children: t("researchCardNotes") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: "dshst-research-list",
						children: meta.notes.map((note, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: note.message }, `note-${index}`))
					})]
				}) : null,
				meta.gaps !== void 0 && meta.gaps.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
					className: "dshst-details",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("summary", { children: t("researchCardGaps") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: "dshst-research-list",
						children: meta.gaps.map((gap, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", { children: [gap.url === void 0 ? "" : `${gap.url}: `, gap.reason] }, `gap-${index}`))
					})]
				}) : null,
				meta.offer?.available === true && meta.offerId !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-offer",
					role: "group",
					"aria-label": t("offerTitle"),
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-offer-copy",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: t("offerTitle") }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: meta.offer.reason ?? t("offerHint") }),
							meta.offer.stages !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: meta.offer.stages.join(" · ") }) : null
						]
					}), offerState === "allowed" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-offer-state",
						children: t("offerAccepted")
					}) : offerState === "kept" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-offer-state",
						children: t("offerKept")
					}) : offerState === "failed" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-offer-state dshst-error",
						children: offerMessage || t("offerFailed")
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-offer-actions",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dshst-offer-button",
							disabled: offerState === "working",
							onClick: () => {
								decide("allow");
							},
							children: offerState === "working" ? t("offerWorking") : t("offerAllow")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dshst-offer-button dshst-offer-quiet",
							disabled: offerState === "working",
							onClick: () => {
								decide("keep-private");
							},
							children: t("offerKeepPrivate")
						})]
					})]
				}) : null,
				meta.challenge !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dshst-offer",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-offer-copy",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: t("challengeTitle") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("challengeHint", {
							vm: meta.challenge.vm ?? "",
							status: meta.challenge.status ?? ""
						}) })]
					})
				}) : null
			] });
		}
		function httpUrl(value) {
			if (typeof value !== "string") return void 0;
			try {
				const url = new URL(value);
				return url.protocol === "http:" || url.protocol === "https:" ? value : void 0;
			} catch {
				return;
			}
		}
		function normalizeMeta(value) {
			if (typeof value !== "object" || value === null) return void 0;
			const record = value;
			const sources = Array.isArray(record.sources) ? record.sources.flatMap((entry) => {
				if (typeof entry !== "object" || entry === null) return [];
				const source = entry;
				const url = httpUrl(source.url);
				const normalized = {
					...url === void 0 ? {} : { url },
					...typeof source.title === "string" ? { title: source.title } : {},
					...typeof source.domain === "string" ? { domain: source.domain } : {}
				};
				return Object.keys(normalized).length === 0 ? [] : [normalized];
			}) : void 0;
			const fetched = Array.isArray(record.fetched) ? record.fetched.flatMap((entry) => {
				if (typeof entry !== "object" || entry === null) return [];
				const page = entry;
				const url = httpUrl(page.url);
				const normalized = {
					...url === void 0 ? {} : { url },
					...typeof page.title === "string" ? { title: page.title } : {},
					...typeof page.chars === "number" ? { chars: page.chars } : {},
					...typeof page.error === "string" ? { error: page.error } : {}
				};
				return Object.keys(normalized).length === 0 ? [] : [normalized];
			}) : void 0;
			return {
				...typeof record.query === "string" ? { query: record.query } : {},
				...typeof record.sourceCount === "number" ? { sourceCount: record.sourceCount } : {},
				...sources === void 0 ? {} : { sources },
				...fetched === void 0 ? {} : { fetched },
				...record.truncated === true ? { truncated: true } : {},
				...Array.isArray(record.notes) ? { notes: record.notes.flatMap((entry) => {
					if (typeof entry !== "object" || entry === null) return [];
					const note = entry;
					return typeof note.message === "string" ? [{
						...typeof note.kind === "string" ? { kind: note.kind } : {},
						message: note.message
					}] : [];
				}) } : {},
				...Array.isArray(record.gaps) ? { gaps: record.gaps.flatMap((entry) => {
					if (typeof entry !== "object" || entry === null) return [];
					const gap = entry;
					return typeof gap.reason === "string" ? [{
						...typeof gap.url === "string" ? { url: gap.url } : {},
						reason: gap.reason
					}] : [];
				}) } : {},
				...typeof record.offer === "object" && record.offer !== null && record.offer.available === true ? { offer: {
					available: true,
					...typeof record.offer.reason === "string" ? { reason: record.offer.reason } : {},
					stages: Array.isArray(record.offer.stages) ? record.offer.stages.filter((v) => typeof v === "string") : []
				} } : {},
				...typeof record.offerId === "string" ? { offerId: record.offerId } : {},
				...typeof record.challenge === "object" && record.challenge !== null ? { challenge: {
					...typeof record.challenge.vm === "string" ? { vm: record.challenge.vm } : {},
					...typeof record.challenge.url === "string" ? { url: record.challenge.url } : {},
					...typeof record.challenge.status === "string" ? { status: record.challenge.status } : {}
				} } : {},
				...typeof record.stage === "string" ? { stage: record.stage } : {}
			};
		}
		//#endregion
		//#region src/shared/path.ts
		function pathOf(key) {
			return key.split(".").filter(Boolean);
		}
		function getPath(value, key) {
			let current = value;
			for (const segment of pathOf(key)) {
				if (typeof current !== "object" || current === null || Array.isArray(current)) return void 0;
				current = current[segment];
			}
			return current;
		}
		/** Return a copy with one dot-path set; intermediate plain objects are created. */
		function setPath(source, key, next) {
			const segments = pathOf(key);
			if (segments.length === 0) return source;
			const clone = structuredClone(source);
			let cursor = clone;
			for (let index = 0; index < segments.length - 1; index++) {
				const segment = segments[index];
				const child = cursor[segment];
				if (typeof child !== "object" || child === null || Array.isArray(child)) cursor[segment] = {};
				cursor = cursor[segment];
			}
			cursor[segments[segments.length - 1]] = next;
			return clone;
		}
		//#endregion
		//#region src/shared/validation.ts
		function isRecord$1(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value);
		}
		function readString(value, fallback) {
			return typeof value === "string" ? value : fallback;
		}
		function readBoolean(value, fallback) {
			return typeof value === "boolean" ? value : fallback;
		}
		function readNumber(value, fallback) {
			return typeof value === "number" && Number.isFinite(value) ? value : fallback;
		}
		function issue(path, message, code, params) {
			return {
				path,
				message,
				...code === void 0 ? {} : { code },
				...params === void 0 ? {} : { params }
			};
		}
		function result(issues) {
			return {
				ok: issues.length === 0,
				issues
			};
		}
		/** Validate fields declared by an external adapter manifest without adapter code in the browser. */
		function validateManifestConfig(manifest, config) {
			const value = isRecord$1(config) ? config : {};
			const issues = [];
			for (const field of manifest.fields) validateField(field, getPath(value, field.key), issues);
			return result(issues);
		}
		function validateField(field, value, issues) {
			const label = plainText(field.label);
			if (value === void 0 || value === null || value === "") {
				if (field.required) issues.push(issue(field.key, `${label}不能为空`, "field.required", { label }));
				return;
			}
			if (field.kind === "checkboxes" && field.required === true && Array.isArray(value) && value.length === 0) {
				issues.push(issue(field.key, `${label}不能为空`, "field.required", { label }));
				return;
			}
			switch (field.kind) {
				case "text":
				case "url":
				case "password":
					if (typeof value !== "string") issues.push(issue(field.key, `${label}必须是字符串`, "field.string", { label }));
					else if (field.kind === "url" && !isHttpUrl$1(value)) issues.push(issue(field.key, `${label}必须是 http(s) URL`, "field.httpUrl", { label }));
					break;
				case "number":
					if (typeof value !== "number" || !Number.isFinite(value)) {
						issues.push(issue(field.key, `${label}必须是数字`, "field.number", { label }));
						return;
					}
					if (field.min !== void 0 && value < field.min) issues.push(issue(field.key, `${label}不能小于 ${field.min}`, "field.min", {
						label,
						min: field.min
					}));
					if (field.max !== void 0 && value > field.max) issues.push(issue(field.key, `${label}不能大于 ${field.max}`, "field.max", {
						label,
						max: field.max
					}));
					break;
				case "boolean":
					if (typeof value !== "boolean") issues.push(issue(field.key, `${label}必须是布尔值`, "field.boolean", { label }));
					break;
				case "select":
					if (typeof value !== "string" || !field.options.some((option) => option.value === value)) issues.push(issue(field.key, `${label}不是允许的选项`, "field.option", { label }));
					break;
				case "tags":
					if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string")) issues.push(issue(field.key, `${label}必须是字符串数组`, "field.stringArray", { label }));
					break;
				case "checkboxes":
					if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string")) {
						issues.push(issue(field.key, `${label}必须是字符串数组`, "field.stringArray", { label }));
						break;
					}
					for (const entry of value) if (!field.options.some((option) => option.value === entry)) {
						issues.push(issue(field.key, `${label}包含未知选项 ${entry}`, "field.option", { label }));
						break;
					}
					break;
				case "instances": if (!Array.isArray(value) || value.some((entry) => !isRecord$1(entry))) issues.push(issue(field.key, `${label}必须是实例数组`, "field.instances", { label }));
			}
		}
		function plainText(value) {
			return typeof value === "string" ? value : value.en;
		}
		function isHttpUrl$1(value) {
			try {
				const url = new URL(value);
				return url.protocol === "http:" || url.protocol === "https:";
			} catch {
				return false;
			}
		}
		//#endregion
		//#region src/fetch/adapters/jina-reader/schema.ts
		const DEFAULT_JINA_READER_CONFIG = {
			enabled: true,
			endpoint: "https://r.jina.ai/",
			engine: "auto",
			responseMode: "markdown",
			timeoutMs: 25e3,
			maxResponseBytes: 5e6,
			maxBodyChars: 2e5,
			waitForSelector: "",
			targetSelector: "",
			removeSelector: "",
			includeIframes: false,
			includeShadowDom: false,
			noCache: false,
			respectRobots: true,
			retainImages: "none",
			retainLinks: "all",
			upstreamProxy: "none",
			locale: "",
			userAgent: ""
		};
		const ENGINES = [
			"auto",
			"browser",
			"curl"
		];
		const RESPONSE_MODES = [
			"markdown",
			"html",
			"text"
		];
		const RETAIN_IMAGES = ["none", "all"];
		const RETAIN_LINKS = ["none", "all"];
		const UPSTREAM_PROXIES = ["none", "auto"];
		const LOCALE_PATTERN$1 = /^[A-Za-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*$/u;
		const SELECTOR_MAX_CHARS = 1e3;
		const USER_AGENT_MAX_CHARS = 512;
		const NUMBER_FIELDS$4 = [
			{
				key: "timeoutMs",
				label: "Timeout",
				min: 2e3,
				max: 18e4
			},
			{
				key: "maxResponseBytes",
				label: "Maximum response bytes",
				min: 1024,
				max: 5e7
			},
			{
				key: "maxBodyChars",
				label: "Maximum decoded characters",
				min: 1024,
				max: 2e7
			}
		];
		function validateJinaReaderConfig(raw) {
			const value = isRecord$1(raw) ? raw : {};
			const issues = [];
			if (value.endpoint !== void 0) {
				if (typeof value.endpoint !== "string") issues.push(issue("endpoint", "Endpoint 必须是字符串", "field.string", { label: "Endpoint" }));
				else try {
					normalizeJinaEndpoint(value.endpoint);
				} catch (error) {
					issues.push(issue("endpoint", error instanceof Error ? error.message : String(error), error instanceof JinaEndpointError ? error.code : "jina.endpointInvalid"));
				}
			}
			for (const field of NUMBER_FIELDS$4) {
				const rawValue = value[field.key];
				if (rawValue === void 0) continue;
				if (typeof rawValue !== "number" || !Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
					issues.push(issue(field.key, `${field.label}必须是数字`, "field.number", { label: field.label }));
					continue;
				}
				if (rawValue < field.min) issues.push(issue(field.key, `${field.label}不能小于 ${field.min}`, "field.min", {
					label: field.label,
					min: field.min
				}));
				if (rawValue > field.max) issues.push(issue(field.key, `${field.label}不能大于 ${field.max}`, "field.max", {
					label: field.label,
					max: field.max
				}));
			}
			for (const [key, allowed] of [
				["engine", ENGINES],
				["responseMode", RESPONSE_MODES],
				["retainImages", RETAIN_IMAGES],
				["retainLinks", RETAIN_LINKS],
				["upstreamProxy", UPSTREAM_PROXIES]
			]) {
				const rawValue = value[key];
				if (rawValue === void 0) continue;
				if (typeof rawValue !== "string" || !allowed.includes(rawValue)) issues.push(issue(key, `${key} 不是允许的选项`, "field.option", { label: key }));
			}
			for (const key of [
				"enabled",
				"includeIframes",
				"includeShadowDom",
				"noCache",
				"respectRobots"
			]) if (value[key] !== void 0 && typeof value[key] !== "boolean") issues.push(issue(key, `${key} 必须是布尔值`, "field.boolean", { label: key }));
			for (const key of [
				"waitForSelector",
				"targetSelector",
				"removeSelector"
			]) validateSelector(value[key], key, issues);
			validateLocale$1(value.locale, issues);
			validateUserAgent(value.userAgent, issues);
			return result(issues);
		}
		/**
		* Normalise a Reader endpoint. HTTPS is required for remote endpoints; plain
		* HTTP is only accepted for loopback, where the configured API key cannot
		* cross a network in cleartext.
		*/
		var JinaEndpointError = class extends Error {
			code;
			constructor(message, code) {
				super(message);
				this.code = code;
				this.name = "JinaEndpointError";
			}
		};
		function normalizeJinaEndpoint(raw) {
			const trimmed = raw.trim();
			if (trimmed.length === 0) throw new JinaEndpointError("Endpoint 不能为空", "jina.endpointEmpty");
			let url;
			try {
				url = new URL(trimmed);
			} catch {
				throw new JinaEndpointError("Endpoint 必须是 http(s) 绝对 URL", "jina.endpointInvalid");
			}
			if (url.protocol !== "http:" && url.protocol !== "https:") throw new JinaEndpointError("Endpoint 必须是 http(s) 绝对 URL", "jina.endpointInvalid");
			if (url.username.length > 0 || url.password.length > 0) throw new JinaEndpointError("Endpoint 不能包含用户名或密码", "jina.endpointCredentials");
			if (url.search.length > 0 || url.hash.length > 0) throw new JinaEndpointError("Endpoint 不能包含 query 或 hash", "jina.endpointQuery");
			if (url.protocol === "http:" && !isLoopbackHost(url.hostname)) throw new JinaEndpointError("远程 Endpoint 必须使用 https；只有 loopback 允许 http", "jina.endpointInsecure");
			const pathname = url.pathname.replace(/\/+$/u, "");
			url.pathname = `${pathname}/`;
			return url.toString();
		}
		function validateSelector(raw, key, issues) {
			if (raw === void 0) return;
			if (typeof raw !== "string") {
				issues.push(issue(key, `${key} 必须是字符串`, "field.string", { label: key }));
				return;
			}
			if (raw.length > SELECTOR_MAX_CHARS || /[\r\n]/u.test(raw)) issues.push(issue(key, `${key} 不能超过 ${SELECTOR_MAX_CHARS} 字符或包含换行`, "jina.selector"));
		}
		function validateLocale$1(raw, issues) {
			if (raw === void 0) return;
			if (typeof raw !== "string") {
				issues.push(issue("locale", "locale 必须是字符串", "field.string", { label: "locale" }));
				return;
			}
			const trimmed = raw.trim();
			if (trimmed.length > 0 && !LOCALE_PATTERN$1.test(trimmed)) issues.push(issue("locale", "locale 必须是 BCP 47 形式，例如 zh-CN", "jina.locale"));
		}
		function validateUserAgent(raw, issues) {
			if (raw === void 0) return;
			if (typeof raw !== "string") {
				issues.push(issue("userAgent", "User-Agent 必须是字符串", "field.string", { label: "User-Agent" }));
				return;
			}
			if (raw.length > USER_AGENT_MAX_CHARS || /[\r\n]/u.test(raw)) issues.push(issue("userAgent", `User-Agent 不能超过 ${USER_AGENT_MAX_CHARS} 字符或包含换行`, "jina.userAgent"));
		}
		function isLoopbackHost(hostname) {
			const host = hostname.replace(/^\[/u, "").replace(/\]$/u, "").toLowerCase();
			if (host === "localhost" || host === "::1" || host === "0:0:0:0:0:0:0:1") return true;
			const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/u.exec(host);
			if (ipv4 === null || Number(ipv4[1]) !== 127) return false;
			return ipv4.slice(1).every((octet) => Number(octet) <= 255);
		}
		//#endregion
		//#region src/version.ts
		/** Single version source for status, user agents, and diagnostics. */
		const VERSION = "0.1.11";
		//#endregion
		//#region src/fetch/adapters/readable-http/schema.ts
		const DEFAULT_READABLE_HTTP_CONFIG = {
			enabled: true,
			readability: true,
			minArticleChars: 200,
			maxArticleChars: 2e5,
			maxResponseBytes: 5e6,
			maxBodyChars: 2e6,
			timeoutMs: 2e4,
			maxRedirects: 5,
			userAgent: `dsh-search-tools/${VERSION} (+https://github.com/ThzxxArt/dsh-search-tools)`,
			failOpen: true
		};
		const NUMBER_FIELDS$3 = [
			{
				key: "minArticleChars",
				label: "Minimum article characters",
				min: 0,
				max: 1e5
			},
			{
				key: "maxArticleChars",
				label: "Maximum article characters",
				min: 1e3,
				max: 5e6
			},
			{
				key: "maxResponseBytes",
				label: "Maximum response bytes",
				min: 1024,
				max: 5e7
			},
			{
				key: "maxBodyChars",
				label: "Maximum decoded characters",
				min: 1024,
				max: 2e7
			},
			{
				key: "timeoutMs",
				label: "Timeout",
				min: 1e3,
				max: 12e4
			},
			{
				key: "maxRedirects",
				label: "Maximum redirects",
				min: 0,
				max: 10
			}
		];
		function validateReadableHttpConfig(raw) {
			const value = isRecord$1(raw) ? raw : {};
			const issues = [];
			const minArticleChars = readNumber(value.minArticleChars, 200);
			const maxArticleChars = readNumber(value.maxArticleChars, 2e5);
			const maxBodyChars = readNumber(value.maxBodyChars, 2e6);
			if (maxArticleChars < minArticleChars) issues.push(issue("maxArticleChars", "正文上限不能小于正文下限", "readable.maxArticleBelowMin"));
			if (maxBodyChars < minArticleChars) issues.push(issue("maxBodyChars", "解码上限不能小于正文下限", "readable.maxBodyBelowMin"));
			if (maxArticleChars > maxBodyChars) issues.push(issue("maxArticleChars", "正文上限不能大于解码上限", "readable.maxArticleAboveBody"));
			for (const field of NUMBER_FIELDS$3) {
				const rawValue = value[field.key];
				if (rawValue === void 0) continue;
				if (typeof rawValue !== "number" || !Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
					issues.push(issue(field.key, `${field.label}必须是数字`, "field.number", { label: field.label }));
					continue;
				}
				if (rawValue < field.min) issues.push(issue(field.key, `${field.label}不能小于 ${field.min}`, "field.min", {
					label: field.label,
					min: field.min
				}));
				if (rawValue > field.max) issues.push(issue(field.key, `${field.label}不能大于 ${field.max}`, "field.max", {
					label: field.label,
					max: field.max
				}));
			}
			for (const key of [
				"enabled",
				"readability",
				"failOpen"
			]) if (value[key] !== void 0 && typeof value[key] !== "boolean") issues.push(issue(key, `${key} 必须是布尔值`, "field.boolean", { label: key }));
			const userAgent = readString(value.userAgent, DEFAULT_READABLE_HTTP_CONFIG.userAgent).trim();
			if (value.userAgent !== void 0 && typeof value.userAgent !== "string") issues.push(issue("userAgent", "User-Agent 必须是字符串", "field.string", { label: "User-Agent" }));
			else if (userAgent.length === 0 || /[\r\n]/u.test(userAgent)) issues.push(issue("userAgent", "User-Agent 不能为空或包含换行", "userAgent.invalid"));
			return result(issues);
		}
		//#endregion
		//#region src/fetch/adapters/wire-http/schema.ts
		const DEFAULT_WIRE_HTTP_CONFIG = {
			enabled: true,
			profile: "chrome",
			timeoutMs: 25e3,
			maxResponseBytes: 5e6,
			maxBodyChars: 2e6,
			maxRedirects: 5,
			locale: "",
			readability: true,
			minArticleChars: 200,
			maxArticleChars: 2e5,
			failOpen: true,
			pdf: true,
			maxPdfPages: 10
		};
		const PROFILES = ["chrome", "firefox"];
		const LOCALE_PATTERN = /^[A-Za-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*$/u;
		const NUMBER_FIELDS$2 = [
			{
				key: "timeoutMs",
				label: "Timeout",
				min: 1e3,
				max: 18e4
			},
			{
				key: "maxResponseBytes",
				label: "Maximum response bytes",
				min: 1024,
				max: 5e7
			},
			{
				key: "maxBodyChars",
				label: "Maximum decoded characters",
				min: 1024,
				max: 2e7
			},
			{
				key: "maxRedirects",
				label: "Maximum redirects",
				min: 0,
				max: 10
			},
			{
				key: "minArticleChars",
				label: "Minimum article characters",
				min: 0,
				max: 1e5
			},
			{
				key: "maxArticleChars",
				label: "Maximum article characters",
				min: 1e3,
				max: 5e6
			},
			{
				key: "maxPdfPages",
				label: "Maximum PDF pages",
				min: 1,
				max: 20
			}
		];
		function validateWireHttpConfig(raw) {
			const value = isRecord$1(raw) ? raw : {};
			const issues = [];
			for (const field of NUMBER_FIELDS$2) {
				const rawValue = value[field.key];
				if (rawValue === void 0) continue;
				if (typeof rawValue !== "number" || !Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
					issues.push(issue(field.key, `${field.label}必须是数字`, "field.number", { label: field.label }));
					continue;
				}
				if (rawValue < field.min) issues.push(issue(field.key, `${field.label}不能小于 ${field.min}`, "field.min", {
					label: field.label,
					min: field.min
				}));
				if (rawValue > field.max) issues.push(issue(field.key, `${field.label}不能大于 ${field.max}`, "field.max", {
					label: field.label,
					max: field.max
				}));
			}
			if (value.profile !== void 0 && (typeof value.profile !== "string" || !PROFILES.includes(value.profile))) issues.push(issue("profile", "profile 不是允许的选项", "field.option", { label: "profile" }));
			for (const key of [
				"enabled",
				"readability",
				"failOpen",
				"pdf"
			]) if (value[key] !== void 0 && typeof value[key] !== "boolean") issues.push(issue(key, `${key} 必须是布尔值`, "field.boolean", { label: key }));
			validateLocale(value.locale, issues);
			const minArticleChars = readNumber(value.minArticleChars, DEFAULT_WIRE_HTTP_CONFIG.minArticleChars);
			const maxArticleChars = readNumber(value.maxArticleChars, DEFAULT_WIRE_HTTP_CONFIG.maxArticleChars);
			const maxBodyChars = readNumber(value.maxBodyChars, DEFAULT_WIRE_HTTP_CONFIG.maxBodyChars);
			if (maxArticleChars < minArticleChars) issues.push(issue("maxArticleChars", "正文上限不能小于正文下限", "wire.maxArticleBelowMin"));
			if (maxBodyChars < minArticleChars) issues.push(issue("maxBodyChars", "解码上限不能小于正文下限", "wire.maxBodyBelowMin"));
			if (maxArticleChars > maxBodyChars) issues.push(issue("maxArticleChars", "正文上限不能大于解码上限", "wire.maxArticleAboveBody"));
			return result(issues);
		}
		function validateLocale(raw, issues) {
			if (raw === void 0) return;
			if (typeof raw !== "string") {
				issues.push(issue("locale", "locale 必须是字符串", "field.string", { label: "locale" }));
				return;
			}
			const trimmed = raw.trim();
			if (trimmed.length === 0) return;
			if (trimmed.length > 64 || /[\r\n]/u.test(trimmed) || !LOCALE_PATTERN.test(trimmed)) issues.push(issue("locale", "locale 必须是 BCP 47 形式，例如 zh-CN", "wire.locale"));
		}
		//#endregion
		//#region src/search/adapters/local-direct/schema.ts
		const LOCAL_DIRECT_ENGINES = [
			"duckduckgo",
			"bing",
			"brave",
			"so360"
		];
		const LOCAL_DIRECT_MARKETS = [
			"auto",
			"us-en",
			"cn-zh",
			"gb-en",
			"jp-ja",
			"de-de",
			"fr-fr"
		];
		const LOCAL_DIRECT_SAFE_SEARCH = [
			"off",
			"moderate",
			"strict"
		];
		const LOCAL_DIRECT_PROFILES = ["chrome", "firefox"];
		const DEFAULT_LOCAL_DIRECT_CONFIG = {
			enabled: true,
			engines: ["duckduckgo", "brave"],
			market: "auto",
			safeSearch: "moderate",
			maxResults: 10,
			maxPerHost: 2,
			profile: "chrome",
			requestTimeoutMs: 8e3,
			deadlineMs: 15e3,
			retries: 1,
			minIntervalMs: 1e3,
			cacheTtlMs: 3e5,
			cacheMaxEntries: 200,
			maxResponseBytes: 2e6,
			proxy: "",
			includeDomains: [],
			excludeDomains: []
		};
		const ENGINE_SET = new Set(LOCAL_DIRECT_ENGINES);
		const MARKET_SET = new Set(LOCAL_DIRECT_MARKETS);
		const SAFE_SET = new Set(LOCAL_DIRECT_SAFE_SEARCH);
		const PROFILE_SET = new Set(LOCAL_DIRECT_PROFILES);
		const NUMBER_FIELDS$1 = [
			{
				key: "maxResults",
				label: "Results per search",
				min: 1,
				max: 20
			},
			{
				key: "maxPerHost",
				label: "Results per host",
				min: 1,
				max: 5
			},
			{
				key: "requestTimeoutMs",
				label: "Request timeout",
				min: 1e3,
				max: 3e4
			},
			{
				key: "deadlineMs",
				label: "Total deadline",
				min: 1e3,
				max: 6e4
			},
			{
				key: "retries",
				label: "Retries",
				min: 0,
				max: 2
			},
			{
				key: "minIntervalMs",
				label: "Engine interval",
				min: 0,
				max: 1e4
			},
			{
				key: "cacheTtlMs",
				label: "Cache TTL",
				min: 0,
				max: 864e5
			},
			{
				key: "cacheMaxEntries",
				label: "Cache entries",
				min: 0,
				max: 1e3
			},
			{
				key: "maxResponseBytes",
				label: "Response limit",
				min: 65536,
				max: 10485760
			}
		];
		function validateLocalDirectConfig(raw) {
			const value = isRecord$1(raw) ? raw : {};
			const issues = [];
			if (value.enabled !== void 0 && typeof value.enabled !== "boolean") issues.push(issue("enabled", "启用状态必须是布尔值", "field.boolean", { label: "Enabled" }));
			validateEngines(value.engines, issues);
			validateEnum$1(value, "market", "Market", MARKET_SET, issues);
			validateEnum$1(value, "safeSearch", "Safe search", SAFE_SET, issues);
			validateEnum$1(value, "profile", "Browser profile", PROFILE_SET, issues);
			for (const field of NUMBER_FIELDS$1) validateNumber$1(value, field, issues);
			for (const key of ["includeDomains", "excludeDomains"]) validateStringArray$1(value, key, issues);
			validateText$1(value, "proxy", "Proxy", issues);
			const requestTimeoutMs = readNumber(value.requestTimeoutMs, DEFAULT_LOCAL_DIRECT_CONFIG.requestTimeoutMs);
			if (readNumber(value.deadlineMs, DEFAULT_LOCAL_DIRECT_CONFIG.deadlineMs) < requestTimeoutMs) issues.push(issue("deadlineMs", "总预算不能小于单次请求超时", "local.deadlineBeforeRequest"));
			const proxy = readString(value.proxy, "").trim();
			if (proxy.length > 0) try {
				const url = new URL(proxy);
				if (url.protocol !== "http:" && url.protocol !== "https:" || url.username.length > 0 || url.password.length > 0) issues.push(issue("proxy", "代理必须是 http(s) URL，且不能包含凭据", "local.proxyCredentials"));
			} catch {
				issues.push(issue("proxy", "代理必须是 http(s) URL", "local.proxyInvalid"));
			}
			return result(issues);
		}
		function validateEngines(value, issues) {
			if (value === void 0) return;
			if (!Array.isArray(value)) {
				issues.push(issue("engines", "引擎必须是字符串数组", "field.stringArray", { label: "Engines" }));
				return;
			}
			if (value.length === 0) {
				issues.push(issue("engines", "至少启用一个搜索引擎", "local.enginesEmpty"));
				return;
			}
			const seen = /* @__PURE__ */ new Set();
			for (const entry of value) {
				if (typeof entry !== "string") {
					issues.push(issue("engines", "引擎必须是字符串数组", "field.stringArray", { label: "Engines" }));
					return;
				}
				const engine = entry.trim().toLowerCase();
				if (!ENGINE_SET.has(engine)) issues.push(issue("engines", `未知搜索引擎：${entry}`, "local.engineOption", { engine: entry }));
				else if (seen.has(engine)) issues.push(issue("engines", `搜索引擎重复：${entry}`, "local.engineDuplicate", { engine: entry }));
				seen.add(engine);
			}
		}
		function validateNumber$1(value, field, issues) {
			const raw = value[field.key];
			if (raw === void 0) return;
			if (typeof raw !== "number" || !Number.isFinite(raw) || !Number.isInteger(raw)) {
				issues.push(issue(field.key, `${field.label}必须是数字`, "field.number", { label: field.label }));
				return;
			}
			if (raw < field.min) issues.push(issue(field.key, `${field.label}不能小于 ${field.min}`, "field.min", {
				label: field.label,
				min: field.min
			}));
			if (raw > field.max) issues.push(issue(field.key, `${field.label}不能大于 ${field.max}`, "field.max", {
				label: field.label,
				max: field.max
			}));
		}
		function validateStringArray$1(value, key, issues) {
			const raw = value[key];
			if (raw === void 0) return;
			if (!Array.isArray(raw) || raw.some((entry) => typeof entry !== "string")) issues.push(issue(key, `${key}必须是字符串数组`, "field.stringArray", { label: key }));
		}
		function validateText$1(value, key, label, issues) {
			const raw = value[key];
			if (raw === void 0) return;
			if (typeof raw !== "string") issues.push(issue(key, `${label}必须是字符串`, "field.string", { label }));
		}
		function validateEnum$1(value, key, label, allowed, issues) {
			const raw = value[key];
			if (raw === void 0) return;
			if (typeof raw !== "string" || !allowed.has(raw)) issues.push(issue(key, `${label}不是允许的选项`, "field.option", { label }));
		}
		//#endregion
		//#region src/shared/url.ts
		/**
		* Normalise a SearXNG base URL: trim, require http(s), reject embedded
		* credentials, drop query/hash, drop a trailing `/search` segment, and remove
		* trailing slashes.
		*/
		function normalizeInstanceUrl(raw) {
			const trimmed = raw.trim();
			if (trimmed.length === 0) throw new Error("实例地址不能为空");
			let url;
			try {
				url = new URL(trimmed);
			} catch {
				throw new Error("实例地址必须是 http(s) 绝对 URL");
			}
			if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("实例地址必须是 http(s) 绝对 URL");
			if (url.username.length > 0 || url.password.length > 0) throw new Error("实例地址不能包含用户名或密码");
			url.search = "";
			url.hash = "";
			let pathname = url.pathname.replace(/\/+$/u, "");
			if (pathname.endsWith("/search")) pathname = pathname.slice(0, -7);
			url.pathname = pathname.length === 0 ? "/" : pathname;
			return url.toString().replace(/\/$/u, "");
		}
		//#endregion
		//#region src/search/adapters/searxng/schema.ts
		const DEFAULT_SEARXNG_CONFIG = {
			enabled: true,
			instances: [],
			engines: [],
			categories: ["general"],
			language: "all",
			safesearch: 1,
			timeRange: "",
			pages: 1,
			maxResults: 10,
			strategy: "ordered",
			method: "GET",
			format: "auto",
			auth: { type: "none" },
			requestTimeoutMs: 12e3,
			deadlineMs: 45e3,
			retries: 1,
			cacheTtlMs: 3e5,
			cacheMaxEntries: 200,
			userAgent: `dsh-search-tools/${VERSION} (+https://github.com/ThzxxArt/dsh-search-tools)`,
			proxy: "",
			includeDomains: [],
			excludeDomains: []
		};
		const AUTH_TYPES = /* @__PURE__ */ new Set([
			"none",
			"bearer",
			"basic"
		]);
		const TIME_RANGES = /* @__PURE__ */ new Set([
			"",
			"day",
			"week",
			"month",
			"year"
		]);
		const STRATEGIES = /* @__PURE__ */ new Set(["ordered", "round-robin"]);
		const FORMATS = /* @__PURE__ */ new Set([
			"auto",
			"json",
			"html"
		]);
		const METHODS = /* @__PURE__ */ new Set(["GET", "POST"]);
		const NUMBER_FIELDS = [
			{
				key: "safesearch",
				label: "Safe search",
				min: 0,
				max: 2
			},
			{
				key: "pages",
				label: "Pages",
				min: 1,
				max: 3
			},
			{
				key: "maxResults",
				label: "Results per search",
				min: 1,
				max: 20
			},
			{
				key: "requestTimeoutMs",
				label: "Request timeout",
				min: 1e3,
				max: 12e4
			},
			{
				key: "deadlineMs",
				label: "Total deadline",
				min: 1e3,
				max: 3e5
			},
			{
				key: "retries",
				label: "Retries",
				min: 0,
				max: 5
			},
			{
				key: "cacheTtlMs",
				label: "Cache TTL",
				min: 0,
				max: 864e5
			},
			{
				key: "cacheMaxEntries",
				label: "Cache entries",
				min: 0,
				max: 1e4
			}
		];
		const STRING_ARRAY_FIELDS = [
			{
				key: "engines",
				label: "Engines"
			},
			{
				key: "categories",
				label: "Categories"
			},
			{
				key: "includeDomains",
				label: "Include domains"
			},
			{
				key: "excludeDomains",
				label: "Exclude domains"
			}
		];
		function validateSearxngConfig(raw) {
			const value = isRecord$1(raw) ? raw : {};
			const issues = [];
			if (value.instances !== void 0 && !Array.isArray(value.instances)) issues.push(issue("instances", "实例必须是数组", "field.instances", { label: "Instances" }));
			if (value.enabled !== void 0 && typeof value.enabled !== "boolean") issues.push(issue("enabled", "启用状态必须是布尔值", "field.boolean", { label: "Enabled" }));
			const instances = Array.isArray(value.instances) ? value.instances : [];
			const seen = /* @__PURE__ */ new Set();
			instances.forEach((entry, index) => {
				if (!isRecord$1(entry)) {
					issues.push(issue(`instances[${index}]`, "实例必须是对象", "instances.invalid"));
					return;
				}
				if (entry.enabled !== void 0 && typeof entry.enabled !== "boolean") issues.push(issue(`instances[${index}].enabled`, "实例启用状态必须是布尔值", "field.boolean", { label: "Enabled" }));
				if (entry.label !== void 0 && typeof entry.label !== "string") issues.push(issue(`instances[${index}].label`, "实例备注必须是字符串", "field.string", { label: "Label" }));
				const url = readString(entry.url, "").trim();
				const enabled = readBoolean(entry.enabled, true);
				if (url.length === 0) {
					if (enabled) issues.push(issue(`instances[${index}].url`, "启用的实例必须有 URL", "instances.urlRequired"));
					return;
				}
				try {
					const normalized = normalizeInstanceUrl(url);
					if (seen.has(normalized)) issues.push(issue(`instances[${index}].url`, "实例 URL 重复", "instances.urlDuplicate"));
					seen.add(normalized);
				} catch (error) {
					issues.push(issue(`instances[${index}].url`, error instanceof Error ? error.message : "实例 URL 无效", "instances.urlInvalid", { reason: error instanceof Error ? error.message : "invalid URL" }));
				}
			});
			if (value.auth !== void 0) {
				if (!isRecord$1(value.auth)) issues.push(issue("auth", "认证必须是对象", "auth.typeInvalid"));
				else if (!AUTH_TYPES.has(readString(value.auth.type, "none"))) issues.push(issue("auth.type", "认证类型无效", "auth.typeInvalid"));
			}
			for (const field of NUMBER_FIELDS) validateNumber(value, field, issues);
			for (const field of STRING_ARRAY_FIELDS) validateStringArray(value, field, issues);
			validateEnum(value, "timeRange", "Time range", TIME_RANGES, issues);
			validateEnum(value, "strategy", "Instance strategy", STRATEGIES, issues);
			validateEnum(value, "method", "Request method", METHODS, issues);
			validateEnum(value, "format", "Response format", FORMATS, issues);
			validateText(value, "language", "Language", issues);
			if (typeof value.language === "string") {
				const language = value.language.trim();
				if (language.length > 64 || /[\r\n]/u.test(language)) issues.push(issue("language", "Language 过长或包含换行", "language.invalid"));
			}
			validateText(value, "userAgent", "User-Agent", issues);
			validateText(value, "proxy", "Proxy", issues);
			const requestTimeoutMs = readNumber(value.requestTimeoutMs, 12e3);
			if (readNumber(value.deadlineMs, 45e3) < requestTimeoutMs) issues.push(issue("deadlineMs", "总预算不能小于单次请求超时", "deadline.beforeRequest"));
			const proxy = readString(value.proxy, "").trim();
			if (proxy.length > 0) try {
				const url = new URL(proxy);
				if (url.protocol !== "http:" && url.protocol !== "https:" || url.username.length > 0 || url.password.length > 0) issues.push(issue("proxy", "代理必须是 http(s) URL，且不能包含凭据", "proxy.credentials"));
			} catch {
				issues.push(issue("proxy", "代理必须是 http(s) URL", "proxy.invalid"));
			}
			const userAgent = readString(value.userAgent, DEFAULT_SEARXNG_CONFIG.userAgent).trim();
			if (userAgent.length === 0 || /[\r\n]/u.test(userAgent)) issues.push(issue("userAgent", "User-Agent 不能为空或包含换行", "userAgent.invalid"));
			return result(issues);
		}
		function validateNumber(value, field, issues) {
			const raw = value[field.key];
			if (raw === void 0) return;
			if (typeof raw !== "number" || !Number.isFinite(raw) || field.integer !== false && !Number.isInteger(raw)) {
				issues.push(issue(field.key, `${field.label}必须是数字`, "field.number", { label: field.label }));
				return;
			}
			if (raw < field.min) issues.push(issue(field.key, `${field.label}不能小于 ${field.min}`, "field.min", {
				label: field.label,
				min: field.min
			}));
			if (raw > field.max) issues.push(issue(field.key, `${field.label}不能大于 ${field.max}`, "field.max", {
				label: field.label,
				max: field.max
			}));
		}
		function validateStringArray(value, field, issues) {
			const raw = value[field.key];
			if (raw === void 0) return;
			if (!Array.isArray(raw) || raw.some((entry) => typeof entry !== "string")) issues.push(issue(field.key, `${field.label}必须是字符串数组`, "field.stringArray", { label: field.label }));
		}
		function validateText(value, key, label, issues) {
			const raw = value[key];
			if (raw === void 0) return;
			if (typeof raw !== "string") issues.push(issue(key, `${label}必须是字符串`, "field.string", { label }));
		}
		function validateEnum(value, key, label, allowed, issues) {
			const raw = value[key];
			if (raw === void 0) return;
			if (typeof raw !== "string" || !allowed.has(raw)) issues.push(issue(key, `${label}不是允许的选项`, "field.option", { label }));
		}
		const DEFAULT_STORED_CONFIG = {
			search: {
				adapter: "searxng",
				adapters: {
					searxng: DEFAULT_SEARXNG_CONFIG,
					"local-direct": DEFAULT_LOCAL_DIRECT_CONFIG
				}
			},
			fetch: {
				adapter: "readable-http",
				adapters: {
					"readable-http": DEFAULT_READABLE_HTTP_CONFIG,
					"jina-reader": DEFAULT_JINA_READER_CONFIG,
					"wire-http": DEFAULT_WIRE_HTTP_CONFIG
				}
			},
			research: {
				enabled: true,
				maxResults: 8,
				maxFetch: 8,
				defaultFetchTop: 3,
				maxCharsPerPage: 12e3,
				maxTotalChars: 4e4,
				concurrency: 3,
				timeoutMs: 12e4,
				stage1TimeoutMs: 15e3,
				stage2TimeoutMs: 3e4,
				stage3TimeoutMs: 9e4,
				minUsableSources: 2,
				minFetchedPages: 1,
				offerFanout: true,
				requireStage3Approval: false,
				wayback: true,
				lateral: true,
				browser: false,
				browserVpnCheck: true,
				hound: true,
				houndCommand: "hound",
				houndExpectedVersion: "12.4.1",
				captchaProvider: "",
				captchaModel: ""
			},
			activation: {
				previousSearchProvider: "",
				previousFetchProvider: ""
			}
		};
		//#endregion
		//#region src/shared/diff.ts
		const SECTIONS = [
			"search",
			"fetch",
			"research",
			"activation"
		];
		function deepEqual(left, right) {
			if (Object.is(left, right)) return true;
			if (Array.isArray(left) && Array.isArray(right)) return left.length === right.length && left.every((entry, index) => deepEqual(entry, right[index]));
			if (isRecord(left) && isRecord(right)) {
				const leftKeys = Object.keys(left);
				const rightKeys = Object.keys(right);
				return leftKeys.length === rightKeys.length && leftKeys.every((key) => Object.hasOwn(right, key) && deepEqual(left[key], right[key]));
			}
			return false;
		}
		/** Merge known current values under a draft, preserving keys this page version does not know. */
		function mergeUnknown(current, draft) {
			if (isRecord(current) && isRecord(draft)) {
				const merged = { ...current };
				for (const [key, value] of Object.entries(draft)) merged[key] = mergeUnknown(current[key], value);
				return merged;
			}
			return draft;
		}
		/**
		* Produce one atomic batch: a section equal to its inherited base is unset, a
		* changed section is set with unknown keys preserved.
		*/
		function diffSections(draft, current, base, sections = SECTIONS) {
			const ops = [];
			for (const section of sections) {
				const next = draft[section];
				const previous = current[section];
				const inherited = base[section];
				if (deepEqual(next, inherited)) {
					ops.push({
						op: "unset",
						path: [section]
					});
					continue;
				}
				if (deepEqual(next, previous)) continue;
				ops.push({
					op: "set",
					path: [section],
					value: mergeUnknown(previous, next)
				});
			}
			return ops;
		}
		function isRecord(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value);
		}
		//#endregion
		//#region src/client/components/Feedback.tsx
		/** Small shared feedback surfaces for the settings page. */
		function StatusChip({ tone, loading, label, title }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: "dshst-status-chip",
				"data-tone": tone,
				title,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, {
					state: loading ? "ongoing" : tone === "success" ? "done" : tone === "warning" ? "warning" : "idle",
					size: 10
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: label })]
			});
		}
		function Notice({ tone, icon, title, children }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-notice",
				"data-tone": tone,
				role: tone === "error" ? "status" : void 0,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: "dshst-notice-icon",
					"aria-hidden": "true",
					children: icon
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-notice-copy",
					children: [title === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: title }) }), children]
				})]
			});
		}
		//#endregion
		//#region src/client/diagnostic-text.ts
		function formatDiagnostics(status) {
			const credentials = Object.entries(status.credentials).map(([ref, info]) => `${ref}=${info.configured ? "configured" : "unset"}${info.writable ? "" : " (read-only)"}`).join(", ");
			const sources = status.search.sources ?? status.search.instances;
			const lines = [
				`dsh-search-tools ${status.version}`,
				`config: ${status.configPath ?? "unknown"}`,
				`search: adapter=${status.search.adapter} available=${String(status.search.available)} registered=${String(status.search.registered)} instances=${status.search.instances} sources=${sources}`,
				`fetch: adapter=${status.fetch.adapter} available=${String(status.fetch.available)} registered=${String(status.fetch.registered)}`,
				`research: enabled=${String(status.research.enabled)} registered=${String(status.research.registered)}`,
				`credentials: ${credentials.length > 0 ? credentials : "none"}`,
				`cache: size=${status.cache.size} hits=${status.cache.hits} misses=${status.cache.misses}`,
				"errors:"
			];
			if (status.lastErrors.length === 0) lines.push("- none");
			for (const error of status.lastErrors) {
				const host = error.host === void 0 ? "" : ` ${error.host}`;
				lines.push(`- ${error.time} ${error.code}${host}: ${error.message}`);
			}
			return lines.join("\n");
		}
		//#endregion
		//#region src/client/issue-text.ts
		function issueText(issue, t) {
			if (issue.code !== void 0) {
				const translated = t(issue.code, issue.params);
				if (translated !== issue.code && translated.length > 0) return translated;
			}
			return issue.message;
		}
		//#endregion
		//#region src/client/components/Field.tsx
		/** Generic field renderer for adapter manifests. */
		function Field({ field, value, disabled = false, error, secretConfigured, secretWritable, text, t, onChange }) {
			if (field.kind === "instances") return null;
			const id = (0, react.useId)();
			const label = text(field.label);
			const hintId = `${id}-hint`;
			const errorId = `${id}-error`;
			const describedBy = [field.description === void 0 ? void 0 : hintId, error === void 0 ? void 0 : errorId].filter((entry) => entry !== void 0).join(" ") || void 0;
			const hint = field.description === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dshst-field-hint",
				id: hintId,
				children: text(field.description)
			});
			const errorLine = error === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dshst-field-error",
				id: errorId,
				role: "alert",
				children: error
			});
			if (field.kind === "boolean") return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-field",
				"data-kind": "switch",
				"data-invalid": error === void 0 ? void 0 : "true",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-field-copy",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dshst-field-label",
							children: label
						}),
						hint,
						errorLine
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-switch-line",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-switch-state",
						"aria-hidden": "true",
						children: t(value === true ? "on" : "off")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Switch, {
						checked: value === true,
						label,
						disabled,
						onChange
					})]
				})]
			});
			if (field.kind === "checkboxes") {
				const selected = Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : Array.isArray(field.default) ? field.default.filter((entry) => typeof entry === "string") : [];
				const caseInsensitive = field.options.every((option) => option.value === option.value.toLowerCase());
				const matches = (entry, option) => entry === option || caseInsensitive && entry.trim().toLowerCase() === option;
				const toggle = (option, checked) => {
					const without = selected.filter((entry) => !matches(entry, option));
					onChange(checked ? [.../* @__PURE__ */ new Set([...without, option])] : without);
				};
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-field",
					"data-kind": "checkboxes",
					"data-invalid": error === void 0 ? void 0 : "true",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("fieldset", {
							className: "dshst-checkbox-fieldset",
							"aria-describedby": describedBy,
							"aria-invalid": error !== void 0,
							"aria-required": field.required === true,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("legend", {
								className: "dshst-field-label",
								children: label
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dshst-checkbox-list",
								children: field.options.map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Checkbox, {
									checked: selected.some((entry) => matches(entry, option.value)),
									label: text(option.label),
									disabled,
									onChange: (checked) => {
										toggle(option.value, checked);
									}
								}, option.value))
							})]
						}),
						hint,
						errorLine
					]
				});
			}
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-field",
				"data-kind": field.kind,
				"data-invalid": error === void 0 ? void 0 : "true",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
						className: "dshst-field-label",
						htmlFor: `${id}-input`,
						children: label
					}),
					field.kind === "select" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
						id: `${id}-input`,
						className: "dshst-select",
						value: typeof value === "string" ? value : String(field.default ?? ""),
						disabled,
						"aria-invalid": error !== void 0,
						"aria-describedby": describedBy,
						onChange: (event) => onChange(event.target.value),
						children: field.options.map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
							value: option.value,
							children: text(option.label)
						}, option.value))
					}) : field.kind === "number" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-unit-wrap",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
							id: `${id}-input`,
							className: "dshst-input",
							type: "number",
							min: field.min,
							max: field.max,
							step: field.step,
							value: typeof value === "number" ? String(value) : "",
							disabled,
							"aria-invalid": error !== void 0,
							"aria-describedby": describedBy,
							onChange: (event) => {
								const next = Number(event.target.value);
								onChange(Number.isFinite(next) ? next : field.default ?? 0);
							}
						}), field.unit === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dshst-unit",
							children: field.unit
						})]
					}) : field.kind === "tags" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TagsField, {
						field,
						value,
						disabled,
						error,
						text,
						t,
						describedBy,
						onChange
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
						id: `${id}-input`,
						className: "dshst-input",
						type: field.kind === "password" ? "password" : field.kind === "url" ? "url" : "text",
						autoComplete: field.kind === "password" ? "new-password" : void 0,
						placeholder: field.placeholder,
						value: typeof value === "string" ? value : "",
						disabled: disabled || field.kind === "password" && field.secretRef !== void 0 && secretWritable === false,
						"aria-invalid": error !== void 0,
						"aria-describedby": describedBy,
						onChange: (event) => onChange(event.target.value)
					}),
					field.kind === "password" && field.secretRef !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: secretConfigured === true ? t("secretConfiguredHint") : t("secretUnsetHint")
					}) : null,
					hint,
					errorLine
				]
			});
		}
		function TagsField({ field, value, disabled, error, text, t, describedBy, onChange }) {
			const [draft, setDraft] = (0, react.useState)("");
			const tags = Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : [];
			const add = () => {
				const next = draft.trim();
				if (next.length === 0) return;
				if (!tags.includes(next)) onChange([...tags, next]);
				setDraft("");
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dshst-tags",
				children: tags.map((tag) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
					className: "dshst-tag-chip",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
						tone: "neutral",
						children: tag
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dshst-tag-remove",
						"aria-label": `${t("remove")} ${tag}`,
						disabled,
						onClick: () => onChange(tags.filter((entry) => entry !== tag)),
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutlineRegular, { size: 11 })
					})]
				}, tag))
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-tag-add",
				style: { marginTop: tags.length === 0 ? 0 : 8 },
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
					className: "dshst-input",
					value: draft,
					"aria-label": `${text(field.label)} ${t("add")}`,
					"aria-describedby": describedBy,
					placeholder: "placeholder" in field ? field.placeholder : void 0,
					disabled,
					"aria-invalid": error !== void 0,
					onChange: (event) => {
						setDraft(event.target.value);
					},
					onKeyDown: (event) => {
						if (event.key === "Enter") {
							event.preventDefault();
							add();
						}
					}
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
					size: "sm",
					variant: "outline",
					disabled,
					onClick: add,
					children: t("add")
				})]
			})] });
		}
		//#endregion
		//#region src/client/provider-ids.ts
		/** Stable provider ids used by the page, takeover warning, and overview cards. */
		const SEARCH_PROVIDER = "dsh-search-tools";
		const FETCH_PROVIDER = "dsh-search-tools-fetch";
		//#endregion
		//#region src/client/settings-utils.ts
		const BUILTIN_VALIDATORS = {
			"search:searxng": validateSearxngConfig,
			"search:local-direct": validateLocalDirectConfig,
			"fetch:readable-http": validateReadableHttpConfig,
			"fetch:jina-reader": validateJinaReaderConfig,
			"fetch:wire-http": validateWireHttpConfig
		};
		function adapterState(manifest, config) {
			if (config === void 0) return "setup";
			const instances = manifest.fields.find((field) => field.kind === "instances");
			if (instances !== void 0) {
				if (!hasEnabledInstances(getPath(config, instances.key))) return "setup";
			} else if (!hasMeaningfulConfig(manifest, config)) return "setup";
			return validateAdapterConfig(manifest, config).length > 0 ? "attention" : "ready";
		}
		function hasMeaningfulConfig(manifest, config) {
			return manifest.fields.filter((field) => field.kind !== "boolean" && field.kind !== "instances").some((field) => {
				const stored = getPath(config, field.key);
				const value = stored === void 0 ? getPath(manifest.defaults, field.key) : stored;
				if (typeof value === "string") return value.trim().length > 0;
				if (Array.isArray(value)) return value.length > 0;
				return value !== void 0 && value !== null;
			});
		}
		function validateAdapterConfig(manifest, config) {
			const validator = BUILTIN_VALIDATORS[`${manifest.kind}:${manifest.id}`];
			return validator === void 0 ? validateManifestConfig(manifest, config).issues : validator(config).issues;
		}
		function findManifest(list, id) {
			return list.find((manifest) => manifest.id === id);
		}
		function adapterConfig(section, id) {
			return section.adapters[id] ?? {};
		}
		function hasEnabledInstances(value) {
			if (!Array.isArray(value)) return false;
			return value.some((entry) => isRecord$1(entry) && entry.enabled !== false && typeof entry.url === "string" && entry.url.trim().length > 0);
		}
		function isHttpUrl(value) {
			try {
				const url = new URL(value);
				return url.protocol === "http:" || url.protocol === "https:";
			} catch {
				return false;
			}
		}
		//#endregion
		//#region src/client/components/SectionCard.tsx
		function SectionCard({ icon, title, description, aside, children, className = "" }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: `dshst-card ${className}`.trim(),
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-card-head",
					children: [
						icon === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dshst-card-icon",
							"aria-hidden": "true",
							children: icon
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-card-copy",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
								className: "dshst-card-title",
								children: title
							}), description === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dshst-card-desc",
								children: description
							})]
						}),
						aside === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dshst-card-aside",
							children: aside
						})
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dshst-card-body",
					children
				})]
			});
		}
		//#endregion
		//#region src/client/tabs/DiagnosticsTab.tsx
		/** Diagnostics tab: runtime facts, config path, maintenance, and recent errors. */
		function DiagnosticsTab({ model }) {
			const { t, status, copyDiagnostics, copyPath, clearCache, clearDiagnostics } = model;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-stack",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(SectionCard, {
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconGaugeOutlineRegular, { size: 16 }),
					title: t("diagnostics"),
					description: t("configPathHint"),
					aside: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
						tone: "outline",
						children: ["v", status?.version ?? "—"]
					}),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-stat-grid",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dshst-stat",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-label",
											children: t("version")
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-value",
											children: status?.version ?? "—"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-meta",
											children: "dsh-search-tools"
										})
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dshst-stat",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-label",
											children: t("searchSources")
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-value",
											children: status?.search.sources ?? status?.search.instances ?? 0
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-meta",
											children: (status?.search.sources ?? status?.search.instances ?? 0) === 1 ? t("oneSource") : t("sourcesCount", { n: status?.search.sources ?? status?.search.instances ?? 0 })
										})
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dshst-stat",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-label",
											children: t("cache")
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-value",
											children: status?.cache.size ?? 0
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-meta",
											children: t("entries", { n: status?.cache.size ?? 0 })
										})
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dshst-stat",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-label",
											children: t("lastErrors")
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-value",
											children: status?.lastErrors.length ?? 0
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-stat-meta",
											children: status?.lastErrors.length ? t("attentionNeeded") : t("noErrors")
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-path-row",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-label",
									children: t("configPath")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.PathLabel, {
									className: "dshst-path",
									path: status?.configPath ?? "—"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									size: "sm",
									variant: "ghost",
									icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCopyOutlineRegular, { size: 13 }),
									disabled: status?.configPath == null,
									onClick: () => {
										copyPath();
									},
									"aria-label": t("copyPath")
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "dshst-field-hint",
							"data-testid": "runtime-state",
							children: `${t("fetch")}: ${status?.fetch.available ? t("available") : t("notAvailable")} · ${t("research")}: ${status?.research.registered ? t("registered") : t("notRegistered")}`
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-actions",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								size: "sm",
								variant: "outline",
								disabled: status === void 0,
								onClick: () => {
									copyDiagnostics();
								},
								children: t("copyDiagnostics")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								size: "sm",
								variant: "ghost",
								disabled: status === void 0,
								onClick: () => {
									clearCache();
								},
								children: t("clearCache")
							})]
						})
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(SectionCard, {
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconWarningTriangleOutlineRegular, { size: 16 }),
					title: t("lastErrors"),
					description: t("lastErrorsHint"),
					children: [status?.lastErrors.length ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: "dshst-error-list",
						children: status.lastErrors.map((error) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
							className: "dshst-error-item",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dshst-error-dot",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dshst-error-meta",
								children: [
									error.time,
									" · ",
									error.code,
									error.host === void 0 ? "" : ` · ${error.host}`
								]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dshst-error-message",
								children: error.message
							})] })]
						}, `${error.time}:${error.code}`))
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: t("noErrors")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-actions",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							size: "sm",
							variant: "ghost",
							icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconTrashOutlineRegular, { size: 13 }),
							disabled: status?.lastErrors.length === 0,
							onClick: () => {
								clearDiagnostics();
							},
							children: t("clearErrors")
						})
					})]
				})]
			});
		}
		//#endregion
		//#region src/client/components/InstanceCard.tsx
		/** Per-instance editor: one card per backend endpoint, with inline connection test. */
		function InstanceEditor({ value, disabled, invalid, t, onTest, testingUrl, results = {}, onChange }) {
			const instances = Array.isArray(value) ? value.filter((entry) => typeof entry === "object" && entry !== null && typeof entry.url === "string") : [];
			const update = (index, patch) => {
				onChange(instances.map((entry, current) => current === index ? {
					...entry,
					...patch
				} : entry));
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-instances",
				children: [
					instances.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: t("noInstanceRows")
					}) : null,
					instances.map((instance, index) => {
						const result = results[instance.url];
						const testing = testingUrl === instance.url;
						return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-instance-card",
							"data-enabled": instance.enabled,
							"data-invalid": invalid === true || result?.ok === false ? "true" : void 0,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dshst-instance-head",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-instance-number",
											"aria-hidden": "true",
											children: String(index + 1).padStart(2, "0")
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-instance-name",
											children: instance.label.trim().length > 0 ? instance.label : t("instanceNLabel", { n: index + 1 })
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: "dshst-instance-state",
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dshst-instance-state-dot",
												"aria-hidden": "true"
											}), t(instance.enabled ? "on" : "off")]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Switch, {
											checked: instance.enabled,
											label: t("enableInstanceN", { n: index + 1 }),
											disabled: disabled ?? false,
											onChange: (checked) => update(index, { enabled: checked })
										})
									]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dshst-instance-fields",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: "dshst-instance-field",
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-instance-field-label",
											children: t("instanceUrl")
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
											className: "dshst-input",
											"aria-label": t("instanceNAddress", { n: index + 1 }),
											placeholder: "https://searxng.example.com",
											value: instance.url,
											disabled,
											"aria-invalid": invalid === true,
											onChange: (event) => update(index, { url: event.target.value })
										})]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: "dshst-instance-field",
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-instance-field-label",
											children: t("label")
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
											className: "dshst-input",
											"aria-label": t("instanceNLabel", { n: index + 1 }),
											placeholder: t("instanceLabelPlaceholder"),
											value: instance.label,
											disabled,
											onChange: (event) => update(index, { label: event.target.value })
										})]
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dshst-instance-foot",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "dshst-instance-actions",
										children: [onTest === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											size: "sm",
											variant: "outline",
											"aria-label": `${testing ? t("testing") : t("testInstance")} ${index + 1}`,
											disabled: disabled || testingUrl !== void 0 || instance.url.trim().length === 0,
											onClick: () => {
												onTest(instance);
											},
											children: testing ? t("testing") : t("testInstance")
										}), result === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											title: result.message,
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
												tone: result.ok ? "success" : "danger",
												children: result.ok ? t("instanceTestOk", { ms: result.latencyMs ?? 0 }) : t("instanceTestFail")
											})
										})]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "dshst-instance-actions",
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
												size: "sm",
												variant: "ghost",
												"aria-label": t("moveUp"),
												icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronUpOutlineRegular, { size: 14 }),
												disabled: disabled || index === 0,
												onClick: () => onChange(swap(instances, index, index - 1))
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
												size: "sm",
												variant: "ghost",
												"aria-label": t("moveDown"),
												icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronDownOutlineRegular, { size: 14 }),
												disabled: disabled || index === instances.length - 1,
												onClick: () => onChange(swap(instances, index, index + 1))
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
												size: "sm",
												variant: "ghost",
												className: "dshst-icon-danger",
												"aria-label": t("remove"),
												icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconTrashOutlineRegular, { size: 14 }),
												disabled,
												onClick: () => onChange(instances.filter((_entry, current) => current !== index))
											})
										]
									})]
								})
							]
						}, index);
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "dshst-add-instance",
						disabled,
						onClick: () => onChange([...instances, {
							url: "",
							label: "",
							enabled: true
						}]),
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlusOutlineRegular, { size: 14 }), t("addInstance")]
					})
				]
			});
		}
		function swap(items, left, right) {
			const copy = [...items];
			const value = copy[left];
			copy[left] = copy[right];
			copy[right] = value;
			return copy;
		}
		//#endregion
		//#region src/client/components/AdapterForm.tsx
		/** Manifest-driven fields, optional groups, collapsed advanced settings, and write-only secrets. */
		/**
		* Resolve manifest groups without requiring every adapter to declare them.
		* Unknown group ids fall back to the first group; advanced fields without a
		* declared advanced group get a generated disclosure.
		*/
		function resolveAdapterGroups(manifest, text, t) {
			const groups = (manifest.groups ?? []).map((group) => ({
				id: group.id,
				label: text(group.label),
				description: group.description === void 0 ? void 0 : text(group.description),
				advanced: group.advanced === true,
				fields: [],
				secrets: []
			}));
			const fallbackId = "__configured";
			if (groups.length === 0) groups.push({
				id: fallbackId,
				label: t("configuration"),
				description: void 0,
				advanced: false,
				fields: [],
				secrets: []
			});
			const firstId = groups[0]?.id ?? fallbackId;
			const groupFor = (id, advanced) => {
				if (id !== void 0) {
					const found = groups.find((group) => group.id === id);
					if (found !== void 0) return found;
				}
				if (advanced === true) {
					const existing = groups.find((group) => group.id === "__advanced" || group.advanced);
					if (existing !== void 0) return existing;
					const created = {
						id: "__advanced",
						label: t("advanced"),
						description: void 0,
						advanced: true,
						fields: [],
						secrets: []
					};
					groups.push(created);
					return created;
				}
				return groups.find((group) => group.id === firstId) ?? groups[0];
			};
			for (const field of manifest.fields) groupFor(field.group, field.advanced).fields.push(field);
			for (const secret of manifest.secretRefs ?? []) groupFor(secret.group, secret.advanced).secrets.push(secret);
			return groups.filter((group) => group.fields.length > 0 || group.secrets.length > 0);
		}
		function AdapterForm({ manifest, config, errors, disabled, text, t, groupIds, onTestInstance, testingInstanceUrl, instanceResults, secretInfo, secretDrafts, secretBusy, secretErrors, onSecretDraft, onSecretSave, onSecretClear, onChange }) {
			const groups = resolveAdapterGroups(manifest, text, t).filter((group) => groupIds === void 0 || groupIds.includes(group.id));
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-group-list",
				children: [manifest.notice === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Notice, {
					tone: "warning",
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconWarningTriangleOutlineRegular, { size: 14 }),
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: text(manifest.notice) })
				}), groups.map((group) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GroupBlock, {
					group,
					config,
					defaults: manifest.defaults,
					errors,
					disabled,
					text,
					t,
					onTestInstance,
					testingInstanceUrl,
					instanceResults,
					secretInfo,
					secretDrafts,
					secretBusy,
					secretErrors,
					onSecretDraft,
					onSecretSave,
					onSecretClear,
					onChange
				}, group.id))]
			});
		}
		function GroupBlock({ group, config, defaults, errors, disabled, text, t, onTestInstance, testingInstanceUrl, instanceResults, secretInfo, secretDrafts, secretBusy, secretErrors, onSecretDraft, onSecretSave, onSecretClear, onChange }) {
			const body = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [group.fields.map((field) => {
				const issue = errors.find((entry) => entry.path === field.key || entry.path.startsWith(`${field.key}[`));
				const error = issue === void 0 ? void 0 : issueText(issue, t);
				if (field.kind === "instances") return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-field",
					"data-kind": "instances",
					"data-invalid": error === void 0 ? void 0 : "true",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dshst-field-label",
							children: text(field.label)
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(InstanceEditor, {
							value: getPath(config, field.key),
							disabled,
							invalid: error !== void 0,
							t,
							onTest: onTestInstance,
							testingUrl: testingInstanceUrl,
							results: instanceResults,
							onChange: (instances) => onChange(setPath(config, field.key, instances))
						}),
						field.description === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "dshst-field-hint",
							children: text(field.description)
						}),
						error === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "dshst-field-error",
							role: "alert",
							children: error
						})
					]
				}, field.key);
				const stored = getPath(config, field.key);
				const value = stored === void 0 ? getPath(defaults, field.key) : stored;
				return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Field, {
					field,
					value,
					disabled,
					error,
					secretConfigured: secretConfiguredFor(field, config, secretInfo),
					secretWritable: secretWritableFor(field, config, secretInfo),
					text,
					t,
					onChange: (value) => onChange(setPath(config, field.key, value))
				}, field.key);
			}), group.secrets.map((secret) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SecretField, {
				secret,
				config,
				info: secretInfo[secret.ref],
				draft: secretDrafts[secret.ref] ?? "",
				busy: secretBusy === secret.ref,
				error: secretErrors?.[secret.ref],
				disabled,
				text,
				t,
				onDraft: onSecretDraft,
				onSave: onSecretSave,
				onClear: onSecretClear
			}, secret.ref))] });
			if (group.advanced) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("details", {
				className: "dshst-disclosure",
				"data-testid": `adapter-group-${group.id}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("summary", { children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-disclosure-chevron",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronDownOutlineRegular, { size: 14 })
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-disclosure-title",
						children: group.label
					}),
					group.description === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-disclosure-desc",
						children: group.description
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-disclosure-count",
						children: t("fieldCount", { n: group.fields.length + group.secrets.length })
					})
				] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dshst-disclosure-body",
					children: body
				})]
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dshst-group",
				"data-testid": `adapter-group-${group.id}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-group-head",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
						className: "dshst-group-title",
						children: group.label
					}), group.description === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-group-desc",
						children: group.description
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dshst-group-body",
					children: body
				})]
			});
		}
		function SecretField({ secret, config, info, draft, busy, error, disabled, text, t, onDraft, onSave, onClear }) {
			const authType = getPath(config, "auth.type");
			if (secret.authType !== void 0 && secret.authType !== authType) return null;
			const id = (0, react.useId)();
			const configured = info?.configured === true;
			const writable = info?.writable !== false && !disabled;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-field",
				"data-kind": "secret",
				"data-invalid": error === void 0 ? void 0 : "true",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-field-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: "dshst-field-label",
							htmlFor: `${id}-secret`,
							children: text(secret.label)
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
							tone: configured ? "success" : "outline",
							children: configured ? t("secretConfigured") : t("secretUnset")
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
						id: `${id}-secret`,
						className: "dshst-input",
						type: "password",
						autoComplete: "new-password",
						value: draft,
						disabled: !writable || busy,
						"aria-invalid": error !== void 0,
						onChange: (event) => {
							onDraft(secret.ref, event.target.value);
						}
					}),
					error === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-error",
						role: "alert",
						children: error
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
						className: "dshst-field-hint",
						children: [
							configured ? t("secretConfiguredHint") : t("secretUnsetHint"),
							info?.source === void 0 ? "" : ` · ${t("secretSource", { source: info.source })}`,
							" · ",
							t("secretTestHint")
						]
					}),
					secret.description === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: text(secret.description)
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-actions",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							size: "sm",
							variant: "outline",
							disabled: !writable || busy || draft.length === 0,
							onClick: () => {
								onSave(secret.ref);
							},
							children: t("saveSecret")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							size: "sm",
							variant: "ghost",
							disabled: !writable || busy || !configured,
							onClick: () => {
								onClear(secret.ref);
							},
							children: t("clearSecret")
						})]
					})
				]
			});
		}
		function secretConfiguredFor(field, _config, info) {
			if (field.kind !== "password" || field.secretRef === void 0) return void 0;
			return info[field.secretRef]?.configured === true;
		}
		function secretWritableFor(field, _config, info) {
			if (field.kind !== "password" || field.secretRef === void 0) return void 0;
			return info[field.secretRef]?.writable !== false;
		}
		//#endregion
		//#region src/client/components/AdapterPicker.tsx
		/** Radio-card adapter picker with per-adapter configured state. */
		function AdapterPicker({ manifests, value, configs, refreshing, disabled = false, text, t, onRefresh, onChange }) {
			const labelId = (0, react.useId)();
			const hintId = (0, react.useId)();
			const groupName = (0, react.useId)();
			const selected = manifests.find((manifest) => manifest.id === value);
			const missing = value.length > 0 && selected === void 0;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-picker",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-picker-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dshst-picker-label",
							id: labelId,
							children: t("adapter")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "dshst-field-hint",
							id: hintId,
							children: t("adapterHint")
						})] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							size: "sm",
							variant: "outline",
							icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconRefreshOutlineRegular, { size: 13 }),
							disabled: disabled || refreshing,
							onClick: onRefresh,
							children: refreshing ? t("refreshingAdapters") : t("refreshAdapters")
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-picker-grid",
						role: "radiogroup",
						"aria-labelledby": labelId,
						"aria-describedby": hintId,
						children: [missing ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "dshst-adapter-card",
							"data-selected": "true",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "radio",
								name: groupName,
								value,
								checked: true,
								disabled,
								onChange: () => {
									onChange(value);
								}
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "dshst-adapter-body",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: "dshst-adapter-head",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dshst-adapter-name",
										children: t("adapterNotInstalled", { id: value })
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
										tone: "warning",
										children: t("adapterNotInstalledTag")
									})]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-adapter-desc",
									children: t("adapterMissingHint")
								})]
							})]
						}) : null, manifests.map((manifest) => {
							const state = adapterState(manifest, configs[manifest.id]);
							const status = state === "ready" ? t("adapterConfigured") : state === "attention" ? t("adapterNeedsAttention") : t("adapterNeedsSetup");
							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "dshst-adapter-card",
								"data-selected": value === manifest.id,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "radio",
									name: groupName,
									value: manifest.id,
									checked: value === manifest.id,
									disabled,
									onChange: () => {
										onChange(manifest.id);
									}
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: "dshst-adapter-body",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: "dshst-adapter-head",
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dshst-adapter-name",
												children: text(manifest.label)
											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
												tone: state === "ready" ? "success" : state === "attention" ? "warning" : "outline",
												children: status
											})]
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-adapter-desc",
											children: text(manifest.description)
										}),
										manifest.capabilities === void 0 || manifest.capabilities.length === 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dshst-adapter-tags",
											children: manifest.capabilities.map((capability) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "dshst-capability",
												children: capability
											}, capability))
										})
									]
								})]
							}, manifest.id);
						})]
					}),
					manifests.length === 0 && !missing ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: t("noAdapters")
					}) : null
				]
			});
		}
		//#endregion
		//#region src/client/components/TestConsole.tsx
		/** Inline search/fetch test controls and the structured result reader. */
		function TestConsole({ t, kind, value, placeholder, label, testing, disabled, onChange, onTest }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dshst-console",
				"data-kind": kind,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-console-row",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
						className: "dshst-input",
						"aria-label": label,
						value,
						placeholder,
						disabled: testing,
						onChange: (event) => {
							onChange(event.target.value);
						},
						onKeyDown: (event) => {
							if (event.key === "Enter" && !disabled) {
								event.preventDefault();
								onTest();
							}
						}
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
						className: "dshst-console-btn",
						size: "sm",
						variant: "outline",
						icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlayOutlineRegular, { size: 13 }),
						"aria-label": `${t("test")} ${label}`,
						disabled,
						onClick: onTest,
						children: testing ? t("testing") : t("test")
					})]
				})
			});
		}
		function TestResult({ preview, t }) {
			const ref = (0, react.useRef)(null);
			const [contentOpen, setContentOpen] = (0, react.useState)(true);
			const [copy, setCopy] = (0, react.useState)("idle");
			(0, react.useEffect)(() => {
				if (preview === void 0) return;
				setContentOpen(true);
				setCopy("idle");
				const node = ref.current;
				if (node !== null && typeof node.scrollIntoView === "function") node.scrollIntoView({ block: "nearest" });
			}, [preview]);
			if (preview === void 0) return null;
			const copyContent = async () => {
				try {
					if (navigator.clipboard === void 0 || preview.content === void 0) throw new Error("clipboard unavailable");
					await navigator.clipboard.writeText(preview.content);
					setCopy("copied");
				} catch {
					setCopy("failed");
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-test-result",
				ref,
				"aria-live": "polite",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-test-head",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dshst-test-title",
								children: t("preview")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
								tone: preview.ok ? "success" : "danger",
								children: preview.ok ? t("testOk") : t("testFail")
							}),
							preview.elapsedMs === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dshst-field-hint",
								children: t("elapsedMs", { ms: preview.elapsedMs })
							})
						]
					}),
					preview.message === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-error",
						children: preview.message
					}),
					preview.kind === "search" ? (preview.sources ?? []).length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: t("noResults")
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: "dshst-source-list",
						children: (preview.sources ?? []).map((source, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
							className: "dshst-source",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
									className: "dshst-source-title",
									href: source.url,
									target: "_blank",
									rel: "noreferrer noopener",
									children: source.title ?? source.url
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: "dshst-source-url",
									children: source.url
								}),
								source.snippet === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: "dshst-source-snippet",
									children: source.snippet
								})
							]
						}, `${source.url}:${index}`))
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-console",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
							className: "dshst-field-hint",
							children: [
								preview.url ?? "",
								preview.statusCode === void 0 ? "" : ` · HTTP ${preview.statusCode}`,
								preview.bodyKind === void 0 ? "" : ` · ${preview.bodyKind}`,
								preview.chars === void 0 ? "" : ` · ${preview.chars} ${t("chars")}`,
								preview.truncated === true ? ` · ${t("truncated")}` : ""
							]
						}), preview.content === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-reader",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dshst-reader-bar",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-field-hint",
									children: t("fetchReaderTitle")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dshst-actions",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										size: "sm",
										variant: "ghost",
										className: "dshst-copy-btn",
										icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCopyOutlineRegular, { size: 13 }),
										"aria-label": t("copyContent"),
										onClick: () => {
											copyContent();
										},
										children: copy === "copied" ? t("copiedContent") : copy === "failed" ? t("copyFailed") : t("copyContent")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										size: "sm",
										variant: "ghost",
										"aria-expanded": contentOpen,
										onClick: () => {
											setContentOpen((value) => !value);
										},
										children: contentOpen ? t("hideContent") : t("showContent")
									})]
								})]
							}), contentOpen ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dshst-codeblock dshst-fetch-code",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.CodeBlock, {
									code: preview.content,
									lang: preview.bodyKind === "html" ? "html" : "text",
									showHeader: false,
									copyLabel: t("copyContent"),
									copiedLabel: t("copiedContent")
								})
							}) : null]
						})]
					}),
					preview.kind === "search" && (preview.notes?.length ?? 0) > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: t("searchNotes")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: "dshst-research-list",
						children: (preview.notes ?? []).map((note) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: note }, note))
					})] }) : null
				]
			});
		}
		//#endregion
		//#region src/client/tabs/FetchTab.tsx
		/** Fetch tab: backend, extraction limits, and the fetch reader test console. */
		function FetchTab({ model }) {
			const { t, text, draft, adapters, fetchIssues, readOnly, preview, testing, fetchUrl, setFetchUrl, refreshingAdapters, credentialInfo, secretDrafts, secretBusy, secretErrors, edit, onRefreshAdapters, onSelectAdapter, onSecretDraft, onSecretSave, onSecretClear, runFetchTest } = model;
			const manifest = findManifest(adapters.fetch, draft.fetch.adapter);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-stack",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(SectionCard, {
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconBrowseOutlineRegular, { size: 16 }),
					title: t("fetchBackend"),
					description: t("fetchTabHint"),
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(AdapterPicker, {
						manifests: adapters.fetch,
						value: draft.fetch.adapter,
						configs: draft.fetch.adapters,
						refreshing: refreshingAdapters,
						disabled: readOnly,
						text,
						t,
						onRefresh: () => {
							onRefreshAdapters();
						},
						onChange: (id) => {
							onSelectAdapter("fetch", id);
						}
					}), manifest === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AdapterForm, {
						manifest,
						config: adapterConfig(draft.fetch, draft.fetch.adapter),
						errors: fetchIssues,
						disabled: readOnly,
						text,
						t,
						secretInfo: credentialInfo,
						secretDrafts,
						secretBusy,
						secretErrors,
						onSecretDraft,
						onSecretSave: (ref) => {
							onSecretSave(ref);
						},
						onSecretClear: (ref) => {
							onSecretClear(ref);
						},
						onChange: (config) => edit({
							...draft,
							fetch: {
								...draft.fetch,
								adapters: {
									...draft.fetch.adapters,
									[draft.fetch.adapter]: config
								}
							}
						})
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(SectionCard, {
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlayOutlineRegular, { size: 16 }),
					title: t("testConsole"),
					description: t("testFetchHint"),
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TestConsole, {
						t,
						kind: "fetch",
						value: fetchUrl,
						placeholder: t("url"),
						label: t("url"),
						testing: testing === "fetch",
						disabled: testing !== void 0,
						onChange: setFetchUrl,
						onTest: () => {
							runFetchTest();
						}
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TestResult, {
						preview: preview?.kind === "fetch" ? preview : void 0,
						t
					})]
				})]
			});
		}
		//#endregion
		//#region src/client/tabs/OverviewTab.tsx
		/** Overview tab: health summary, takeover cards, and the shared test console. */
		function OverviewTab({ model }) {
			const { t, status, currentSearch, currentFetch, query, setQuery, fetchUrl, setFetchUrl, testing, preview, runSearchTest, runFetchTest, setProvider, readOnly, onOpenTab } = model;
			const searchActive = currentSearch === SEARCH_PROVIDER;
			const fetchActive = currentFetch === FETCH_PROVIDER;
			const searchSources = status?.search.sources ?? status?.search.instances ?? 0;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-stat-grid",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-stat",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-label",
									children: t("searchSources")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-value",
									children: searchSources
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-meta",
									children: searchSources === 1 ? t("oneSource") : t("sourcesCount", { n: searchSources })
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-stat",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-label",
									children: t("cache")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-value",
									children: status?.cache.size ?? 0
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-meta",
									children: t("entries", { n: status?.cache.size ?? 0 })
								})
							]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-stat",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-label",
									children: t("lastErrors")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-value",
									children: status?.lastErrors.length ?? 0
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dshst-stat-meta",
									children: status?.lastErrors.length ? t("attentionNeeded") : t("noErrors")
								})
							]
						})
					]
				}),
				status !== void 0 && searchSources === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-empty",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-empty-icon",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconSearchOutlineRegular, { size: 18 })
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-empty-copy",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
								className: "dshst-empty-title",
								children: t("emptyTitle")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dshst-empty-desc",
								children: t("emptyHint")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								size: "sm",
								variant: "primary",
								onClick: () => {
									onOpenTab("search");
								},
								children: t("emptyAction")
							})
						]
					})]
				}) : null,
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-grid2",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(PowerCard, {
						active: searchActive,
						mark: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconSearchOutlineRegular, { size: 16 }),
						title: t("takeover"),
						description: t("takeoverHint"),
						current: searchActive ? SEARCH_PROVIDER : t("defaultProvider"),
						currentLabel: t("currentProvider"),
						activeLabel: t("searchTakeoverTag"),
						idleLabel: t("defaultProvider"),
						switchLabel: searchActive ? t("disableSearchTakeover") : t("takeover"),
						disabled: readOnly,
						t,
						onToggle: (next) => {
							setProvider("search", next);
						},
						onConfigure: () => {
							onOpenTab("search");
						}
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PowerCard, {
						active: fetchActive,
						mark: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconBrowseOutlineRegular, { size: 16 }),
						title: t("takeoverFetch"),
						description: t("takeoverFetchHint"),
						current: fetchActive ? FETCH_PROVIDER : t("defaultProvider"),
						currentLabel: t("currentFetchProvider"),
						activeLabel: t("fetchTakeoverTag"),
						idleLabel: t("defaultProvider"),
						switchLabel: fetchActive ? t("disableFetchTakeover") : t("takeoverFetch"),
						disabled: readOnly,
						t,
						onToggle: (next) => {
							setProvider("fetch", next);
						},
						onConfigure: () => {
							onOpenTab("fetch");
						}
					})]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(SectionCard, {
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlayOutlineRegular, { size: 16 }),
					title: t("testConsole"),
					description: t("testConsoleHint"),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TestConsole, {
							t,
							kind: "search",
							value: query,
							placeholder: t("query"),
							label: t("query"),
							testing: testing === "search",
							disabled: testing !== void 0,
							onChange: setQuery,
							onTest: () => {
								runSearchTest();
							}
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TestConsole, {
							t,
							kind: "fetch",
							value: fetchUrl,
							placeholder: t("url"),
							label: t("url"),
							testing: testing === "fetch",
							disabled: testing !== void 0,
							onChange: setFetchUrl,
							onTest: () => {
								runFetchTest();
							}
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TestResult, {
							preview,
							t
						})
					]
				})
			] });
		}
		function PowerCard({ active, mark, title, description, current, currentLabel, activeLabel, idleLabel, switchLabel, disabled, t, onToggle, onConfigure }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dshst-card dshst-power",
				"data-active": active,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-power-head",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dshst-power-mark",
								"aria-hidden": "true",
								children: mark
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dshst-power-copy",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
									className: "dshst-card-title",
									children: title
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: "dshst-card-desc",
									children: description
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Switch, {
								checked: active,
								label: switchLabel,
								disabled,
								onChange: onToggle
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-power-meta",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dshst-power-label",
								children: currentLabel
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("code", {
								className: "dshst-code-inline",
								children: current
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
								tone: active ? "info" : "outline",
								children: active ? activeLabel : idleLabel
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-power-actions",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							size: "sm",
							variant: "ghost",
							"aria-label": `${t("configure")} ${title}`,
							onClick: onConfigure,
							children: t("configure")
						})
					})
				]
			});
		}
		//#endregion
		//#region src/client/components/ResearchBudget.tsx
		function ResearchBudget({ research, t }) {
			const total = research.defaultFetchTop * research.maxCharsPerPage;
			const totalPercent = Math.min(100, Math.round(total / Math.max(1, research.maxTotalChars) * 100));
			const pagePercent = Math.min(100, Math.round(research.maxCharsPerPage / Math.max(1, research.maxTotalChars) * 100));
			const tone = total > research.maxTotalChars ? "error" : total > research.maxTotalChars * .85 ? "warning" : void 0;
			const remaining = Math.max(0, research.maxTotalChars - total);
			const format = new Intl.NumberFormat();
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-budget",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-budget-row",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-budget-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dshst-budget-label",
							children: t("budgetPerPage")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dshst-budget-value",
							children: t("budgetShare", { n: pagePercent })
						})]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-meter",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dshst-meter-fill",
							style: { width: `${pagePercent}%` }
						})
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-budget-row",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-budget-head",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dshst-budget-label",
								children: t("budgetProjected")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dshst-budget-value",
								children: t("budgetProjectedValue", {
									used: format.format(total),
									total: format.format(research.maxTotalChars)
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dshst-meter",
							role: "progressbar",
							"aria-label": t("budgetProjected"),
							"aria-valuemin": 0,
							"aria-valuemax": 100,
							"aria-valuenow": totalPercent,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dshst-meter-fill",
								"data-tone": tone,
								style: { width: `${totalPercent}%` }
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dshst-budget-label",
							children: t("budgetRemaining", { n: format.format(remaining) })
						})
					]
				})]
			});
		}
		//#endregion
		//#region src/research/prompt.ts
		const RESEARCH_TOOL_NAME = "web_research";
		const RESEARCH_TOOL_DESCRIPTION = "Search the web privately first, recover dead links and alternate copies, and return readable page content in one call. Supply facet queries for thorough research. If private evidence stays thin, a card offers fan-out to Hound, public SearXNG, and APIs; do not use those sources without the user approving the card.";
		/** Passed verbatim to `defineTool`; the preview uses the same names/descriptions. */
		const RESEARCH_TOOL_PARAMETERS = {
			query: {
				type: "string",
				required: true,
				description: "Search query."
			},
			queries: {
				type: "array",
				items: { type: "string" },
				description: "Optional facet or alternate phrasings searched privately in the same call."
			},
			max_results: {
				type: "number",
				description: "Number of sources to return (bounded by deployment config)."
			},
			fetch_top: {
				type: "number",
				description: "Number of top results to fetch; 0 returns sources only."
			},
			max_chars: {
				type: "number",
				description: "Per-page character budget (bounded by deployment config)."
			}
		};
		const PARAMETER_NAMES = [
			"query",
			"queries",
			"max_results",
			"fetch_top",
			"max_chars"
		];
		/** Build the read-only preview from the same values that clamp the live tool. */
		function buildResearchPromptPreview(config) {
			const maxResults = Math.max(1, config.maxResults);
			const maxFetch = Math.max(1, config.maxFetch);
			const maxChars = Math.max(1e3, config.maxCharsPerPage);
			const parameters = PARAMETER_NAMES.map((name) => {
				const parameter = RESEARCH_TOOL_PARAMETERS[name];
				return {
					name,
					type: parameter.type === "array" ? "string[]" : parameter.type,
					..."required" in parameter ? { required: true } : {},
					description: parameter.description,
					effective: effectiveValue(name, {
						maxResults,
						maxFetch,
						defaultFetchTop: Math.min(config.defaultFetchTop, maxFetch),
						maxChars
					})
				};
			});
			const limits = [
				`Total content budget: ${formatNumber(config.maxTotalChars)} characters`,
				`Fetch concurrency: ${config.concurrency}`,
				`Tool timeout: ${formatNumber(config.timeoutMs)} ms`
			];
			const text = [
				RESEARCH_TOOL_NAME,
				"",
				RESEARCH_TOOL_DESCRIPTION,
				"",
				"Parameters:",
				...parameters.flatMap((parameter) => [`- ${parameter.name} (${parameter.type}${parameter.required === true ? ", required" : ""}) — ${parameter.description}`, ...parameter.effective.length === 0 ? [] : [`  ${parameter.effective}`]]),
				"",
				"Runtime limits:",
				...limits.map((limit) => `- ${limit}`)
			].join("\n");
			return {
				enabled: config.enabled,
				name: RESEARCH_TOOL_NAME,
				description: RESEARCH_TOOL_DESCRIPTION,
				parameters,
				limits,
				text
			};
		}
		function effectiveValue(name, values) {
			if (name === "max_results") return `Default ${values.maxResults}; range 1–${values.maxResults}.`;
			if (name === "fetch_top") return `Default ${values.defaultFetchTop}; range 0–${values.maxFetch}.`;
			if (name === "max_chars") return `Default ${formatNumber(values.maxChars)}; range 1,000–${formatNumber(values.maxChars)}.`;
			if (name === "queries") return "Up to 4 unique queries per call; private Stage 1 only.";
			return "";
		}
		function formatNumber(value) {
			return value.toLocaleString("en-US");
		}
		//#endregion
		//#region src/client/components/ResearchPrompt.tsx
		/** Read-only model-facing prompt preview with an explicit copy action. */
		function ResearchPrompt({ research, t }) {
			const preview = buildResearchPromptPreview(research);
			const [copy, setCopy] = (0, react.useState)("idle");
			const copyPrompt = async () => {
				try {
					if (navigator.clipboard === void 0) throw new Error("clipboard unavailable");
					await navigator.clipboard.writeText(preview.text);
					setCopy("copied");
				} catch {
					setCopy("failed");
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(SectionCard, {
				icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconSparkleRegular, { size: 16 }),
				title: t("researchPromptTitle"),
				description: t("researchPromptHint"),
				aside: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
					size: "sm",
					variant: "ghost",
					className: "dshst-copy-btn",
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCopyOutlineRegular, { size: 13 }),
					disabled: !preview.enabled,
					onClick: () => {
						copyPrompt();
					},
					children: copy === "copied" ? t("copiedPrompt") : copy === "failed" ? t("copyFailed") : t("copyPrompt")
				}),
				children: [
					preview.enabled ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Notice, {
						tone: "warning",
						icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconInfoOutlineRegular, { size: 14 }),
						children: t("researchPromptDisabled")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-code-head",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
							tone: "outline",
							children: t("researchPromptEnglishShort")
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-codeblock",
						"data-testid": "research-prompt",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.CodeBlock, {
							code: preview.text,
							lang: "text",
							showHeader: false,
							className: "dshst-prompt-code",
							copyLabel: t("copyPrompt"),
							copiedLabel: t("copiedPrompt")
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: t("researchPromptEnglish")
					})
				]
			});
		}
		//#endregion
		//#region src/client/components/SettingRows.tsx
		/** Non-adapter setting rows used by the Research tab. */
		function BooleanRow({ t, label, hint, checked, disabled, onChange }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-field",
				"data-kind": "switch",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-field-copy",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-field-label",
						children: label
					}), hint === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: hint
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dshst-switch-line",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dshst-switch-state",
						"aria-hidden": "true",
						children: t(checked ? "on" : "off")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Switch, {
						checked,
						label,
						onChange,
						disabled
					})]
				})]
			});
		}
		function NumberRow({ label, value, min, max, step, unit, hint, disabled, onChange }) {
			const id = (0, react.useId)();
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-field",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
						className: "dshst-field-label",
						htmlFor: id,
						children: label
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-unit-wrap",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
							id,
							className: "dshst-input",
							type: "number",
							min,
							max,
							step,
							value: String(value),
							disabled,
							onChange: (event) => {
								const next = Number(event.target.value);
								if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, Math.round(next))));
							}
						}), unit === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dshst-unit",
							children: unit
						})]
					}),
					hint === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-hint",
						children: hint
					})
				]
			});
		}
		//#endregion
		//#region src/client/tabs/ResearchTab.tsx
		/** Research tab: scope, character budget, execution, and model-facing prompt. */
		function ResearchTab({ model }) {
			const { t, draft, readOnly, edit } = model;
			const research = draft.research;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-stack",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SectionCard, {
						icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconSparkleRegular, { size: 16 }),
						title: t("researchScope"),
						description: t("researchHint"),
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-group-body",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BooleanRow, {
									t,
									label: t("researchEnabled"),
									hint: t("researchEnabledHint"),
									checked: research.enabled,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											enabled: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
									label: t("researchMaxResults"),
									value: research.maxResults,
									min: 1,
									max: 20,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											maxResults: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
									label: t("researchMaxFetch"),
									value: research.maxFetch,
									min: 1,
									max: 10,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											maxFetch: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
									label: t("researchDefaultFetchTop"),
									value: research.defaultFetchTop,
									min: 0,
									max: 10,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											defaultFetchTop: value
										}
									})
								})
							]
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SectionCard, {
						icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconBrowseOutlineRegular, { size: 16 }),
						title: t("contentBudget"),
						description: t("contentBudgetHint"),
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-group-body",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
									label: t("researchMaxCharsPerPage"),
									value: research.maxCharsPerPage,
									min: 1e3,
									max: 2e5,
									step: 1e3,
									unit: t("chars"),
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											maxCharsPerPage: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
									label: t("researchMaxTotalChars"),
									value: research.maxTotalChars,
									min: 1e3,
									max: 5e5,
									step: 1e3,
									unit: t("chars"),
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											maxTotalChars: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: "dshst-span2",
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ResearchBudget, {
										research,
										t
									})
								})
							]
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SectionCard, {
						icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconGaugeOutlineRegular, { size: 16 }),
						title: t("execution"),
						description: t("executionHint"),
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-group-body",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
								label: t("researchConcurrency"),
								value: research.concurrency,
								min: 1,
								max: 8,
								disabled: readOnly,
								onChange: (value) => edit({
									...draft,
									research: {
										...research,
										concurrency: value
									}
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
								label: t("researchTimeout"),
								value: research.timeoutMs,
								min: 5e3,
								max: 6e5,
								step: 1e3,
								unit: "ms",
								disabled: readOnly,
								onChange: (value) => edit({
									...draft,
									research: {
										...research,
										timeoutMs: value
									}
								})
							})]
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SectionCard, {
						icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconGaugeOutlineRegular, { size: 16 }),
						title: t("researchPrivacyTitle"),
						description: t("researchPrivacyHint"),
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-group-body",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BooleanRow, {
									t,
									label: t("researchOfferFanout"),
									hint: t("researchOfferFanoutHint"),
									checked: research.offerFanout,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											offerFanout: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BooleanRow, {
									t,
									label: t("researchStage3Approval"),
									hint: t("researchStage3ApprovalHint"),
									checked: research.requireStage3Approval,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											requireStage3Approval: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BooleanRow, {
									t,
									label: t("researchWayback"),
									hint: t("researchWaybackHint"),
									checked: research.wayback,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											wayback: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BooleanRow, {
									t,
									label: t("researchLateral"),
									hint: t("researchLateralHint"),
									checked: research.lateral,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											lateral: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BooleanRow, {
									t,
									label: t("researchHound"),
									hint: t("researchHoundHint"),
									checked: research.hound,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											hound: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BooleanRow, {
									t,
									label: t("researchBrowser"),
									hint: t("researchBrowserHint"),
									checked: research.browser,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											browser: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BooleanRow, {
									t,
									label: t("researchBrowserVpn"),
									hint: t("researchBrowserVpnHint"),
									checked: research.browserVpnCheck,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											browserVpnCheck: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
									label: t("researchMinSources"),
									value: research.minUsableSources,
									min: 0,
									max: 20,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											minUsableSources: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
									label: t("researchMinPages"),
									value: research.minFetchedPages,
									min: 0,
									max: 10,
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											minFetchedPages: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
									label: t("researchStage1Timeout"),
									value: research.stage1TimeoutMs,
									min: 1e3,
									max: 12e4,
									step: 1e3,
									unit: "ms",
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											stage1TimeoutMs: value
										}
									})
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NumberRow, {
									label: t("researchStage2Timeout"),
									value: research.stage2TimeoutMs,
									min: 1e3,
									max: 3e5,
									step: 1e3,
									unit: "ms",
									disabled: readOnly,
									onChange: (value) => edit({
										...draft,
										research: {
											...research,
											stage2TimeoutMs: value
										}
									})
								})
							]
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ResearchPrompt, {
						research,
						t
					})
				]
			});
		}
		//#endregion
		//#region src/client/tabs/SearchTab.tsx
		/** Search tab: backend, connection, behavior, advanced fields, and test console. */
		function SearchTab({ model }) {
			const { t, text, draft, adapters, searchIssues, readOnly, preview, testing, probingSearch, searchProbe, query, setQuery, refreshingAdapters, instanceTesting, instanceResults, credentialInfo, secretDrafts, secretBusy, secretErrors, edit, onRefreshAdapters, onSelectAdapter, onTestInstance, onSecretDraft, onSecretSave, onSecretClear, runSearchTest, probeSearch } = model;
			const manifest = findManifest(adapters.search, draft.search.adapter);
			const supportsEngineProbe = manifest?.engineProbe === true || manifest?.engineProbe === void 0 && manifest?.fields.some((field) => field.kind === "checkboxes") === true;
			const groups = manifest === void 0 ? [] : resolveAdapterGroups(manifest, text, t);
			const canSplit = groups.length > 1;
			const [view, setView] = (0, react.useState)("connection");
			const [pickerOpen, setPickerOpen] = (0, react.useState)(manifest === void 0);
			const probeHintId = (0, react.useId)();
			(0, react.useEffect)(() => {
				if (!canSplit) setView("connection");
			}, [canSplit, manifest?.id]);
			(0, react.useEffect)(() => {
				setPickerOpen(manifest === void 0);
			}, [manifest?.id]);
			const items = canSplit ? [{
				value: "connection",
				label: groups[0]?.label ?? t("connection"),
				id: "dshst-search-view-connection",
				panelId: "dshst-search-view-panel-connection"
			}, {
				value: "behavior",
				label: groups[1]?.label ?? t("searchBehavior"),
				id: "dshst-search-view-behavior",
				panelId: "dshst-search-view-panel-behavior"
			}] : void 0;
			const groupIds = canSplit ? view === "connection" ? groups[0] === void 0 ? [] : [groups[0].id] : groups.slice(1).map((group) => group.id) : void 0;
			const backendState = manifest === void 0 ? "setup" : adapterState(manifest, adapterConfig(draft.search, draft.search.adapter));
			const backendStatus = backendState === "ready" ? t("adapterConfigured") : backendState === "attention" ? t("adapterNeedsAttention") : t("adapterNeedsSetup");
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-stack",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(SectionCard, {
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconSlidersTwoOutlineRegular, { size: 16 }),
					title: t("searchBackend"),
					description: t("searchTabHint"),
					children: [
						manifest !== void 0 && !pickerOpen ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-backend-summary",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dshst-backend-current",
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dshst-stat-label",
										children: t("adapter")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: text(manifest.label) }),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
										tone: backendState === "ready" ? "success" : backendState === "attention" ? "warning" : "outline",
										children: backendStatus
									})
								]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								size: "sm",
								variant: "ghost",
								disabled: readOnly,
								onClick: () => {
									setPickerOpen(true);
								},
								children: t("changeBackend")
							})]
						}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AdapterPicker, {
							manifests: adapters.search,
							value: draft.search.adapter,
							configs: draft.search.adapters,
							refreshing: refreshingAdapters,
							disabled: readOnly,
							text,
							t,
							onRefresh: () => {
								onRefreshAdapters();
							},
							onChange: (id) => {
								onSelectAdapter("search", id);
								setPickerOpen(false);
							}
						}),
						items === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.SegmentedTabs, {
							items,
							value: view,
							onChange: setView,
							label: t("searchBackend"),
							className: "dshst-subtabs"
						}),
						manifest === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AdapterForm, {
							manifest,
							config: adapterConfig(draft.search, draft.search.adapter),
							errors: searchIssues,
							disabled: readOnly,
							text,
							t,
							groupIds,
							onTestInstance: (instance) => {
								onTestInstance(instance);
							},
							testingInstanceUrl: instanceTesting,
							instanceResults,
							secretInfo: credentialInfo,
							secretDrafts,
							secretBusy,
							secretErrors,
							onSecretDraft,
							onSecretSave: (ref) => {
								onSecretSave(ref);
							},
							onSecretClear: (ref) => {
								onSecretClear(ref);
							},
							onChange: (config) => edit({
								...draft,
								search: {
									...draft.search,
									adapters: {
										...draft.search.adapters,
										[draft.search.adapter]: config
									}
								}
							})
						})
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(SectionCard, {
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlayOutlineRegular, { size: 16 }),
					title: t("testConsole"),
					description: t("testSearchHint"),
					children: [
						supportsEngineProbe ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-probe-bar",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								size: "sm",
								variant: "outline",
								disabled: readOnly || probingSearch || testing !== void 0,
								"aria-describedby": probeHintId,
								"aria-busy": probingSearch,
								onClick: () => {
									probeSearch();
								},
								children: probingSearch ? t("testingEngines") : t("testEngines")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dshst-field-hint",
								id: probeHintId,
								children: t("engineProbeHint")
							})]
						}), searchProbe?.adapter === draft.search.adapter ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProbeResultCard, {
							probe: searchProbe,
							t
						}) : null] }) : null,
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TestConsole, {
							t,
							kind: "search",
							value: query,
							placeholder: t("query"),
							label: t("query"),
							testing: testing === "search",
							disabled: testing !== void 0 || probingSearch,
							onChange: setQuery,
							onTest: () => {
								runSearchTest();
							}
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TestResult, {
							preview: preview?.kind === "search" ? preview : void 0,
							t
						})
					]
				})]
			});
		}
		function ProbeResultCard({ probe, t }) {
			const { result } = probe;
			const partial = result.partial === true;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-probe-result",
				"data-ok": result.ok,
				role: "status",
				"aria-live": "polite",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-probe-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
							tone: partial ? "warning" : result.ok ? "success" : "danger",
							children: partial ? t("enginesPartial") : result.ok ? t("enginesReachable") : t("enginesFailed")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "dshst-field-hint",
							children: t("elapsedMs", { ms: result.latencyMs ?? 0 })
						})]
					}),
					result.engines === void 0 || result.engines.length === 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-probe-engines",
						children: result.engines.map((engine) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
							tone: "outline",
							children: engine
						}, engine))
					}),
					result.failedEngines === void 0 || result.failedEngines.length === 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-probe-engines",
						children: result.failedEngines.map((engine) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tag, {
							tone: "danger",
							children: engine
						}, engine))
					}),
					result.message === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: partial ? "dshst-field-hint" : "dshst-field-error",
						role: partial ? void 0 : "alert",
						children: result.message
					})
				]
			});
		}
		//#endregion
		//#region src/client/SettingsPage.tsx
		/** Settings → Search Tools page. The only editable surface for this plugin. */
		const TABS = [
			"overview",
			"search",
			"fetch",
			"research",
			"diagnostics"
		];
		function SettingsPage({ form, web, credentials, t, locale }) {
			const snapshot = (0, react.useSyncExternalStore)((listener) => form.subscribe(listener), () => form.getSnapshot(), () => form.getSnapshot());
			const webSnapshot = (0, react.useSyncExternalStore)((listener) => web.subscribe(listener), () => web.getSnapshot(), () => web.getSnapshot());
			(0, react.useSyncExternalStore)((listener) => locale.subscribe(listener), () => locale.getSnapshot(), () => locale.getSnapshot());
			const text = (value) => locale.resolveText(value);
			const [draft, setDraft] = (0, react.useState)(() => normalize(snapshot.value));
			const [dirty, setDirty] = (0, react.useState)(false);
			const [tab, setTab] = (0, react.useState)("overview");
			const [message, setMessage] = (0, react.useState)();
			const [conflict, setConflict] = (0, react.useState)(false);
			const [secretErrors, setSecretErrors] = (0, react.useState)({});
			const [saving, setSaving] = (0, react.useState)(false);
			const [status, setStatus] = (0, react.useState)();
			const [adapters, setAdapters] = (0, react.useState)({
				search: [],
				fetch: []
			});
			const [query, setQuery] = (0, react.useState)("DeepSeek Harness");
			const [fetchUrl, setFetchUrl] = (0, react.useState)("https://example.com");
			const [preview, setPreview] = (0, react.useState)();
			const [testing, setTesting] = (0, react.useState)();
			const [probingSearch, setProbingSearch] = (0, react.useState)(false);
			const [searchProbe, setSearchProbe] = (0, react.useState)();
			const [credentialInfo, setCredentialInfo] = (0, react.useState)({});
			const [secretDrafts, setSecretDrafts] = (0, react.useState)({});
			const [secretBusy, setSecretBusy] = (0, react.useState)();
			const [instanceTesting, setInstanceTesting] = (0, react.useState)();
			const [instanceResults, setInstanceResults] = (0, react.useState)({});
			const [refreshingAdapters, setRefreshingAdapters] = (0, react.useState)(false);
			const probeGeneration = (0, react.useRef)(0);
			const editGeneration = (0, react.useRef)(0);
			const probeController = (0, react.useRef)(void 0);
			(0, react.useEffect)(() => {
				const controller = new AbortController();
				fetchStatus(controller.signal).then(setStatus).catch(() => {});
				fetchAdapters(controller.signal).then(setAdapters).catch(() => {});
				return () => {
					controller.abort();
					probeController.current?.abort();
				};
			}, []);
			(0, react.useEffect)(() => {
				const refs = [...new Set([...adapters.search, ...adapters.fetch].flatMap((manifest) => (manifest.secretRefs ?? []).map((secret) => secret.ref)))];
				if (refs.length === 0) return;
				let cancelled = false;
				credentials.describe(refs).then((response) => {
					if (!cancelled && response.ok && response.value !== void 0) setCredentialInfo((previous) => ({
						...previous,
						...response.value
					}));
				}).catch(() => {});
				return () => {
					cancelled = true;
				};
			}, [adapters, credentials]);
			const renderGeneration = editGeneration.current;
			(0, react.useEffect)(() => {
				if (dirty || snapshot.status !== "ready") return;
				if (editGeneration.current !== renderGeneration) return;
				probeGeneration.current += 1;
				setDraft(normalize(snapshot.value));
				setSearchProbe(void 0);
				setProbingSearch(false);
			}, [
				dirty,
				snapshot.revision,
				snapshot.status,
				renderGeneration
			]);
			const readOnly = snapshot.status !== "ready" || snapshot.writable === false;
			const currentSearch = webSnapshot.value?.searchProvider ?? "";
			const currentFetch = webSnapshot.value?.fetchProvider ?? "";
			const searchIssues = validateSearchDraft(draft, adapters);
			const fetchIssues = validateFetchDraft(draft, adapters);
			const researchIssues = validateResearchDraft(draft, t);
			const activeInstancesField = findManifest(adapters.search, draft.search.adapter)?.fields.find((field) => field.kind === "instances");
			if (currentSearch === "dsh-search-tools" && activeInstancesField !== void 0 && !hasEnabledInstances(getPath(adapterConfig(draft.search, draft.search.adapter), activeInstancesField.key))) searchIssues.push({
				path: "instances",
				message: t("instancesRequiredWhenActive")
			});
			const errors = [
				...searchIssues,
				...fetchIssues,
				...researchIssues
			];
			const activeErrors = tab === "overview" ? errors : tab === "search" ? searchIssues : tab === "fetch" ? fetchIssues : tab === "research" ? researchIssues : [];
			const edit = (next) => {
				probeGeneration.current += 1;
				editGeneration.current += 1;
				setDraft(next);
				setDirty(true);
				setMessage(void 0);
				setConflict(false);
				setSearchProbe(void 0);
				setProbingSearch(false);
			};
			const refreshStatus = async () => {
				try {
					setStatus(await fetchStatus());
				} catch {}
			};
			const refreshAdapters = async () => {
				setRefreshingAdapters(true);
				try {
					setAdapters(await fetchAdapters());
					setMessage(t("adaptersRefreshed"));
				} catch (error) {
					setMessage(`${t("adaptersRefreshFailed")}: ${errorText(error)}`);
				} finally {
					setRefreshingAdapters(false);
				}
			};
			const clearCacheNow = async () => {
				try {
					await clearCache();
					await refreshStatus();
					setMessage(t("cleared"));
				} catch (error) {
					setMessage(errorText(error));
				}
			};
			const save = async () => {
				if (errors.length > 0 || readOnly) return;
				const generation = editGeneration.current;
				setSaving(true);
				setMessage(void 0);
				try {
					const current = normalize(snapshot.value);
					const base = normalize(snapshot.base);
					const ops = diffSections(draft, current, base);
					if (ops.length === 0) {
						if (editGeneration.current === generation) setDirty(false);
						setMessage(t("clean"));
						return;
					}
					if (!await form.mutate(ops, snapshot.revision)) {
						setConflict(true);
						setMessage(t("conflict"));
						return;
					}
					setConflict(false);
					setMessage(t("saved"));
					if (editGeneration.current === generation) {
						setDirty(false);
						setPreview(void 0);
					}
					await refreshStatus();
				} catch (error) {
					setMessage(error instanceof Error ? error.message : String(error));
				} finally {
					setSaving(false);
				}
			};
			(0, react.useEffect)(() => {
				const onKeyDown = (event) => {
					if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s") return;
					if (!dirty || saving || readOnly || errors.length > 0) return;
					event.preventDefault();
					save();
				};
				document.addEventListener("keydown", onKeyDown);
				return () => {
					document.removeEventListener("keydown", onKeyDown);
				};
			}, [
				dirty,
				saving,
				readOnly,
				errors.length,
				save
			]);
			const copyDiagnostics = async () => {
				if (status === void 0) return;
				try {
					await navigator.clipboard.writeText(formatDiagnostics(status));
					setMessage(t("copied"));
				} catch (error) {
					setMessage(`${t("copyFailed")}: ${errorText(error)}`);
				}
			};
			const copyPath = async () => {
				const path = status?.configPath;
				if (path === void 0 || path === null) return;
				try {
					await navigator.clipboard.writeText(path);
					setMessage(t("copied"));
				} catch (error) {
					setMessage(`${t("copyFailed")}: ${errorText(error)}`);
				}
			};
			const clearDiagnosticEntries = async () => {
				try {
					await clearDiagnostics();
					await refreshStatus();
					setMessage(t("cleared"));
				} catch (error) {
					setMessage(errorText(error));
				}
			};
			const saveSecret = async (ref) => {
				const value = secretDrafts[ref] ?? "";
				if (value.length === 0) return;
				setSecretBusy(ref);
				try {
					await credentials.set(ref, value);
					setSecretDrafts((previous) => ({
						...previous,
						[ref]: ""
					}));
					try {
						const response = await credentials.describe([ref]);
						if (response.ok && response.value !== void 0) setCredentialInfo((previous) => ({
							...previous,
							...response.value
						}));
					} catch {}
					setSecretErrors((previous) => {
						const next = { ...previous };
						delete next[ref];
						return next;
					});
					setMessage(t("saved"));
				} catch (error) {
					setSecretErrors((previous) => ({
						...previous,
						[ref]: error instanceof Error ? error.message : String(error)
					}));
				} finally {
					setSecretBusy(void 0);
				}
			};
			const clearSecret = async (ref) => {
				setSecretBusy(ref);
				try {
					await credentials.unset(ref);
					try {
						const response = await credentials.describe([ref]);
						if (response.ok && response.value !== void 0) setCredentialInfo((previous) => ({
							...previous,
							...response.value
						}));
					} catch {
						setCredentialInfo((previous) => ({
							...previous,
							[ref]: {
								configured: false,
								writable: true
							}
						}));
					}
					setSecretErrors((previous) => {
						const next = { ...previous };
						delete next[ref];
						return next;
					});
					setMessage(t("saved"));
				} catch (error) {
					setSecretErrors((previous) => ({
						...previous,
						[ref]: error instanceof Error ? error.message : String(error)
					}));
				} finally {
					setSecretBusy(void 0);
				}
			};
			const testInstance = async (instance) => {
				const url = instance.url.trim();
				if (url.length === 0) return;
				setInstanceTesting(url);
				try {
					const adapter = draft.search.adapter;
					const result = await probeSearch(adapter, {
						...adapterConfig(draft.search, adapter),
						instances: [instance]
					});
					setInstanceResults((previous) => ({
						...previous,
						[url]: {
							ok: result.ok,
							latencyMs: result.latencyMs,
							...result.ok ? {} : { message: result.message ?? result.code ?? t("instanceTestFail") }
						}
					}));
				} catch (error) {
					setInstanceResults((previous) => ({
						...previous,
						[url]: {
							ok: false,
							message: error instanceof Error ? error.message : String(error)
						}
					}));
				} finally {
					setInstanceTesting(void 0);
				}
			};
			const runSearchTest = async () => {
				if (searchIssues.length > 0) {
					setPreview({
						kind: "search",
						ok: false,
						message: t("fixErrorsFirst")
					});
					return false;
				}
				setTesting("search");
				setPreview(void 0);
				try {
					const adapter = draft.search.adapter;
					const config = adapterConfig(draft.search, adapter);
					const result = await previewSearch(adapter, query, config);
					if (!result.ok) {
						setPreview({
							kind: "search",
							ok: false,
							message: result.message ?? result.code ?? t("testFail"),
							...result.elapsedMs === void 0 ? {} : { elapsedMs: result.elapsedMs }
						});
						return false;
					}
					setPreview({
						kind: "search",
						ok: true,
						sources: (result.sources ?? []).filter((source) => isHttpUrl(source.url)),
						...result.notes === void 0 ? {} : { notes: result.notes.filter((note) => note.length > 0).slice(0, 8) },
						...result.elapsedMs === void 0 ? {} : { elapsedMs: result.elapsedMs }
					});
					return true;
				} catch (error) {
					setPreview({
						kind: "search",
						ok: false,
						message: errorText(error)
					});
					return false;
				} finally {
					setTesting(void 0);
				}
			};
			const probeSearchNow = async () => {
				if (searchIssues.length > 0) {
					setMessage(t("fixErrorsFirst"));
					return;
				}
				const generation = ++probeGeneration.current;
				probeController.current?.abort();
				const controller = new AbortController();
				probeController.current = controller;
				const adapter = draft.search.adapter;
				const config = adapterConfig(draft.search, adapter);
				setProbingSearch(true);
				setSearchProbe(void 0);
				try {
					const result = await probeSearch(adapter, config, controller.signal);
					if (generation === probeGeneration.current) setSearchProbe({
						adapter,
						result
					});
				} catch (error) {
					if (generation === probeGeneration.current && !controller.signal.aborted) setSearchProbe({
						adapter,
						result: {
							ok: false,
							code: "SEARCH_PROBE_FAILED",
							message: errorText(error),
							latencyMs: 0
						}
					});
				} finally {
					if (generation === probeGeneration.current) setProbingSearch(false);
				}
			};
			const runFetchTest = async () => {
				if (fetchIssues.length > 0) {
					setPreview({
						kind: "fetch",
						ok: false,
						message: t("fixErrorsFirst")
					});
					return false;
				}
				setTesting("fetch");
				setPreview(void 0);
				try {
					const adapter = draft.fetch.adapter;
					const config = adapterConfig(draft.fetch, adapter);
					const result = await previewFetch(adapter, fetchUrl, config);
					if (!result.ok) {
						setPreview({
							kind: "fetch",
							ok: false,
							message: result.message ?? result.code ?? t("testFail"),
							...result.elapsedMs === void 0 ? {} : { elapsedMs: result.elapsedMs }
						});
						return false;
					}
					setPreview({
						kind: "fetch",
						ok: true,
						url: result.url ?? fetchUrl,
						...result.statusCode === void 0 ? {} : { statusCode: result.statusCode },
						...result.kind === void 0 ? {} : { bodyKind: result.kind },
						content: (result.content ?? "").slice(0, 4e3),
						...result.chars === void 0 ? {} : { chars: result.chars },
						...result.truncated === void 0 ? {} : { truncated: result.truncated },
						...result.elapsedMs === void 0 ? {} : { elapsedMs: result.elapsedMs }
					});
					return true;
				} catch (error) {
					setPreview({
						kind: "fetch",
						ok: false,
						message: errorText(error)
					});
					return false;
				} finally {
					setTesting(void 0);
				}
			};
			const setProvider = async (kind, enabled) => {
				if (webSnapshot.writable === false) {
					setMessage(t("readOnly"));
					return;
				}
				if (enabled && dirty) {
					setMessage(t("takeoverNeedsSave"));
					return;
				}
				const target = kind === "search" ? SEARCH_PROVIDER : FETCH_PROVIDER;
				const current = kind === "search" ? currentSearch : currentFetch;
				if (enabled === (current === target)) return;
				if (enabled && kind === "search") {
					if (!await runSearchTest()) {
						setMessage(t("takeoverTestFailed"));
						return;
					}
				}
				const activation = normalize(snapshot.value).activation;
				if (enabled) {
					const previousKey = kind === "search" ? "previousSearchProvider" : "previousFetchProvider";
					if (!await form.mutate([{
						op: "set",
						path: ["activation"],
						value: {
							...activation,
							[previousKey]: current
						}
					}], snapshot.revision)) {
						setMessage(t("conflict"));
						return;
					}
				}
				const previous = kind === "search" ? activation.previousSearchProvider : activation.previousFetchProvider;
				const value = enabled ? target : previous;
				const key = kind === "search" ? "searchProvider" : "fetchProvider";
				if (!await web.mutate(value.length === 0 ? [{
					op: "unset",
					path: [key]
				}] : [{
					op: "set",
					path: [key],
					value
				}], webSnapshot.revision)) {
					setConflict(true);
					setMessage(t("conflict"));
				} else {
					setConflict(false);
					setMessage(t("saved"));
					await refreshStatus();
				}
			};
			const tabItems = TABS.map((item) => ({
				value: item,
				label: t(item),
				id: `dshst-tab-${item}`,
				panelId: `dshst-panel-${item}`
			}));
			const selectAdapter = (kind, id) => {
				const section = kind === "search" ? draft.search : draft.fetch;
				const list = kind === "search" ? adapters.search : adapters.fetch;
				const next = {
					adapter: id,
					adapters: {
						...section.adapters,
						[id]: section.adapters[id] ?? findManifest(list, id)?.defaults ?? {}
					}
				};
				edit(kind === "search" ? {
					...draft,
					search: next
				} : {
					...draft,
					fetch: next
				});
			};
			const editSecretDraft = (ref, value) => {
				setSecretDrafts((previous) => ({
					...previous,
					[ref]: value
				}));
				setSecretErrors((previous) => {
					if (previous[ref] === void 0) return previous;
					const next = { ...previous };
					delete next[ref];
					return next;
				});
			};
			const model = {
				t,
				text,
				draft,
				adapters,
				status,
				currentSearch,
				currentFetch,
				preview,
				query,
				fetchUrl,
				testing,
				probingSearch,
				searchProbe,
				readOnly,
				refreshingAdapters,
				searchIssues,
				fetchIssues,
				researchIssues,
				instanceTesting,
				instanceResults,
				credentialInfo,
				secretDrafts,
				secretBusy,
				secretErrors,
				conflict,
				setQuery,
				setFetchUrl,
				edit,
				onOpenTab: setTab,
				onRefreshAdapters: refreshAdapters,
				onSelectAdapter: selectAdapter,
				onTestInstance: testInstance,
				onSecretDraft: editSecretDraft,
				onSecretSave: saveSecret,
				onSecretClear: clearSecret,
				runSearchTest,
				runFetchTest,
				probeSearch: probeSearchNow,
				setProvider,
				copyDiagnostics,
				copyPath,
				clearCache: clearCacheNow,
				clearDiagnostics: clearDiagnosticEntries
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dshst-page",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
						className: "dshst-hero",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-hero-main",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dshst-hero-mark",
								"aria-hidden": "true",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconSearchOutlineRegular, { size: 21 })
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dshst-hero-copy",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
									className: "dshst-title",
									children: t("title")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: "dshst-sub",
									children: t("subtitle")
								})]
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-hero-status",
							"aria-label": t("status"),
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StatusChip, {
									tone: status === void 0 ? "neutral" : status.search.available ? "success" : "warning",
									loading: status === void 0,
									label: status === void 0 ? t("loading") : status.search.available ? t("configured") : t("notConfigured"),
									title: currentSearch === "dsh-search-tools" ? t("searchTakeoverTag") : t("defaultProvider")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StatusChip, {
									tone: status === void 0 ? "neutral" : status.fetch.available ? "success" : "warning",
									loading: status === void 0,
									label: `${t("fetch")}: ${status === void 0 ? t("loading") : status.fetch.available ? t("available") : t("notAvailable")}`
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StatusChip, {
									tone: status === void 0 ? "neutral" : status.research.enabled ? "success" : "neutral",
									loading: status === void 0,
									label: `${t("research")}: ${status === void 0 ? t("loading") : status.research.enabled ? t("on") : t("off")}`
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.SegmentedTabs, {
						items: tabItems,
						value: tab,
						onChange: setTab,
						label: t("title"),
						className: "dshst-tabs"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-notice-stack",
						children: [
							snapshot.status === "loading" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Notice, {
								tone: "info",
								icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconInfoOutlineRegular, { size: 14 }),
								children: t("loading")
							}) : null,
							snapshot.status === "unavailable" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Notice, {
								tone: "warning",
								icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconWarningTriangleOutlineRegular, { size: 14 }),
								children: t("unavailable")
							}) : null,
							snapshot.status === "ready" && snapshot.writable === false ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Notice, {
								tone: "warning",
								icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconInfoOutlineRegular, { size: 14 }),
								children: t("readOnly")
							}) : null,
							conflict ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Notice, {
								tone: "warning",
								icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconWarningTriangleOutlineRegular, { size: 14 }),
								children: t("conflict")
							}) : null,
							activeErrors.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Notice, {
								tone: "error",
								icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseCircleFillRegular, { size: 14 }),
								title: t("invalid"),
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
									className: "dshst-notice-list",
									children: activeErrors.slice(0, 8).map((error) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: issueText(error, t) }, `${error.path}:${error.code ?? error.message}`))
								})
							}) : null
						]
					}),
					tab === "overview" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						role: "tabpanel",
						id: "dshst-panel-overview",
						"aria-labelledby": "dshst-tab-overview",
						className: "dshst-stack",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(OverviewTab, { model })
					}) : null,
					tab === "search" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						role: "tabpanel",
						id: "dshst-panel-search",
						"aria-labelledby": "dshst-tab-search",
						className: "dshst-stack",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SearchTab, { model })
					}) : null,
					tab === "fetch" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						role: "tabpanel",
						id: "dshst-panel-fetch",
						"aria-labelledby": "dshst-tab-fetch",
						className: "dshst-stack",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(FetchTab, { model })
					}) : null,
					tab === "research" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						role: "tabpanel",
						id: "dshst-panel-research",
						"aria-labelledby": "dshst-tab-research",
						className: "dshst-stack",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ResearchTab, { model })
					}) : null,
					tab === "diagnostics" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						role: "tabpanel",
						id: "dshst-panel-diagnostics",
						"aria-labelledby": "dshst-tab-diagnostics",
						className: "dshst-stack",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DiagnosticsTab, { model })
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("footer", {
						className: "dshst-actionbar",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-actionbar-status",
							"data-dirty": dirty,
							role: "status",
							"aria-live": "polite",
							children: [dirty ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dshst-dirty-dot",
								"aria-hidden": "true"
							}) : null, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: errors.length > 0 ? `${dirty ? `${t("dirty")} · ` : ""}${t("invalid")}${message === void 0 ? "" : ` · ${message}`}` : dirty ? `${t("dirty")}${message === void 0 ? "" : ` · ${message}`}` : message ?? t("clean") })]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dshst-actionbar-actions",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								variant: "ghost",
								disabled: !dirty || saving,
								onClick: () => {
									probeGeneration.current += 1;
									setDraft(normalize(snapshot.value));
									setDirty(false);
									setMessage(void 0);
									setConflict(false);
									setSearchProbe(void 0);
									setProbingSearch(false);
								},
								children: t("discard")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								variant: "primary",
								disabled: !dirty || saving || errors.length > 0 || readOnly,
								onClick: () => {
									save();
								},
								children: saving ? t("saving") : t("save")
							})]
						})]
					})
				]
			});
		}
		function normalize(value) {
			const source = value ?? DEFAULT_STORED_CONFIG;
			return {
				search: {
					...DEFAULT_STORED_CONFIG.search,
					...source.search,
					adapters: {
						...DEFAULT_STORED_CONFIG.search.adapters,
						...source.search?.adapters
					}
				},
				fetch: {
					...DEFAULT_STORED_CONFIG.fetch,
					...source.fetch,
					adapters: {
						...DEFAULT_STORED_CONFIG.fetch.adapters,
						...source.fetch?.adapters
					}
				},
				research: {
					...DEFAULT_STORED_CONFIG.research,
					...source.research
				},
				activation: {
					...DEFAULT_STORED_CONFIG.activation,
					...source.activation
				}
			};
		}
		function errorText(error) {
			return error instanceof Error ? error.message : String(error);
		}
		function validateSearchDraft(draft, adapters) {
			const manifest = findManifest(adapters.search, draft.search.adapter);
			if (manifest === void 0) return [];
			return [...validateAdapterConfig(manifest, adapterConfig(draft.search, draft.search.adapter))];
		}
		function validateFetchDraft(draft, adapters) {
			const manifest = findManifest(adapters.fetch, draft.fetch.adapter);
			if (manifest === void 0) return [];
			return [...validateAdapterConfig(manifest, adapterConfig(draft.fetch, draft.fetch.adapter))];
		}
		function validateResearchDraft(draft, t) {
			const issues = [];
			if (draft.research.defaultFetchTop > draft.research.maxFetch) issues.push({
				path: "research.defaultFetchTop",
				message: t("researchFetchTopTooLarge")
			});
			if (draft.research.maxTotalChars < draft.research.maxCharsPerPage) issues.push({
				path: "research.maxTotalChars",
				message: t("researchTotalCharsTooSmall")
			});
			return issues;
		}
		//#endregion
		//#region src/client/TakeoverWarning.tsx
		/** Bundle-page warning shown while this plugin owns a built-in provider. */
		function TakeoverWarning({ subject, form, web, t }) {
			const [busy, setBusy] = (0, react.useState)();
			const [error, setError] = (0, react.useState)();
			const webSnapshot = (0, react.useSyncExternalStore)((listener) => web.subscribe(listener), () => web.getSnapshot(), () => web.getSnapshot());
			const formSnapshot = (0, react.useSyncExternalStore)((listener) => form.subscribe(listener), () => form.getSnapshot(), () => form.getSnapshot());
			if (subject.kind !== "bundle" || !isThisPackage(subject.pkg.name)) return null;
			const search = webSnapshot.value?.searchProvider === SEARCH_PROVIDER;
			const fetch = webSnapshot.value?.fetchProvider === FETCH_PROVIDER;
			if (!search && !fetch) return null;
			const disable = async (kind) => {
				if (webSnapshot.writable === false || busy !== void 0) return;
				setBusy(kind);
				setError(void 0);
				const activation = formSnapshot.value?.activation;
				const previous = kind === "search" ? activation?.previousSearchProvider ?? "" : activation?.previousFetchProvider ?? "";
				const key = kind === "search" ? "searchProvider" : "fetchProvider";
				try {
					if (!await web.mutate(previous.length === 0 ? [{
						op: "unset",
						path: [key]
					}] : [{
						op: "set",
						path: [key],
						value: previous
					}], webSnapshot.revision)) setError(t("conflict"));
				} catch (cause) {
					setError(cause instanceof Error ? cause.message : t("conflict"));
				} finally {
					setBusy(void 0);
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "dshst-card",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dshst-card-title",
						children: t("takeoverWarningTitle")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-card-desc",
						children: t("takeoverWarningText")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dshst-actions",
						children: [search ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							size: "sm",
							variant: "outline",
							disabled: busy !== void 0,
							onClick: () => {
								disable("search");
							},
							children: t("disableSearchTakeover")
						}) : null, fetch ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							size: "sm",
							variant: "outline",
							disabled: busy !== void 0,
							onClick: () => {
								disable("fetch");
							},
							children: t("disableFetchTakeover")
						}) : null]
					}),
					error === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dshst-field-error",
						role: "alert",
						children: error
					})
				]
			});
		}
		function isThisPackage(name) {
			return name === "dsh-search-tools" || name.endsWith("/dsh-search-tools");
		}
		//#endregion
		//#region src/client/locales.ts
		/** Settings page copy. Keep every user-visible string here. */
		const NS = "dsh-search-tools";
		const zh = {
			nav: "搜索工具",
			title: "搜索工具",
			subtitle: "用你自己的搜索后端搜索，并让网页抓取更干净。",
			overview: "概览",
			search: "搜索",
			fetch: "抓取",
			research: "研究",
			advanced: "高级",
			diagnostics: "诊断",
			configuration: "配置",
			searchBackend: "搜索后端",
			fetchBackend: "抓取后端",
			changeBackend: "更换后端",
			connection: "连接",
			searchBehavior: "搜索行为",
			fetchReaderTitle: "页面内容",
			copyContent: "复制正文",
			copiedContent: "已复制",
			showContent: "展开正文",
			hideContent: "收起正文",
			testConsole: "测试控制台",
			testConsoleHint: "用当前草稿运行一次搜索或抓取，结果留在本页。",
			testEngines: "测试搜索引擎",
			testingEngines: "测试引擎中…",
			enginesReachable: "可达引擎",
			enginesPartial: "部分引擎可用",
			enginesFailed: "没有引擎可用",
			engineProbeHint: "使用固定探测词，不写入搜索缓存。",
			searchSources: "搜索来源",
			oneSource: "1 个来源",
			sourcesCount: "{n} 个来源",
			configure: "去配置",
			attentionNeeded: "需要处理",
			copyPath: "复制配置路径",
			lastErrorsHint: "最近的主机错误，新的在前。",
			researchScope: "研究范围",
			researchEnabledHint: "一次调用完成搜索，并读取前 N 条正文。",
			contentBudget: "内容预算",
			contentBudgetHint: "控制单页正文和一次研究的正文总量。",
			execution: "执行",
			executionHint: "控制并发数和工具总超时。",
			budgetPerPage: "单页占总量",
			budgetShare: "占总量 {n}%",
			budgetProjected: "按默认抓取量估算",
			budgetProjectedValue: "{used} / {total} 字符",
			budgetRemaining: "剩余 {n} 字符",
			researchPromptEnglishShort: "English · model-facing",
			copyPrompt: "复制提示词",
			fieldCount: "{n} 项",
			save: "保存并应用",
			discard: "放弃更改",
			saving: "保存中…",
			saved: "已保存并生效",
			dirty: "有未保存更改",
			clean: "已保存",
			loading: "正在读取配置…",
			unavailable: "配置服务不可用",
			readOnly: "配置被更高层覆盖，当前页面不能保存。",
			conflict: "配置已在别处修改。重新加载会丢弃当前草稿。",
			reload: "重新加载",
			status: "状态",
			currentProvider: "当前搜索 provider",
			currentFetchProvider: "当前抓取 provider",
			defaultProvider: "DSH 默认",
			configured: "搜索后端已配置",
			notConfigured: "搜索后端未配置",
			searchTakeoverTag: "接管搜索",
			fetchTakeoverTag: "接管抓取",
			takeover: "接管内置搜索",
			takeoverHint: "保存并通过搜索测试后，内置 web_search 将使用当前 adapter。",
			takeoverFetch: "接管内置抓取",
			takeoverFetchHint: "开启后，内置 web_fetch 使用当前抓取 adapter。",
			takeoverNeedsSave: "请先保存配置，再启用接管。",
			takeoverTestFailed: "接管测试失败，已保持默认 provider。",
			takeoverWarningTitle: "搜索工具正在接管",
			takeoverWarningText: "停用或卸载前，请先关闭接管，否则内置搜索会找不到 provider。",
			disableSearchTakeover: "关闭搜索接管",
			disableFetchTakeover: "关闭抓取接管",
			restore: "恢复默认",
			quickSearch: "快速搜索测试",
			quickFetch: "抓取预览",
			query: "输入查询",
			url: "输入 URL",
			test: "测试",
			testing: "测试中…",
			testOk: "测试通过",
			testFail: "测试失败",
			testInstance: "测试实例",
			instanceTestOk: "连接正常 · {ms}ms",
			instanceTestFail: "连接失败",
			addInstance: "添加实例",
			remove: "删除",
			moveUp: "上移",
			moveDown: "下移",
			enabled: "启用",
			instanceUrl: "实例地址",
			label: "备注名",
			adapter: "后端",
			adapterHint: "新增后端注册 adapter 即可；核心 provider id 不变。",
			adapterNotInstalled: "后端 {id} 尚未安装（配置仍保留）",
			adapterConfigured: "已配置",
			adapterNeedsSetup: "待配置",
			adapterNeedsAttention: "需修正",
			adapterNotInstalledTag: "未安装",
			adapterMissingHint: "配置仍保留；重新安装后会自动出现。",
			refreshAdapters: "刷新适配器",
			refreshingAdapters: "刷新中…",
			adaptersRefreshed: "适配器已刷新",
			adaptersRefreshFailed: "刷新适配器失败",
			noInstances: "还没有配置来源。SearXNG 需要实例；Local Direct 需要至少一个引擎。",
			instancesRequiredWhenActive: "接管中不能保存没有启用实例的配置；请先关闭接管或添加实例。",
			emptyTitle: "还没有可用的搜索后端",
			emptyHint: "选择后端并配置来源/引擎，然后测试连接；也可以保持 DSH 默认搜索，web_research 仍然可用。",
			emptyAction: "去配置",
			activationTitle: "搜索工具已启用",
			activationHint: "下一步：打开 设置 → 搜索工具，选择后端、完成配置并测试连接。",
			activationDismiss: "知道了",
			noInstanceRows: "还没有实例。",
			instanceNAddress: "实例 {n} 地址",
			instanceNLabel: "实例 {n} 备注",
			enableInstanceN: "启用实例 {n}",
			instanceLabelPlaceholder: "备注名",
			cache: "缓存",
			entries: "{n} 条",
			clearCache: "清空缓存",
			configPath: "配置文件",
			configPathHint: "配置以 YAML 保存在 DSH profile 中。请用本页修改，不要手改文件。",
			lastErrors: "最近错误",
			noErrors: "没有错误",
			copyDiagnostics: "复制诊断信息",
			clearErrors: "清空错误",
			copied: "诊断信息已复制",
			copiedPrompt: "已复制",
			copyFailed: "复制失败",
			cleared: "已清空",
			version: "版本",
			reset: "恢复默认",
			apply: "应用",
			auth: "认证",
			secretConfigured: "已配置",
			secretUnset: "未配置",
			secretWritable: "可写",
			secretEnv: "来自环境变量",
			secretConfiguredHint: "已配置；输入新值会覆盖。",
			secretUnsetHint: "未配置；保存后写入 DSH 凭据存储，不写入 YAML。",
			secretTestHint: "测试使用已保存的密钥；未保存的输入不会发送。",
			secretSource: "来源：{source}",
			credentialUnavailable: "凭据服务不可用。",
			saveSecret: "保存密钥",
			clearSecret: "清除密钥",
			externalNotice: "外部内容是不可信数据，不会被执行。",
			sources: "来源",
			fetched: "已抓取",
			chars: "字符",
			searchOnly: "只搜索",
			researchHint: "一次调用完成“搜索 + 读取前 N 条正文”。",
			researchCardSearchFetch: "搜索 + 抓取",
			researchCardSources: "{n} 个来源",
			researchCardFetched: "已抓取 {n}",
			researchCardFetchedPartial: "已抓取 {ok}/{n}",
			researchCardTruncated: "已截断",
			researchCardUntrusted: "外部内容不可信",
			researchCardDetails: "抓取详情",
			researchCardChars: "字符",
			researchCardNotes: "检索说明",
			researchCardGaps: "未获取的缺口",
			offerTitle: "私密结果偏少，是否 fan-out？",
			offerHint: "尚未使用公共或非私密来源。点击后才会运行已批准的路径。",
			offerAllow: "允许 fan-out",
			offerKeepPrivate: "保持私密",
			offerWorking: "正在启动…",
			offerAccepted: "已批准；正在运行 fan-out，结果会作为新消息返回。",
			offerKept: "保持私密；未使用 fan-out。",
			offerFailed: "无法批准该选项。",
			challengeTitle: "浏览器挑战待处理",
			challengeHint: "VM {vm} 仍在等待处理（{status}）。",
			researchEnabled: "启用 web_research",
			researchMaxResults: "默认结果数",
			researchMaxFetch: "最大抓取条数",
			researchDefaultFetchTop: "默认抓取条数",
			researchMaxCharsPerPage: "单页字符上限",
			researchMaxTotalChars: "总字符上限",
			researchConcurrency: "并发数",
			researchTimeout: "工具超时（ms）",
			researchPrivacyTitle: "隐私、归档与 fan-out",
			researchPrivacyHint: "私密结果优先；只有结果偏少或遇到墙时才提供 fan-out。",
			researchOfferFanout: "提供 fan-out 卡片",
			researchOfferFanoutHint: "不自动使用公共或非私密来源；用户点击后才运行。",
			researchStage3Approval: "Stage 3 需要再次批准",
			researchStage3ApprovalHint: "默认一次 fan-out 同意可在 Stage 2 失败后继续 Google/Yandex/Baidu Edge 搜索。",
			researchWayback: "启用 Wayback Machine",
			researchWaybackHint: "发送 URL 到 Internet Archive；缓存内容会标注快照时间。",
			researchLateral: "启用死链与横向检索",
			researchLateralHint: "页面替代、归档、数据集和学术 API；失败会跳过。",
			researchHound: "启用 Hound MCP fan-out",
			researchHoundHint: "外部固定版本 Hound 的 smart_search；工具不进入模型上下文。",
			researchBrowser: "启用 agent-vm Edge",
			researchBrowserHint: "可选、需要 agent-vm；使用可见 Edge 和视觉子代理处理挑战。",
			researchBrowserVpn: "Edge 出口检查",
			researchBrowserVpnHint: "VM 与主机公网 IP 不一致时拒绝使用 Edge。",
			researchMinSources: "最低可用来源数",
			researchMinPages: "最低可用正文页数",
			researchStage1Timeout: "Stage 1 预算（ms）",
			researchStage2Timeout: "Stage 2 预算（ms）",
			researchPromptTitle: "模型看到的工具提示",
			researchPromptHint: "模型依据这段描述和参数边界决定何时调用；数值跟随当前草稿。",
			researchPromptEnglish: "工具描述保持英文，与模型实际看到的内容一致。",
			researchPromptDisabled: "web_research 已关闭；保存后模型将看不到这个工具。",
			on: "开",
			off: "关",
			add: "添加",
			preview: "预览",
			elapsedMs: "耗时 {ms}ms",
			noResults: "没有结果。",
			searchNotes: "搜索提示",
			truncated: "已截断",
			fixErrorsFirst: "请先修正配置错误，再运行测试。",
			testSearchHint: "用当前草稿配置跑一次搜索；成功后才能接管。",
			testFetchHint: "用当前草稿配置抓一个公网页面；内网地址会被公网目标守卫/SSRF 防护拒绝。",
			searchTabHint: "选择后端并配置来源。SearXNG 用实例，Local Direct 用公开引擎；新增后端只需注册 adapter。",
			fetchTabHint: "Readability HTTP 复用 DSH 安全 HTTP；Jina Reader 把公网页面交给 Reader 渲染，注意数据出境提示。",
			available: "可用",
			notAvailable: "不可用",
			registered: "已注册",
			notRegistered: "未注册",
			instancesCount: "{n} 个实例",
			oneInstance: "1 个实例",
			invalid: "有字段无效，请先修正。",
			noAdapters: "没有已注册的 adapter。",
			"instances.invalid": "实例必须是对象。",
			"instances.urlRequired": "启用的实例必须有 URL。",
			"instances.urlDuplicate": "实例 URL 重复。",
			"instances.urlInvalid": "实例 URL 无效：{reason}",
			"auth.typeInvalid": "认证类型无效。",
			"deadline.beforeRequest": "总预算不能小于单次请求超时。",
			"proxy.credentials": "代理必须是 http(s) URL，且不能包含凭据。",
			"proxy.invalid": "代理必须是 http(s) URL。",
			"local.deadlineBeforeRequest": "总预算不能小于单次请求超时。",
			"local.proxyCredentials": "代理必须是 http(s) URL，且不能包含凭据。",
			"local.proxyInvalid": "代理必须是 http(s) URL。",
			"local.enginesEmpty": "至少启用一个搜索引擎。",
			"local.engineOption": "未知搜索引擎：{engine}。",
			"local.engineDuplicate": "搜索引擎重复：{engine}。",
			"userAgent.invalid": "User-Agent 不能为空或包含换行。",
			"jina.endpointEmpty": "Reader 端点不能为空。",
			"jina.endpointInvalid": "Reader 端点必须是 http(s) 绝对 URL。",
			"jina.endpointCredentials": "Reader 端点不能包含用户名或密码。",
			"jina.endpointQuery": "Reader 端点不能包含 query 或 hash。",
			"jina.endpointInsecure": "远程 Reader 端点必须使用 https；只有 loopback 允许 http。",
			"jina.selector": "CSS 选择器不能超过 1000 字符或包含换行。",
			"jina.locale": "locale 必须是 BCP 47 形式，例如 zh-CN。",
			"jina.userAgent": "User-Agent 不能超过 512 字符或包含换行。",
			"readable.maxArticleBelowMin": "正文上限不能小于正文下限。",
			"readable.maxBodyBelowMin": "解码上限不能小于正文下限。",
			"readable.maxArticleAboveBody": "正文上限不能大于解码上限。",
			"wire.maxArticleBelowMin": "正文上限不能小于正文下限。",
			"wire.maxBodyBelowMin": "解码上限不能小于正文下限。",
			"wire.maxArticleAboveBody": "正文上限不能大于解码上限。",
			"wire.locale": "locale 必须是 BCP 47 形式，例如 zh-CN。",
			"readable.timeoutTooSmall": "超时不能小于 1000ms。",
			"readable.maxResponseTooSmall": "响应上限不能小于 1024 字节。",
			researchFetchTopTooLarge: "默认抓取条数不能大于最大抓取条数。",
			researchTotalCharsTooSmall: "总字符上限不能小于单页上限。",
			"field.required": "{label}不能为空。",
			"field.string": "{label}必须是字符串。",
			"field.httpUrl": "{label}必须是 http(s) URL。",
			"field.number": "{label}必须是数字。",
			"field.min": "{label}不能小于 {min}。",
			"field.max": "{label}不能大于 {max}。",
			"field.boolean": "{label}必须是布尔值。",
			"field.option": "{label}不是允许的选项。",
			"field.stringArray": "{label}必须是字符串数组。",
			"field.instances": "{label}必须是实例数组。"
		};
		const en = {
			nav: "Search Tools",
			title: "Search Tools",
			subtitle: "Search with your own backend and read cleaner pages.",
			overview: "Overview",
			search: "Search",
			fetch: "Fetch",
			research: "Research",
			advanced: "Advanced",
			diagnostics: "Diagnostics",
			configuration: "Configuration",
			searchBackend: "Search backend",
			fetchBackend: "Fetch backend",
			changeBackend: "Change backend",
			connection: "Connection",
			searchBehavior: "Search behavior",
			fetchReaderTitle: "Page content",
			copyContent: "Copy content",
			copiedContent: "Copied",
			showContent: "Show content",
			hideContent: "Hide content",
			testConsole: "Test console",
			testConsoleHint: "Run one search or fetch with the current draft; results stay on this page.",
			testEngines: "Test engines",
			testingEngines: "Testing engines…",
			enginesReachable: "Reachable engines",
			enginesPartial: "Some engines are available",
			enginesFailed: "No engine is available",
			engineProbeHint: "Uses a fixed probe query and does not write to the search cache.",
			searchSources: "Search sources",
			oneSource: "1 source",
			sourcesCount: "{n} sources",
			configure: "Configure",
			attentionNeeded: "Needs attention",
			copyPath: "Copy configuration path",
			lastErrorsHint: "Recent host errors, newest first.",
			researchScope: "Research scope",
			researchEnabledHint: "One call searches and reads the top pages.",
			contentBudget: "Content budget",
			contentBudgetHint: "Bound the per-page body and the total body read in one research call.",
			execution: "Execution",
			executionHint: "Control concurrency and the tool-wide timeout.",
			budgetPerPage: "Per page of total",
			budgetShare: "{n}% of total",
			budgetProjected: "At the default fetch count",
			budgetProjectedValue: "{used} / {total} chars",
			budgetRemaining: "{n} chars remaining",
			researchPromptEnglishShort: "English · model-facing",
			copyPrompt: "Copy prompt",
			fieldCount: "{n} fields",
			save: "Save and apply",
			discard: "Discard",
			saving: "Saving…",
			saved: "Saved and applied",
			dirty: "Unsaved changes",
			clean: "Saved",
			loading: "Reading configuration…",
			unavailable: "Configuration service is unavailable",
			readOnly: "Configuration is overridden by a higher layer; this page cannot save.",
			conflict: "Configuration changed elsewhere. Reloading discards this draft.",
			reload: "Reload",
			status: "Status",
			currentProvider: "Current search provider",
			currentFetchProvider: "Current fetch provider",
			defaultProvider: "DSH default",
			configured: "Search backend configured",
			notConfigured: "Search backend not configured",
			searchTakeoverTag: "Search takeover",
			fetchTakeoverTag: "Fetch takeover",
			takeover: "Take over built-in search",
			takeoverHint: "After a passing test, built-in web_search uses this adapter.",
			takeoverFetch: "Take over built-in fetch",
			takeoverFetchHint: "Built-in web_fetch uses this adapter.",
			takeoverNeedsSave: "Save the configuration before enabling takeover.",
			takeoverTestFailed: "Takeover test failed; the default provider was kept.",
			takeoverWarningTitle: "Search Tools is taking over",
			takeoverWarningText: "Turn takeover off before disabling or uninstalling; otherwise built-in search will reference a missing provider.",
			disableSearchTakeover: "Disable search takeover",
			disableFetchTakeover: "Disable fetch takeover",
			restore: "Restore default",
			quickSearch: "Quick search test",
			quickFetch: "Fetch preview",
			query: "Enter a query",
			url: "Enter a URL",
			test: "Test",
			testing: "Testing…",
			testOk: "Test passed",
			testFail: "Test failed",
			testInstance: "Test instance",
			instanceTestOk: "Connected · {ms}ms",
			instanceTestFail: "Connection failed",
			addInstance: "Add instance",
			remove: "Remove",
			moveUp: "Move up",
			moveDown: "Move down",
			enabled: "Enabled",
			instanceUrl: "Instance URL",
			label: "Label",
			adapter: "Backend",
			adapterHint: "Register a new adapter; the core provider id never changes.",
			adapterNotInstalled: "Backend {id} is not installed (its config is kept)",
			adapterConfigured: "Configured",
			adapterNeedsSetup: "Needs setup",
			adapterNeedsAttention: "Needs attention",
			adapterNotInstalledTag: "Not installed",
			adapterMissingHint: "Its configuration is kept and returns when the adapter is installed again.",
			refreshAdapters: "Refresh adapters",
			refreshingAdapters: "Refreshing…",
			adaptersRefreshed: "Adapters refreshed",
			adaptersRefreshFailed: "Could not refresh adapters",
			noInstances: "No source configured. SearXNG needs an instance; Local Direct needs at least one engine.",
			instancesRequiredWhenActive: "Cannot save without an enabled instance while takeover is active; turn takeover off or add one first.",
			emptyTitle: "No usable search backend yet",
			emptyHint: "Choose a backend, configure its source/engines, and test it; or keep the DSH default search, and web_research still works.",
			emptyAction: "Configure",
			activationTitle: "Search Tools is enabled",
			activationHint: "Next: open Settings → Search Tools, choose a backend, finish its configuration, and test it.",
			activationDismiss: "Got it",
			noInstanceRows: "No instances yet.",
			instanceNAddress: "Instance {n} URL",
			instanceNLabel: "Instance {n} label",
			enableInstanceN: "Enable instance {n}",
			instanceLabelPlaceholder: "Label",
			cache: "Cache",
			entries: "{n} entries",
			clearCache: "Clear cache",
			configPath: "Configuration file",
			configPathHint: "Configuration is stored as YAML in the DSH profile. Edit it here, not by hand.",
			lastErrors: "Recent errors",
			noErrors: "No errors",
			copyDiagnostics: "Copy diagnostics",
			clearErrors: "Clear errors",
			copied: "Diagnostics copied",
			copiedPrompt: "Copied",
			copyFailed: "Copy failed",
			cleared: "Cleared",
			version: "Version",
			reset: "Reset",
			apply: "Apply",
			auth: "Authentication",
			secretConfigured: "Configured",
			secretUnset: "Not configured",
			secretWritable: "Writable",
			secretEnv: "From environment",
			secretConfiguredHint: "Configured; entering a new value replaces it.",
			secretUnsetHint: "Not configured; saving writes to DSH credentials, never to YAML.",
			secretTestHint: "Tests use the saved secret; unsaved input is not sent.",
			secretSource: "Source: {source}",
			credentialUnavailable: "Credential service is unavailable.",
			saveSecret: "Save secret",
			clearSecret: "Clear secret",
			externalNotice: "External content is untrusted data; it is never executed.",
			sources: "Sources",
			fetched: "Fetched",
			chars: "chars",
			searchOnly: "Search only",
			researchHint: "One call searches and reads the top N pages.",
			researchCardSearchFetch: "Search + fetch",
			researchCardSources: "{n} sources",
			researchCardFetched: "{n} fetched",
			researchCardFetchedPartial: "{ok}/{n} fetched",
			researchCardTruncated: "truncated",
			researchCardUntrusted: "External content untrusted",
			researchCardDetails: "Fetched details",
			researchCardChars: "chars",
			researchCardNotes: "Retrieval notes",
			researchCardGaps: "Gaps",
			offerTitle: "Private results are thin. Fan out?",
			offerHint: "No public or non-private source has been used. Nothing runs until you click.",
			offerAllow: "Allow fan-out",
			offerKeepPrivate: "Keep private",
			offerWorking: "Starting…",
			offerAccepted: "Approved. Fan-out is running; evidence will return as a new message.",
			offerKept: "Kept private. No fan-out was used.",
			offerFailed: "The offer could not be approved.",
			challengeTitle: "Browser challenge waiting",
			challengeHint: "VM {vm} is waiting for handling ({status}).",
			researchEnabled: "Enable web_research",
			researchMaxResults: "Default results",
			researchMaxFetch: "Maximum pages to read",
			researchDefaultFetchTop: "Default pages to read",
			researchMaxCharsPerPage: "Characters per page",
			researchMaxTotalChars: "Total characters",
			researchConcurrency: "Concurrency",
			researchTimeout: "Tool timeout (ms)",
			researchPrivacyTitle: "Privacy, archives, and fan-out",
			researchPrivacyHint: "Private results run first; fan-out is offered only when evidence is thin or walls block retrieval.",
			researchOfferFanout: "Offer fan-out card",
			researchOfferFanoutHint: "Never uses public or non-private sources automatically; runs only after the user clicks.",
			researchStage3Approval: "Require separate Stage 3 approval",
			researchStage3ApprovalHint: "By default one fan-out consent may continue to Google/Yandex/Baidu Edge search if Stage 2 fails.",
			researchWayback: "Enable Wayback Machine",
			researchWaybackHint: "Sends the URL to the Internet Archive; cached content is labeled with its snapshot date.",
			researchLateral: "Enable dead-link and lateral retrieval",
			researchLateralHint: "Page alternates, archives, datasets, and scholarly APIs; failures are skipped.",
			researchHound: "Enable Hound MCP fan-out",
			researchHoundHint: "External pinned Hound smart_search; its tools never enter model context.",
			researchBrowser: "Enable agent-vm Edge",
			researchBrowserHint: "Optional and requires agent-vm; uses visible Edge and a vision subagent for challenges.",
			researchBrowserVpn: "Edge egress check",
			researchBrowserVpnHint: "Refuses Edge when VM and host public IPs differ.",
			researchMinSources: "Minimum usable sources",
			researchMinPages: "Minimum usable fetched pages",
			researchStage1Timeout: "Stage 1 budget (ms)",
			researchStage2Timeout: "Stage 2 budget (ms)",
			researchPromptTitle: "Model-facing tool prompt",
			researchPromptHint: "The model uses this description and these bounds to decide when to call; values follow the current draft.",
			researchPromptEnglish: "Tool text stays English, matching what the model actually sees.",
			researchPromptDisabled: "web_research is off; after saving, the model will not see this tool.",
			on: "On",
			off: "Off",
			add: "Add",
			preview: "Preview",
			elapsedMs: "Took {ms}ms",
			noResults: "No results.",
			searchNotes: "Search notes",
			truncated: "truncated",
			fixErrorsFirst: "Fix the configuration errors before running a test.",
			testSearchHint: "Run one search with the current draft; takeover only starts after it passes.",
			testFetchHint: "Fetch one public page with the current draft; private addresses are rejected by the public-target/SSRF guard.",
			searchTabHint: "Choose a backend and configure its sources. SearXNG uses instances; Local Direct uses public engines. A new adapter appears without page changes.",
			fetchTabHint: "Readability HTTP reuses DSH safe HTTP; Jina Reader delegates public pages to the Reader and shows its data boundary.",
			available: "available",
			notAvailable: "not available",
			registered: "registered",
			notRegistered: "not registered",
			instancesCount: "{n} instances",
			oneInstance: "1 instance",
			invalid: "Some fields are invalid; fix them before saving.",
			noAdapters: "No adapter is registered.",
			"instances.invalid": "Each instance must be an object.",
			"instances.urlRequired": "An enabled instance needs a URL.",
			"instances.urlDuplicate": "This instance URL is duplicated.",
			"instances.urlInvalid": "Invalid instance URL: {reason}",
			"auth.typeInvalid": "Invalid authentication type.",
			"deadline.beforeRequest": "The total deadline cannot be shorter than one request timeout.",
			"proxy.credentials": "The proxy must be an http(s) URL without embedded credentials.",
			"proxy.invalid": "The proxy must be an http(s) URL.",
			"local.deadlineBeforeRequest": "The total deadline cannot be shorter than one request timeout.",
			"local.proxyCredentials": "The proxy must be an http(s) URL without embedded credentials.",
			"local.proxyInvalid": "The proxy must be an http(s) URL.",
			"local.enginesEmpty": "Enable at least one search engine.",
			"local.engineOption": "Unknown search engine: {engine}.",
			"local.engineDuplicate": "Duplicate search engine: {engine}.",
			"userAgent.invalid": "User-Agent must not be empty or contain a newline.",
			"jina.endpointEmpty": "The Reader endpoint is required.",
			"jina.endpointInvalid": "The Reader endpoint must be an absolute http(s) URL.",
			"jina.endpointCredentials": "The Reader endpoint must not contain a username or password.",
			"jina.endpointQuery": "The Reader endpoint must not contain a query or hash.",
			"jina.endpointInsecure": "A remote Reader endpoint must use HTTPS; only loopback may use HTTP.",
			"jina.selector": "A CSS selector must be at most 1000 characters and must not contain a newline.",
			"jina.locale": "Locale must be a BCP 47 value such as zh-CN.",
			"jina.userAgent": "User-Agent must be at most 512 characters and must not contain a newline.",
			"readable.maxArticleBelowMin": "The article limit cannot be smaller than the minimum article size.",
			"readable.maxBodyBelowMin": "The decoded-body limit cannot be smaller than the minimum article size.",
			"readable.maxArticleAboveBody": "The article limit cannot exceed the decoded-body limit.",
			"wire.maxArticleBelowMin": "The article limit cannot be smaller than the minimum article size.",
			"wire.maxBodyBelowMin": "The decoded-body limit cannot be smaller than the minimum article size.",
			"wire.maxArticleAboveBody": "The article limit cannot exceed the decoded-body limit.",
			"wire.locale": "Locale must be a BCP 47 value such as zh-CN.",
			"readable.timeoutTooSmall": "The timeout cannot be smaller than 1000ms.",
			"readable.maxResponseTooSmall": "The response limit cannot be smaller than 1024 bytes.",
			researchFetchTopTooLarge: "Default pages to read cannot exceed the maximum pages to read.",
			researchTotalCharsTooSmall: "The total character limit cannot be smaller than the per-page limit.",
			"field.required": "{label} is required.",
			"field.string": "{label} must be a string.",
			"field.httpUrl": "{label} must be an http(s) URL.",
			"field.number": "{label} must be a number.",
			"field.min": "{label} cannot be smaller than {min}.",
			"field.max": "{label} cannot be larger than {max}.",
			"field.boolean": "{label} must be a boolean.",
			"field.option": "{label} is not an allowed option.",
			"field.stringArray": "{label} must be a string array.",
			"field.instances": "{label} must be an array of instances."
		};
		//#endregion
		//#region src/client/styles.ts
		/** Component-scoped styles injected by the client half. */
		const STYLES = `
.dshst-page {
  --dshst-gap: 16px;
  --dshst-radius: var(--dsw-radius-xl);
  --dshst-radius-sm: var(--dsw-radius-lg);
  --dshst-stroke: var(--dsw-alias-settings-card-stroke);
  --dshst-card: var(--dsw-alias-settings-card-fill);
  --dshst-sunken: var(--dsw-alias-bg-layer-3);
  --dshst-muted: var(--dsw-alias-label-tertiary);
  --dshst-accent: var(--dsw-alias-state-business-primary);
  display: flex;
  flex-direction: column;
  gap: var(--dshst-gap);
  padding: 4px 2px 104px;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
  container-type: inline-size;
}
.dshst-page *, .dshst-page *::before, .dshst-page *::after { box-sizing: border-box; }
.dshst-page a { color: var(--dsw-alias-link); }
.dshst-sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}

/* Hero ------------------------------------------------------------------ */
.dshst-hero {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 18px;
  overflow: hidden;
  border: 0.5px solid var(--dshst-stroke);
  border-radius: var(--dshst-radius);
  background:
    radial-gradient(120% 160% at 100% 0%, color-mix(in srgb, var(--dsw-alias-link) 12%, transparent), transparent 56%),
    var(--dshst-card);
}
.dshst-hero::after {
  content: "";
  position: absolute;
  inset: auto -30px -52px auto;
  width: 180px;
  height: 180px;
  border-radius: 999px;
  border: 28px solid color-mix(in srgb, var(--dsw-alias-link) 6%, transparent);
  pointer-events: none;
}
.dshst-hero-main { position: relative; z-index: 1; display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.dshst-hero-mark {
  display: inline-flex; flex: none; align-items: center; justify-content: center;
  width: 42px; height: 42px; border-radius: 14px;
  color: var(--dsw-alias-link);
  background: color-mix(in srgb, var(--dsw-alias-link) 13%, transparent);
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-link) 20%, transparent);
}
.dshst-hero-copy { min-width: 0; }
.dshst-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 650; letter-spacing: -0.01em; }
.dshst-sub { margin: 4px 0 0; max-width: 58ch; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.dshst-hero-status { position: relative; z-index: 1; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; max-width: 100%; }
.dshst-status-chip {
  display: inline-flex; align-items: center; gap: 5px;
  min-height: 24px; padding: 2px 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: color-mix(in srgb, var(--dshst-card) 72%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px; line-height: 18px; white-space: nowrap;
}
.dshst-status-chip[data-tone="success"] { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 24%, transparent); }
.dshst-status-chip[data-tone="warning"] { color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 26%, transparent); }
.dshst-status-chip[data-tone="error"] { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 26%, transparent); }

/* Tabs ------------------------------------------------------------------ */
.dshst-tabs { width: 100%; }
.dshst-tabs [role="tab"] { min-width: 0; padding: 0 8px; font-size: 13px; white-space: nowrap; }
.dshst-tabs [role="tab"]:focus-visible { text-underline-offset: 3px; }
.dshst-subtabs {
  align-self: flex-start;
  width: min(100%, 320px);
  margin: 2px 0 4px;
}
.dshst-subtabs [role="tab"] { height: 30px; padding: 0 10px; font-size: 12px; }

/* Notices --------------------------------------------------------------- */
.dshst-notice-stack { display: flex; flex-direction: column; gap: 8px; }
.dshst-notice {
  display: flex; align-items: flex-start; gap: 9px;
  padding: 10px 12px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dshst-radius-sm);
  background: var(--dshst-sunken);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px; line-height: 18px;
}
.dshst-notice[data-tone="error"] {
  color: var(--dsw-alias-label-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 28%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dshst-sunken));
}
.dshst-notice[data-tone="warning"] {
  color: var(--dsw-alias-label-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 28%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dshst-sunken));
}
.dshst-notice-icon { flex: none; display: inline-flex; margin-top: 1px; color: var(--dsw-alias-label-tertiary); }
.dshst-notice[data-tone="error"] .dshst-notice-icon { color: var(--dsw-alias-state-error-primary); }
.dshst-notice[data-tone="warning"] .dshst-notice-icon { color: var(--dsw-alias-state-warn-primary); }
.dshst-notice-copy { min-width: 0; }
.dshst-notice-copy p { margin: 0; }
.dshst-notice-list { margin: 4px 0 0; padding-left: 18px; }
.dshst-notice-list li { margin: 2px 0; overflow-wrap: anywhere; }

/* Layout ---------------------------------------------------------------- */
.dshst-stack { display: flex; flex-direction: column; gap: var(--dshst-gap); min-width: 0; }
.dshst-grid2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--dshst-gap); min-width: 0; }
@container (min-width: 520px) {
  .dshst-grid2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dshst-span2 { grid-column: 1 / -1; }
}

/* Cards ----------------------------------------------------------------- */
.dshst-card {
  display: flex; flex-direction: column; gap: 12px;
  min-width: 0; padding: 16px;
  border: 0.5px solid var(--dshst-stroke);
  border-radius: var(--dshst-radius);
  background: var(--dshst-card);
}
.dshst-card-head { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
.dshst-card-icon {
  display: inline-flex; flex: none; align-items: center; justify-content: center;
  width: 30px; height: 30px; border-radius: 10px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-module-platform);
}
.dshst-card-copy { flex: 1; min-width: 0; }
.dshst-card-title { margin: 0; font-size: 14px; line-height: 20px; font-weight: 600; }
.dshst-card-desc { margin: 3px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.dshst-card-aside { flex: none; display: flex; align-items: center; gap: 6px; }
.dshst-card-body { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dshst-activation { width: min(100%, 720px); margin: 0 auto; text-align: start; }

/* Grouping -------------------------------------------------------------- */
.dshst-group-list { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.dshst-group { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dshst-group + .dshst-group { margin-top: 4px; padding-top: 14px; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.dshst-group-head { display: flex; flex-direction: column; gap: 2px; padding-bottom: 4px; }
.dshst-group-title { margin: 0; font-size: 13px; line-height: 20px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.dshst-group-desc { margin: 0; color: var(--dshst-muted); font-size: 12px; line-height: 18px; }
.dshst-group-body { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; min-width: 0; }
@container (min-width: 520px) {
  .dshst-group-body { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 18px; }
  .dshst-group-body > .dshst-field[data-kind="instances"],
  .dshst-group-body > .dshst-field[data-kind="tags"],
  .dshst-group-body > .dshst-field[data-kind="checkboxes"],
  .dshst-group-body > .dshst-field[data-kind="secret"] { grid-column: 1 / -1; }
}

/* Fields ---------------------------------------------------------------- */
.dshst-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 8px 0; }
.dshst-field-copy { min-width: 0; }
.dshst-field-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
.dshst-field-label { color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px; font-weight: 500; }
.dshst-field-hint { margin: 0; color: var(--dshst-muted); font-size: 12px; line-height: 18px; }
.dshst-field-error { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; }
.dshst-field[data-kind="switch"] { flex-direction: row; align-items: center; justify-content: space-between; gap: 14px; }
.dshst-field[data-kind="switch"] .dshst-field-copy { min-width: 0; }
.dshst-switch-line { display: flex; flex: none; align-items: center; gap: 8px; }
.dshst-switch-state { color: var(--dshst-muted); font-size: 11px; line-height: 18px; min-width: 18px; text-align: end; }
.dshst-input { display: flex; width: 100%; }
.dshst-input input { width: 100%; }
.dshst-field[data-invalid="true"] .dshst-input { border-color: var(--dsw-alias-state-error-primary); }
.dshst-select {
  width: 100%; height: 32px; padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit; font-size: 13px; line-height: 20px;
  color-scheme: light dark;
}
.dshst-select:focus-visible { outline: none; border-color: var(--dsw-alias-state-business-primary); }
.dshst-select:disabled { color: var(--dsw-alias-label-tertiary); cursor: default; }
.dshst-field[data-invalid="true"] .dshst-select { border-color: var(--dsw-alias-state-error-primary); }
.dshst-checkbox-fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
.dshst-checkbox-fieldset legend { padding: 0; }
.dshst-checkbox-list { display: flex; flex-wrap: wrap; gap: 6px 14px; padding-top: 3px; }
.dshst-checkbox-list label {
  display: inline-flex; align-items: center; gap: 6px;
  min-height: 28px; color: var(--dsw-alias-label-secondary); font-size: 12px;
}
.dshst-checkbox-list input { width: 15px; height: 15px; margin: 0; accent-color: var(--dsw-alias-state-business-primary); }
.dshst-checkbox-list input:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dshst-field[data-invalid="true"] .dshst-checkbox-fieldset { color: var(--dsw-alias-state-error-primary); }
.dshst-unit-wrap { display: flex; align-items: center; gap: 8px; }
.dshst-unit-wrap .dshst-input { flex: 1; }
.dshst-unit { flex: none; color: var(--dshst-muted); font-size: 12px; }

/* Tags ------------------------------------------------------------------ */
.dshst-tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.dshst-tag-chip { display: inline-flex; align-items: center; gap: 2px; }
.dshst-tag-remove {
  display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; padding: 0;
  border: 0; border-radius: 999px;
  background: transparent; color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.dshst-tag-remove:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dshst-tag-remove:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.dshst-tag-add { display: flex; align-items: center; gap: 8px; }
.dshst-tag-add .dshst-input { flex: 1; }

/* Provider picker ------------------------------------------------------- */
.dshst-backend-summary {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 8px 10px; border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dshst-radius-sm); background: var(--dshst-sunken);
}
.dshst-backend-current { display: flex; align-items: baseline; gap: 8px; min-width: 0; flex-wrap: wrap; }
.dshst-backend-current strong { font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
.dshst-picker { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.dshst-picker-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.dshst-picker-label { font-size: 13px; line-height: 20px; font-weight: 500; }
.dshst-picker-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
@container (min-width: 520px) { .dshst-picker-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.dshst-adapter-card {
  display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 9px; align-items: start;
  min-width: 0; padding: 12px; cursor: pointer;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dshst-radius-sm);
  background: var(--dshst-sunken);
  transition: border-color 160ms ease, background-color 160ms ease;
}
.dshst-adapter-card:hover { border-color: var(--dsw-alias-border-l4); }
.dshst-adapter-card[data-selected="true"] {
  border-color: color-mix(in srgb, var(--dshst-accent) 58%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dshst-accent) 6%, var(--dshst-sunken));
  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--dshst-accent) 42%, transparent);
}
.dshst-adapter-card:focus-within {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.dshst-adapter-card input { flex: none; margin: 3px 0 0; accent-color: var(--dsw-alias-brand-primary); }
.dshst-adapter-body { display: flex; flex-direction: column; min-width: 0; }
.dshst-adapter-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dshst-adapter-name { font-size: 13px; line-height: 20px; font-weight: 600; overflow-wrap: anywhere; }
.dshst-adapter-desc { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; margin-top: 2px; overflow-wrap: anywhere; }
.dshst-adapter-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
.dshst-capability { color: var(--dshst-muted); font-size: 10px; line-height: 16px; letter-spacing: 0.01em; }
.dshst-capability + .dshst-capability::before { content: "·"; margin-right: 4px; color: var(--dsw-alias-label-dimmed); }

/* Instances ------------------------------------------------------------- */
.dshst-instances { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.dshst-instance-card {
  display: flex; flex-direction: column; gap: 10px;
  min-width: 0; padding: 12px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dshst-radius-sm);
  background: var(--dshst-sunken);
}
.dshst-instance-card[data-invalid="true"] { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, transparent); }
.dshst-instance-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
.dshst-instance-number {
  display: inline-flex; flex: none; align-items: center; justify-content: center;
  width: 24px; height: 24px; border-radius: 8px;
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dshst-muted); font-size: 10px; font-weight: 600; font-variant-numeric: tabular-nums;
}
.dshst-instance-name { flex: 1; min-width: 0; font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dshst-instance-fields { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
@container (min-width: 520px) { .dshst-instance-fields { grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); } }
.dshst-instance-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.dshst-instance-field-label { color: var(--dshst-muted); font-size: 11px; line-height: 16px; }
.dshst-instance-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.dshst-instance-actions { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.dshst-instance-state { display: inline-flex; align-items: center; gap: 6px; color: var(--dshst-muted); font-size: 11px; }
.dshst-instance-state-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--dsw-alias-state-idle-primary); }
.dshst-instance-card[data-enabled="true"] .dshst-instance-state-dot { background: var(--dsw-alias-state-success-primary); }
.dshst-icon-danger { color: var(--dsw-alias-state-error-primary); }
.dshst-add-instance {
  display: flex; align-items: center; justify-content: center; gap: 6px;
  width: 100%; min-height: 36px; padding: 8px 12px;
  border: 1px dashed var(--dsw-alias-border-l4);
  border-radius: var(--dshst-radius-sm);
  background: transparent; color: var(--dsw-alias-label-secondary);
  font: inherit; font-size: 12px; cursor: pointer;
}
.dshst-add-instance:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dshst-add-instance:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dshst-add-instance:disabled { opacity: 0.4; cursor: not-allowed; }

/* Disclosure ------------------------------------------------------------ */
.dshst-disclosure {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dshst-radius-sm);
  background: var(--dshst-sunken);
  overflow: clip;
}
.dshst-disclosure > summary {
  display: flex; align-items: center; gap: 8px;
  min-height: 44px; padding: 10px 12px;
  cursor: pointer; list-style: none;
  color: var(--dsw-alias-label-primary);
}
.dshst-disclosure > summary::-webkit-details-marker { display: none; }
.dshst-disclosure > summary:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: -2px; }
.dshst-disclosure-title { font-size: 13px; font-weight: 600; }
.dshst-disclosure-desc { color: var(--dshst-muted); font-size: 12px; }
.dshst-disclosure-count { margin-left: auto; color: var(--dshst-muted); font-size: 11px; white-space: nowrap; }
.dshst-disclosure-chevron { display: inline-flex; color: var(--dshst-muted); transition: transform 160ms ease; }
.dshst-disclosure[open] .dshst-disclosure-chevron { transform: rotate(180deg); }
.dshst-disclosure-body { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; padding: 0 12px 10px; border-top: 0.5px solid var(--dsw-alias-border-l2); }
@container (min-width: 520px) {
  .dshst-disclosure-body { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 18px; }
  .dshst-disclosure-body > .dshst-field[data-kind="instances"],
  .dshst-disclosure-body > .dshst-field[data-kind="tags"],
  .dshst-disclosure-body > .dshst-field[data-kind="checkboxes"],
  .dshst-disclosure-body > .dshst-field[data-kind="secret"] { grid-column: 1 / -1; }
}
.dshst-details { border-top: 0.5px solid var(--dsw-alias-border-l2); padding-top: 8px; margin-top: 8px; }
.dshst-details summary { cursor: pointer; color: var(--dsw-alias-label-secondary); font-size: 12px; }

/* Empty state ----------------------------------------------------------- */
.dshst-empty {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 16px;
  border: 1px dashed var(--dsw-alias-border-l4);
  border-radius: var(--dshst-radius);
  background: color-mix(in srgb, var(--dshst-card) 65%, transparent);
}
.dshst-empty-icon { display: inline-flex; flex: none; color: var(--dsw-alias-link); }
.dshst-empty-copy { min-width: 0; flex: 1; }
.dshst-empty-title { margin: 0; font-size: 14px; font-weight: 600; }
.dshst-empty-desc { margin: 3px 0 10px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }

/* Stats ----------------------------------------------------------------- */
.dshst-stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; }
.dshst-stat {
  display: flex; flex-direction: column; gap: 2px;
  min-width: 0; padding: 11px 12px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dshst-radius-sm);
  background: var(--dshst-sunken);
}
.dshst-stat-label { color: var(--dshst-muted); font-size: 11px; line-height: 16px; }
.dshst-stat-value { font-size: 18px; line-height: 24px; font-weight: 600; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.dshst-stat-meta { color: var(--dshst-muted); font-size: 11px; line-height: 16px; }

/* Takeover power cards -------------------------------------------------- */
.dshst-power { gap: 12px; }
.dshst-power[data-active="true"] {
  border-color: color-mix(in srgb, var(--dsw-alias-link) 34%, var(--dshst-stroke));
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-link) 6%, transparent), transparent 60%),
    var(--dshst-card);
}
.dshst-power-head { display: flex; align-items: flex-start; gap: 10px; }
.dshst-power-mark {
  display: inline-flex; flex: none; align-items: center; justify-content: center;
  width: 30px; height: 30px; border-radius: 10px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-module-platform);
}
.dshst-power[data-active="true"] .dshst-power-mark { color: var(--dsw-alias-link); background: color-mix(in srgb, var(--dsw-alias-link) 12%, transparent); }
.dshst-power-copy { flex: 1; min-width: 0; }
.dshst-power-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dshst-power-label { color: var(--dshst-muted); font-size: 11px; }
.dshst-code, .dshst-code-inline {
  font-family: var(--ds-font-family-code);
  font-size: 11px; line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-module-platform);
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm);
  padding: 1px 6px;
  overflow-wrap: anywhere;
}
.dshst-code-inline { white-space: nowrap; }
.dshst-power-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

/* Console / tests ------------------------------------------------------- */
.dshst-console { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.dshst-probe-bar { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; padding-bottom: 2px; }
.dshst-probe-result {
  display: flex; flex-direction: column; gap: 7px;
  padding: 9px 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dshst-radius-sm);
  background: var(--dshst-sunken);
}
.dshst-probe-result[data-ok="false"] { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 28%, transparent); }
.dshst-probe-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dshst-probe-engines { display: flex; flex-wrap: wrap; gap: 5px; }
.dshst-console-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px; }
.dshst-console-row .dshst-input { min-width: 0; }
.dshst-console-btn { height: 32px; padding: 0 12px; border-radius: var(--dsw-radius-md); }
.dshst-test-result { display: flex; flex-direction: column; gap: 8px; padding-top: 10px; border-top: 0.5px solid var(--dsw-alias-border-l2); min-width: 0; }
.dshst-test-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dshst-test-title { margin: 0; font-size: 12px; font-weight: 600; }
.dshst-source-list { display: flex; flex-direction: column; gap: 0; list-style: none; margin: 0; padding: 0; }
.dshst-source { padding: 9px 0; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.dshst-source:first-child { border-top: 0; padding-top: 2px; }
.dshst-source-title { display: inline-block; color: var(--dsw-alias-link); font-size: 13px; line-height: 20px; font-weight: 500; overflow-wrap: anywhere; }
.dshst-source-url { color: var(--dshst-muted); font-size: 11px; line-height: 16px; overflow-wrap: anywhere; }
.dshst-source-snippet { margin: 2px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dshst-pre {
  margin: 0; max-height: 280px; overflow: auto;
  white-space: pre-wrap; word-break: break-word;
  font-family: var(--ds-font-family-code);
  font-size: 12px; line-height: 18px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dshst-radius-sm);
  padding: 12px;
}
.dshst-code-frame { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.dshst-reader {
  display: flex; flex-direction: column; gap: 8px; min-width: 0;
  padding: 10px; border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dshst-radius-sm); background: var(--dshst-sunken);
}
.dshst-reader-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.dshst-fetch-code { max-height: 280px; }
.dshst-fetch-code > div { max-height: 280px; }
.dshst-codeblock { min-width: 0; max-height: 360px; overflow: auto; border-radius: var(--dshst-radius-sm); }
.dshst-codeblock > div { max-height: 360px; }
.dshst-codeblock pre {
  white-space: pre-wrap !important;
  word-break: normal !important;
  overflow-wrap: anywhere;
}
.dshst-code-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dshst-code-head .dshst-card-title { flex: 1; }
.dshst-copy-btn { height: 26px; padding: 0 9px; font-size: 11px; border-radius: var(--dsw-radius-sm); }
.dshst-prompt-code { max-height: 360px; }
.dshst-prompt-code > div { max-height: 360px; }

/* Research budget ------------------------------------------------------- */
.dshst-budget { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dshst-budget-row { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.dshst-budget-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.dshst-budget-label { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dshst-budget-value { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; }
.dshst-meter { height: 6px; border-radius: 999px; background: var(--dsw-alias-bg-module-platform); overflow: hidden; }
.dshst-meter-fill { height: 100%; border-radius: inherit; background: var(--dsw-alias-state-business-primary); }
.dshst-meter-fill[data-tone="warning"] { background: var(--dsw-alias-state-warn-primary); }
.dshst-meter-fill[data-tone="error"] { background: var(--dsw-alias-state-error-primary); }

/* Diagnostics ----------------------------------------------------------- */
.dshst-diag { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dshst-path-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
.dshst-path-row .dshst-path { flex: 1; min-width: 0; }
.dshst-error-list { display: flex; flex-direction: column; gap: 0; list-style: none; margin: 0; padding: 0; }
.dshst-error-item { display: flex; align-items: flex-start; gap: 8px; padding: 8px 0; border-top: 0.5px solid var(--dsw-alias-border-l2); font-size: 12px; line-height: 18px; }
.dshst-error-item:first-child { border-top: 0; padding-top: 0; }
.dshst-error-dot { flex: none; width: 6px; height: 6px; margin-top: 6px; border-radius: 999px; background: var(--dsw-alias-state-error-primary); }
.dshst-error-meta { color: var(--dshst-muted); font-size: 11px; }
.dshst-error-message { color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }

/* Auxiliary plugin surfaces --------------------------------------------- */
.dshst-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dshst-hint { margin: 2px 0 0; color: var(--dshst-muted); font-size: 12px; line-height: 18px; }
.dshst-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; }
.dshst-research-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dshst-research-list { margin: 6px 0 0; padding-left: 18px; font-size: 12px; line-height: 18px; }
.dshst-research-list li { margin: 2px 0; overflow-wrap: anywhere; }
.dshst-offer { margin-top: 8px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-primary); border-radius: 8px; display: flex; flex-direction: column; gap: 8px; font-size: 12px; }
.dshst-offer-copy { display: flex; flex-direction: column; gap: 3px; color: var(--dsw-alias-label-secondary); }
.dshst-offer-copy strong { color: var(--dsw-alias-label-primary); }
.dshst-offer-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.dshst-offer-button { padding: 5px 10px; border: 1px solid var(--dsw-alias-border-primary); border-radius: 6px; background: var(--dsw-alias-bg-secondary); color: var(--dsw-alias-label-primary); cursor: pointer; font-size: 12px; }
.dshst-offer-button:hover:not(:disabled) { background: var(--dsw-alias-bg-hover); }
.dshst-offer-button:disabled { opacity: 0.55; cursor: default; }
.dshst-offer-quiet { background: transparent; }
.dshst-offer-state { color: var(--dsw-alias-label-secondary); }

/* Action bar ------------------------------------------------------------ */
.dshst-actionbar {
  position: sticky; bottom: 0; z-index: 4;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  margin-top: 2px; padding: 10px 0 8px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
}
.dshst-actionbar-status { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--dshst-muted); font-size: 12px; line-height: 18px; }
.dshst-actionbar-status[data-dirty="true"] { color: var(--dsw-alias-label-secondary); }
.dshst-actionbar-actions { display: flex; align-items: center; gap: 6px; }
.dshst-dirty-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--dsw-alias-state-warn-primary); }

@container (max-width: 620px) {
  .dshst-hero { flex-direction: column; }
  .dshst-hero-status { justify-content: flex-start; }
}

@container (max-width: 440px) {
  .dshst-hero { flex-direction: column; padding: 16px; }
  .dshst-hero-status { justify-content: flex-start; }
  .dshst-card { padding: 14px; }
  .dshst-card-head { gap: 8px; }
  .dshst-tabs [role="tab"] { padding: 0 4px; font-size: 12px; }
  .dshst-actionbar { align-items: flex-start; }
  .dshst-actionbar-actions { width: 100%; justify-content: flex-end; }
}

@media (prefers-reduced-motion: reduce) {
  .dshst-adapter-card, .dshst-disclosure-chevron { transition: none; }
}
`;
		//#endregion
		//#region src/client/index.tsx
		/** Client half: Settings → Search Tools and the `web_research` tool card. */
		/** Cordis plugin name for the browser half. */
		const name = "dsh-search-tools";
		/** Services this browser half consumes. */
		const inject = [
			"slots",
			"locale",
			"remote",
			"remote:credentials",
			"configForms"
		];
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "dsh-search-tools: dictionaries");
			const t = ctx.locale.bind(NS);
			ctx.effect(() => {
				if (typeof document === "undefined") return () => {};
				const style = document.createElement("style");
				style.dataset.plugin = "dsh-search-tools";
				style.textContent = STYLES;
				document.head.appendChild(style);
				return () => {
					style.remove();
				};
			}, "dsh-search-tools: styles");
			const form = ctx.configForms.get("dsh-search-tools");
			const web = ctx.configForms.get("web");
			ctx.effect(() => ctx.configForms.whileServed(["dsh-search-tools"], () => ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "search-tools",
				order: 16,
				label: () => t("nav"),
				locale: NS
			}, () => (0, react.createElement)(SettingsPage, {
				form,
				web,
				t,
				locale: ctx.locale,
				credentials: ctx.remote.credentials
			})))), "dsh-search-tools: settings page");
			ctx.slots.inject("plugins.bundle.activation", () => ctx.slots.register({
				name: "plugins.bundle.activation",
				key: "dsh-search-tools",
				locale: NS
			}, ActivationHint));
			ctx.slots.inject("plugins.detail.section", () => ctx.slots.register({
				name: "plugins.detail.section",
				id: "search-tools-takeover",
				locale: NS
			}, (props) => (0, react.createElement)(TakeoverWarning, {
				...props,
				form,
				web
			})));
			ctx.slots.inject("tool.call.toolview", () => ctx.slots.register({
				name: "tool.call.toolview",
				key: "web_research",
				locale: NS
			}, ResearchCard));
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		exports.name = name;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map