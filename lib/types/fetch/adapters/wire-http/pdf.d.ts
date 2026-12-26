/** Lazy PDF text extraction. Host-only; never imported by the client bundle. */
export interface PdfExtraction {
    text: string;
    pagesRead: number;
    totalPages: number;
    truncated: boolean;
}
/** Extract text from the first `maxPages` pages; no OCR and no rendering. */
export declare function extractPdfText(bytes: Uint8Array, maxPages: number, maxChars: number, signal?: AbortSignal): Promise<PdfExtraction>;
//# sourceMappingURL=pdf.d.ts.map