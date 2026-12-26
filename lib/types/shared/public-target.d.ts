/**
 * Public-target parsing and address validation shared by the Jina Reader
 * guard and the local wire-http egress guard.
 *
 * This module is host-only: it imports Node's DNS resolver and must never be
 * imported by the browser settings bundle.
 */
import type { LookupAddress } from 'node:dns';
export type PublicAddressResolver = (hostname: string, options: {
    all: true;
    order: 'verbatim';
}) => Promise<LookupAddress[]>;
export interface PublicTargetCodes {
    invalid: string;
    blocked: string;
    unresolved: string;
    label: string;
}
export interface PublicTarget {
    url: URL;
    addresses: LookupAddress[];
}
export declare const MAX_TARGET_URL_LENGTH = 2048;
/**
 * Parse one absolute http(s) target. Credentials, non-http(s) schemes, and
 * over-long URLs are rejected before any DNS query.
 */
export declare function parseHttpTarget(raw: string, codes?: PublicTargetCodes, maxUrlLength?: number): URL;
/**
 * Resolve one hostname and require every answer to be public unicast. The
 * caller receives the validated addresses so it can pin the connection.
 */
export declare function resolvePublicHost(hostname: string, signal: AbortSignal, resolver?: PublicAddressResolver, codes?: PublicTargetCodes): Promise<LookupAddress[]>;
/** Parse and resolve one target, returning both the URL and its pinned addresses. */
export declare function resolvePublicTarget(raw: string, signal: AbortSignal, resolver?: PublicAddressResolver, codes?: PublicTargetCodes): Promise<PublicTarget>;
/** Public unicast check with IPv4-mapped, IPv4-compatible, and NAT64/transition handling. */
export declare function isPublicIpAddress(input: string): boolean;
export declare function stripIpv6Brackets(hostname: string): string;
//# sourceMappingURL=public-target.d.ts.map