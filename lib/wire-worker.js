import { parentPort } from "node:worker_threads";
//#region src/fetch/adapters/wire-http/worker-handler.ts
var WireWorkerFailureError = class extends Error {
	code;
	constructor(code, message, options) {
		super(message, options);
		this.code = code;
		this.name = "WireWorkerFailureError";
	}
};
async function runWireRequest(request, deps = {}) {
	let client;
	try {
		client = new (await ((deps.loadImpit ?? loadImpit)())).Impit({
			browser: request.profile,
			proxyUrl: request.proxyUrl,
			timeout: request.timeoutMs,
			followRedirects: true,
			maxRedirects: request.maxRedirects,
			http3: false,
			ignoreTlsErrors: false,
			vanillaFallback: false
		});
	} catch (error) {
		throw new WireWorkerFailureError("WIRE_RUNTIME_UNAVAILABLE", `wire-http native runtime is unavailable: ${messageOf(error)}`, { cause: error });
	}
	const headers = {};
	if (request.locale.length > 0) headers["accept-language"] = request.locale;
	try {
		const response = await client.fetch(request.url, {
			method: "GET",
			headers,
			redirect: "follow"
		});
		const body = await readBounded(response, request.maxResponseBytes);
		return {
			url: response.url,
			status: response.status,
			headers: headersOf(response.headers),
			body
		};
	} catch (error) {
		if (error instanceof WireWorkerFailureError) throw error;
		throw classify(error);
	}
}
async function loadImpit() {
	return await import("impit");
}
async function readBounded(response, maxBytes) {
	const declared = Number(response.headers.get("content-length") ?? NaN);
	if (Number.isFinite(declared) && declared > maxBytes) {
		await response.body?.cancel().catch(() => {});
		throw new WireWorkerFailureError("WIRE_RESPONSE_TOO_LARGE", `response exceeds ${maxBytes} bytes`);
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
				await reader.cancel();
				throw new WireWorkerFailureError("WIRE_RESPONSE_TOO_LARGE", `response exceeds ${maxBytes} bytes`);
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
	const name = error instanceof Error ? error.name : "";
	const status = typeof error === "object" && error !== null && "status" in error ? Number(error.status) : void 0;
	if (name.includes("Timeout")) return new WireWorkerFailureError("WIRE_TIMEOUT", `wire-http timed out: ${messageOf(error)}`, { cause: error });
	if (name === "TooManyRedirects") return new WireWorkerFailureError("WIRE_REDIRECT_BLOCKED", "wire-http redirect limit exceeded", { cause: error });
	if (name === "ProxyTunnelError" && status === 403) return new WireWorkerFailureError("WIRE_REDIRECT_BLOCKED", "wire-http redirect target was blocked", { cause: error });
	if (name === "InvalidURL" || name === "UnsupportedProtocol") return new WireWorkerFailureError("WIRE_INVALID_TARGET", messageOf(error), { cause: error });
	return new WireWorkerFailureError("WIRE_NETWORK", `wire-http request failed: ${messageOf(error)}`, { cause: error });
}
function messageOf(error) {
	return error instanceof Error ? error.message : String(error);
}
/** Convert a thrown value into the structured worker failure shape. */
function failureOf(error) {
	if (error instanceof WireWorkerFailureError) return {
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
		code: "WIRE_NETWORK",
		message: messageOf(error)
	};
}
//#endregion
//#region src/fetch/adapters/wire-http/worker.ts
/** One-request worker entry. The transport terminates this thread after each reply. */
const port = parentPort;
if (port !== null) port.on("message", (request) => {
	runWireRequest(request).then((result) => ({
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

//# sourceMappingURL=wire-worker.js.map