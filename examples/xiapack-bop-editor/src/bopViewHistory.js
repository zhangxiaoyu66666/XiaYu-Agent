export function createBopViewHistory(state, view) {
  let navigation = 0
  return {
    navigate() { navigation++ },
    navigationRevision: () => navigation,
    capture: () => ({ objectKey: state.bops[state.activeBopIndex]?.objectKey, selection: state.selection, mode: state.mode,
      viewport: view.captureViewport?.() ?? [] }),
    matches: (current, expected) => current.objectKey === expected.objectKey && current.selection === expected.selection
      && current.mode === expected.mode && current.viewport.every((value, index) => value === expected.viewport[index]),
  }
}
