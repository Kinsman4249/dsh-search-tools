import { parentPort } from "node:worker_threads";
//#region src/search/adapters/local-direct/worker-handler.ts
var LocalDirectWorkerFailureError = class extends Error {
	code;
	constructor(code, message, options) {
		super(message, options);
		this.code = code;
		this.name = "LocalDirectWorkerFailureError";
	}
};
async function runLocalDirectRequest(request, deps = {}) {
	let client;
	try {
		client = new (await ((deps.loadImpit ?? loadImpit)())).Impit({
			browser: request.profile,
			...request.proxyUrl.length === 0 ? {} : { proxyUrl: request.proxyUrl },
			timeout: request.timeoutMs,
			followRedirects: false,
			maxRedirects: 0,
			http3: false,
			ignoreTlsErrors: false,
			vanillaFallback: false
		});
	} catch (error) {
		throw new LocalDirectWorkerFailureError("LOCAL_DIRECT_RUNTIME_UNAVAILABLE", `local-direct native runtime is unavailable: ${messageOf(error)}`, { cause: error });
	}
	const headers = { accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8" };
	if (request.locale.length > 0) headers["accept-language"] = request.locale;
	return { targets: await Promise.all(request.targets.map((target) => fetchOne(client, target, headers, request.timeoutMs, request.maxResponseBytes))) };
}
async function fetchOne(client, target, headers, timeoutMs, maxResponseBytes) {
	try {
		const response = await client.fetch(target.url, {
			method: "GET",
			headers,
			redirect: "manual",
			timeout: timeoutMs
		});
		const body = await readBounded(response, maxResponseBytes);
		return {
			engine: target.engine,
			ok: true,
			status: response.status,
			url: response.url,
			headers: headersOf(response.headers),
			body
		};
	} catch (error) {
		const failure = classify(error);
		return {
			engine: target.engine,
			ok: false,
			code: failure.code,
			message: failure.message
		};
	}
}
async function loadImpit() {
	return await import("impit");
}
async function readBounded(response, maxBytes) {
	const declared = Number(response.headers.get("content-length") ?? NaN);
	if (Number.isFinite(declared) && declared > maxBytes) {
		await response.body?.cancel().catch(() => {});
		throw new LocalDirectWorkerFailureError("LOCAL_DIRECT_RESPONSE_TOO_LARGE", `response exceeds ${maxBytes} bytes`);
	}
	if (response.body === null) return /* @__PURE__ */ new Uint8Array(0);
	const reader = response.body.getReader();
	const chunks = [];
	let total = 0;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			total += value.byteLength;
			if (total > maxBytes) {
				await reader.cancel().catch(() => {});
				throw new LocalDirectWorkerFailureError("LOCAL_DIRECT_RESPONSE_TOO_LARGE", `response exceeds ${maxBytes} bytes`);
			}
			chunks.push(value);
		}
	} finally {
		reader.releaseLock();
	}
	const bytes = new Uint8Array(total);
	let offset = 0;
	for (const chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return bytes;
}
function headersOf(headers) {
	const result = {};
	for (const [key, value] of headers) result[key.toLowerCase()] = value;
	return result;
}
function classify(error) {
	if (error instanceof LocalDirectWorkerFailureError) return error;
	const name = error instanceof Error ? error.name : "";
	if (name.includes("Timeout")) return new LocalDirectWorkerFailureError("LOCAL_DIRECT_TIMEOUT", `engine request timed out: ${messageOf(error)}`, { cause: error });
	if (name === "InvalidURL" || name === "UnsupportedProtocol") return new LocalDirectWorkerFailureError("LOCAL_DIRECT_INVALID_TARGET", messageOf(error), { cause: error });
	return new LocalDirectWorkerFailureError("LOCAL_DIRECT_NETWORK", `engine request failed: ${messageOf(error)}`, { cause: error });
}
function failureOf(error) {
	if (error instanceof LocalDirectWorkerFailureError) return {
		code: error.code,
		message: error.message
	};
	if (typeof error === "object" && error !== null && "code" in error && typeof error.code === "string") {
		const value = error;
		return {
			code: value.code,
			message: typeof value.message === "string" ? value.message : value.code
		};
	}
	return {
		code: "LOCAL_DIRECT_RUNTIME_UNAVAILABLE",
		message: messageOf(error)
	};
}
function messageOf(error) {
	return error instanceof Error ? error.message : String(error);
}
//#endregion
//#region src/search/adapters/local-direct/worker.ts
/** One-shot worker entry for local-direct searches. */
const port = parentPort;
if (port !== null) port.on("message", (request) => {
	runLocalDirectRequest(request).then((result) => ({
		ok: true,
		result
	}), (error) => ({
		ok: false,
		error: failureOf(error)
	})).then((reply) => {
		port.postMessage(reply);
	});
});
//#endregion
export {};

//# sourceMappingURL=local-direct-worker.js.map