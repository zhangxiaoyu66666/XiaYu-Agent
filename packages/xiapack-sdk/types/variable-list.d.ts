export function rangeWithFocusedItem(range: any, focusedIndex?: number): number[];
export function orderAroundFocus(parent: any, nodes: any, focused: any): void;
export function mountVariableHeightList({ list, container, items, keyFor, createRow, updateRow, bindRow, bindRows, rowSelector, keyFromRow, getMargin, removeRow, canRender, measureElement, estimateSize, gap, overscan, onRender, sharedViewport, keepFocusNeighbors, extent, pinnedIndexes, startTrace, }: {
    list: any;
    container: any;
    items: any;
    keyFor: any;
    createRow: any;
    updateRow: any;
    bindRow: any;
    bindRows: any;
    rowSelector: any;
    keyFromRow: any;
    getMargin?: (() => any) | undefined;
    removeRow: any;
    canRender?: (() => boolean) | undefined;
    measureElement: any;
    estimateSize?: (() => number) | undefined;
    gap?: number | undefined;
    overscan?: number | undefined;
    onRender?: (() => void) | undefined;
    sharedViewport?: boolean | undefined;
    keepFocusNeighbors?: boolean | undefined;
    extent?: any;
    pinnedIndexes: any;
    startTrace: any;
}): {
    reveal: (key: any, { align, offset }?: {
        align?: string | undefined;
        offset?: number | undefined;
    }) => boolean;
    render: () => void;
    schedule: () => void;
    measureRow(row: any): void;
    changeViewport(next: any): void;
    refreshRange(): void;
    resize(nextGap: any): void;
    updateItems(nextItems: any, { changed }?: {
        changed?: never[] | undefined;
    }): void;
    setVisible(visible: any, { release }?: {
        release?: boolean | undefined;
    }): void;
    dispose(): void;
};
