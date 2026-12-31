// View bookmarks annotate accepted native transactions. They contain no
// document contents and can never choose which transaction to restore.
export function createDocumentViewHistory({ limit = 32 } = {}) {
  const bookmarks = new Map()
  let sessionId
  const keyFor = (identity, channel) => JSON.stringify([channel, identity.transactionId])

  function find(identity, target, channel = 'default') {
    if (!identity?.transactionId || identity.sessionId !== sessionId) return
    const bookmark = bookmarks.get(keyFor(identity, channel))
    if (bookmark && !bookmark.ambiguous && bookmark.target.deref() === target) return bookmark
  }

  function refreshEndpoint(identity, target, bookmark, endpoint, value, channel) {
    if (bookmark && find(identity, target, channel) === bookmark) bookmark[endpoint] = value
  }

  return {
    record(identity, change, channel = 'default') {
      if (!identity?.transactionId || !identity.sessionId || !change?.target) return
      if (sessionId !== identity.sessionId) {
        bookmarks.clear()
        sessionId = identity.sessionId
      }
      const key = keyFor(identity, channel), previous = bookmarks.get(key)
      const target = new WeakRef(change.target)
      const continuous = previous && !previous.ambiguous && previous.target.deref() === change.target
        && previous.viewKey === change.viewKey && change.continues?.(previous) !== false
      const before = continuous ? previous.before : change.before
      bookmarks.delete(key)
      bookmarks.set(key, previous && !continuous
        ? { target, ambiguous: true } : { target, before, after: change.after, viewKey: change.viewKey })
      if (bookmarks.size > limit) bookmarks.delete(bookmarks.keys().next().value)
    },
    find,
    refreshBefore(identity, target, bookmark, before, channel = 'default') {
      refreshEndpoint(identity, target, bookmark, 'before', before, channel)
    },
    refreshAfter(identity, target, bookmark, after, channel = 'default') {
      refreshEndpoint(identity, target, bookmark, 'after', after, channel)
    },
    restore(identity, target, matches, channel = 'default') {
      const direction = identity?.historyAction
      if (direction !== 'undo' && direction !== 'redo') return
      const bookmark = find(identity, target, channel)
      if (!bookmark) return
      const [from, to] = direction === 'undo' ? [bookmark.after, bookmark.before] : [bookmark.before, bookmark.after]
      if (matches(from, to, bookmark)) return to
    },
  }
}
