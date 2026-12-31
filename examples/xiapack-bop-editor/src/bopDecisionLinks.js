import { planBopDecisionCreation } from './bopDecisionCreation.js'

export function createBopDecisionLinks({ api, rpc, state, view, loadLabels, flush }) {
  const unbound = { status: 'unbound', canCreate: Boolean(api?.create) }
  let selected = '', request = 0, reading = false, disposed = false

  function render(value) {
    state.decisionLinks = value
    view.renderDecisionLinks?.(state)
  }

  function refresh(force = false) {
    const bop = state.bops[state.activeBopIndex]
    const key = bop && state.mode === 'visual' && !state.sourceOutOfSync && JSON.stringify([state.current?.file, bop.sourcePath, bop.decisionCategory])
    if (!api || disposed || !force && key === selected) return
    selected = key
    if (!key || !bop.decisionCategory) {
      request++
      if (reading) void api.cancelCategory().catch(() => {})
      reading = false
      render(key ? unbound : null)
      return
    }
    void load(bop.decisionCategory, 0)
  }

  async function load(categoryId, cursor) {
    const id = ++request
    const previous = cursor ? state.decisionLinks : null
    const current = () => !disposed && id === request
    reading = true
    render({ ...previous, status: 'loading', categoryId })
    try {
      const result = await api.listCategory(categoryId, cursor)
      if (!current()) return
      reading = false
      render({ ...result, status: 'ready', categoryId, decisions: [...(previous?.decisions || []), ...result.decisions] })
      const keys = [result.registration?.titleKey, ...result.decisions.map(item => item.titleKey)].filter(Boolean)
      if (keys.length) await loadLabels(keys, current)
    } catch (error) {
      if (!current()) return
      console.warn('[bop] decision category', String(error?.message ?? error).split(':')[0])
      render({ ...previous, status: 'error', categoryId, retryCursor: cursor })
    } finally {
      if (current()) reading = false
    }
  }

  async function create() {
    if (!api?.create || state.decisionLinks?.status !== 'unbound') return
    const owner = selected
    render({ status: 'creating' })
    try {
      await flush()
      if (disposed || selected !== owner) return
      const bop = state.bops[state.activeBopIndex]
      const plan = await planBopDecisionCreation(rpc, bop, state.current)
      if (disposed || selected !== owner) return
      const result = await api.create(plan)
      if (disposed || selected !== owner) return
      if (result.created) await load(result.categoryId, 0)
      else render(unbound)
    } catch (error) {
      if (disposed || selected !== owner) return
      console.warn('[bop] new decision', String(error?.message ?? error).split(':')[0])
      render({ ...unbound, createFailed: true })
    }
  }

  function action(action, handle) {
    const value = state.decisionLinks
    if (action === 'create') return create()
    if (action === 'open') return api.navigate({ handle }).catch(error => {
      console.warn('[bop] decision navigation', String(error?.message ?? error).split(':')[0])
      refresh(true)
    })
    if (action === 'more' && value?.nextCursor != null) return load(value.categoryId, value.nextCursor)
    if (action === 'retry' && value?.categoryId) return load(value.categoryId, value.retryCursor || 0)
  }

  return { refresh, action, dispose() { disposed = true; request++; if (reading) void api.cancelCategory().catch(() => {}) } }
}
