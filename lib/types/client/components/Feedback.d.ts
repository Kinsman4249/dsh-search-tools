/** Small shared feedback surfaces for the settings page. */
export declare function StatusChip({ tone, loading, label, title }: {
    tone: 'neutral' | 'success' | 'warning';
    loading: boolean;
    label: string;
    title?: string | undefined;
}): React.ReactElement;
export declare function Notice({ tone, icon, title, children }: {
    tone: 'info' | 'warning' | 'error';
    icon: React.ReactNode;
    title?: string | undefined;
    children: React.ReactNode;
}): React.ReactElement;
//# sourceMappingURL=Feedback.d.ts.map