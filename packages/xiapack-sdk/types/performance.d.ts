export interface XiapackTaskContext { signal: AbortSignal }
export interface XiapackTaskQueueOptions {
  concurrency?: number
  maxPending?: number
  failureTtlMs?: number
  signal?: AbortSignal
}
export interface XiapackTaskQueue<Key = string> {
  run<Result>(key: Key, task: (context: XiapackTaskContext) => Result | Promise<Result>,
    options?: { signal?: AbortSignal }): Promise<Result>
  dispose(): void
}
export function createXiapackTaskQueue<Key = string>(options?: XiapackTaskQueueOptions): XiapackTaskQueue<Key>

export interface XiapackCursorPage<Item, Cursor> { items: readonly Item[]; nextCursor: Cursor | null }
export interface XiapackPagedTable<Query> {
  reset(query: Query): Promise<boolean>
  next(): Promise<boolean>
  previous(): Promise<boolean>
  readonly hasNext: boolean
  readonly hasPrevious: boolean
  readonly loading: boolean
  dispose(): void
}
export function createXiapackPagedTable<Query, Item, Cursor, Page extends XiapackCursorPage<Item, Cursor> = XiapackCursorPage<Item, Cursor>>(
  options: {
    loadPage(input: { query: Query; cursor: Cursor | null; signal: AbortSignal }): Page | Promise<Page>
    onPage(page: Page): void
    signal?: AbortSignal
    historyLimit?: number
  },
): XiapackPagedTable<Query>

/** A data:image/ URL allowed by the XIAPACK frame's content security policy. */
export type XiapackThumbnailSource = string
export interface XiapackThumbnailObserver<Key> {
  observe(image: HTMLImageElement, key: Key): () => void
  dispose(): void
}
export function createXiapackThumbnailObserver<Key = string>(options: {
  load(keys: readonly Key[], context: XiapackTaskContext): ReadonlyMap<Key, XiapackThumbnailSource> | Promise<ReadonlyMap<Key, XiapackThumbnailSource>>
  root?: Element | Document | null
  rootMargin?: string
  batchSize?: number
  onError?(error: unknown): void
  signal?: AbortSignal
  windowRef?: Window
}): XiapackThumbnailObserver<Key>

export interface XiapackVirtualViewportOptions {
  label?: string
  estimateSize?: number
  overscan?: number
  gap?: number
  signal?: AbortSignal
}
export interface XiapackVirtualRowContext extends XiapackTaskContext {
  row: HTMLElement
  key: string
  index: number
}
interface XiapackVirtualViewport<Item> {
  readonly element: HTMLElement
  update(items: readonly Item[]): void
  setVisible(visible: boolean): void
  dispose(): void
}
export interface XiapackVirtualList<Item> extends XiapackVirtualViewport<Item> {
  reveal(key: string | number, options?: { align?: 'auto' | 'start' | 'center' | 'end'; offset?: number }): boolean
  rowFor(key: string | number): HTMLElement | undefined
  refreshRange(): void
}
export interface XiapackVirtualListOptions<Item> extends XiapackVirtualViewportOptions {
  items?: readonly Item[]
  key(item: Item): string | number
  renderRow(item: Item, context: XiapackVirtualRowContext): HTMLElement
  updateRow?(content: Element, item: Item, context: XiapackVirtualRowContext): void
  configureRow?(item: Item, context: XiapackVirtualRowContext): void
  pinnedKey?(): string | number | undefined
  role?: string
  itemRole?: string
}
export function mountXiapackVirtualList<Item>(viewport: HTMLElement, options: XiapackVirtualListOptions<Item>): XiapackVirtualList<Item>

export interface XiapackVirtualTreeNode<Node> { children?: readonly Node[]; hasChildren?: boolean }
export interface XiapackVirtualTreeRowContext extends XiapackVirtualRowContext {
  level: number
  expandable: boolean
  expanded: boolean
}
export interface XiapackVirtualTree<Node> extends XiapackVirtualViewport<Node> {
  setExpanded(key: string | number, expanded: boolean): boolean
  focus(key: string | number): boolean
}
export function mountXiapackVirtualTree<Node extends XiapackVirtualTreeNode<Node>>(viewport: HTMLElement, options: XiapackVirtualViewportOptions & {
  items?: readonly Node[]
  key(node: Node): string | number
  expandedKeys?: readonly (string | number)[]
  renderRow(node: Node, context: XiapackVirtualTreeRowContext): HTMLElement
  updateRow?(content: Element, node: Node, context: XiapackVirtualTreeRowContext): void
  onExpandedChange?(key: string, expanded: boolean): void
}): XiapackVirtualTree<Node>
