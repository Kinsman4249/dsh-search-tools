/**
 * Loopback egress guard for wire-http.
 *
 * Impit performs the browser TLS/HTTP2 handshake. This local HTTP proxy is the
 * only path to the network: for each CONNECT/HTTP target it resolves DNS,
 * requires every answer to be public, connects to one validated IP, and never
 * re-resolves the hostname. A redirect therefore hits the same guard again.
 */
import { type ClientRequestArgs } from 'node:http';
import { type Socket } from 'node:net';
import { type PublicAddressResolver } from '../../../shared/public-target.ts';
export interface EgressConnector {
    (address: string, port: number, family: 4 | 6): Socket;
}
export interface EgressGuardOptions {
    resolver?: PublicAddressResolver;
    /** Test seam; production connects to the validated IP with `net.connect`. */
    connector?: EgressConnector;
    /** Test seam for absolute-form HTTP requests; production uses Node's default socket. */
    createConnection?: ClientRequestArgs['createConnection'];
    maxHeaderBytes?: number;
    idleTimeoutMs?: number;
}
/** One request-scoped loopback HTTP proxy. */
export declare class EgressGuard {
    private server;
    private port;
    private readonly sockets;
    private readonly resolver;
    private readonly connector;
    private readonly createConnection;
    private readonly maxHeaderBytes;
    private readonly idleTimeoutMs;
    private closed;
    constructor(options?: EgressGuardOptions);
    /** Start on 127.0.0.1:0 and return the proxy URL. */
    start(): Promise<string>;
    proxyUrl(): string;
    close(): Promise<void>;
    private handleConnect;
    private connectAny;
    private handleHttp;
}
//# sourceMappingURL=egress-proxy.d.ts.map