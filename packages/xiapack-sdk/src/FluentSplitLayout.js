// A hidden sidebar must leave no track behind in either orientation. Flex
// distributes the remaining space among the visible children automatically.
export function installSplitLayout(document) {
  if (document.head.querySelector('style[data-xiapack-split-layout]')) return
  const style = document.createElement('style')
  style.dataset.xiapackSplitLayout = ''
  style.textContent = `
[data-xiapack-split]:not([hidden]) { display: flex; min-inline-size: 0; min-block-size: 0; }
[data-xiapack-split] > * { min-inline-size: 0; min-block-size: 0; flex: 1 1 0; }
[data-xiapack-split] > [data-xiapack-sidebar] { flex: 0 0 min(40%, var(--xiapack-sidebar-width, 16rem)); }
[data-xiapack-split] > [hidden] { display: none; }
@media (max-width: 620px) {
  [data-xiapack-split] { flex-direction: column; }
  [data-xiapack-split] > [data-xiapack-sidebar] { flex-basis: min(40%, var(--xiapack-sidebar-height, 10rem)); }
}
`
  document.head.append(style)
}
