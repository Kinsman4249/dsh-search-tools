/** Run an async map with a fixed concurrency ceiling. */
export declare function mapLimit<T, R>(items: readonly T[], limit: number, run: (item: T, index: number) => Promise<R>): Promise<R[]>;
/** Clip a string to a maximum length, reporting whether it was cut. */
export declare function clip(value: string, max: number): {
    text: string;
    truncated: boolean;
};
//# sourceMappingURL=limit.d.ts.map