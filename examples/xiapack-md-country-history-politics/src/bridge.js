import { historyDates, supportDiagnostics, supportSourceEdits } from './history.js'
import { overridePath, projectWriteLocale, proposeNameValue, titleEntry } from './localisation.js'

export function createPartyBridge(client) {
  let binding
  let accepted
  const declared = new Set()

  async function declareKeys(keys) {
    if (!binding) return
    const view = binding
    const pending = keys.filter(key => !declared.has(JSON.stringify(key)))
    if (!pending.length) return
    for (let offset = 0; offset < pending.length && view === binding; offset += 256) {
      const batch = pending.slice(offset, offset + 256)
      await view.declareKeys(batch)
      if (view === binding) for (const key of batch) declared.add(JSON.stringify(key))
    }
  }

  async function resolveTitles(locale, keys, { exact = false, declare = true } = {}) {
    if (!exact && declare) await declareKeys(keys.map(key => ({ file: overridePath(locale), locale, key })))
    return client.hoi4.localisation.readDisplay({ locale, keys, ...(exact ? { exact: true } : { includePresentation: true }) })
  }

  async function readHistory(file, { declare = true } = {}) {
    const snapshot = await client.project.readText(file, { scope: 'effective' })
    const ast = Array.isArray(snapshot.ast)
      ? snapshot.ast : (await client.project.parseDocument(file, snapshot.content)).ast
    const dates = historyDates(ast)
    if (declare && binding && snapshot.document?.documentId === accepted?.documentId) {
      await declareKeys(dates.filter(date => !date.reason).map(date => ({ documentId: accepted.documentId,
        objectKind: 'country-history-date', objectKey: binding.objectKey('country-history-date', { id: date.date, sourceOccurrence: date.ordinal }) })))
    }
    return { snapshot, dates }
  }

  function bindHistory(document, onHistoryChanged, onError, { flush = () => true, reset = () => onHistoryChanged() } = {}) {
    binding?.dispose()
    declared.clear()
    const attached = client.editor.bindDocument({
      document,
      onChanged(event) {
        if (!event.sourceAlreadyApplied) onHistoryChanged({ localisation: Boolean(event.localisationEntries?.length) })
      },
      onState(state) { accepted = state },
      onFlush: flush,
      onReset: reset,
      onError,
    })
    binding = attached
    return () => { attached.dispose(); if (binding === attached) binding = null }
  }

  async function applySupport(snapshot, entry, slot, counterpart, raw) {
    if (!binding || !snapshot.document || accepted?.documentId !== snapshot.document.documentId
      || accepted?.revision !== snapshot.document.revision) throw Error('staleHistory')
    const edits = supportSourceEdits(snapshot.content, entry, slot, counterpart, raw)
    await declareKeys([{ documentId: accepted.documentId, objectKind: 'country-history-date',
      objectKey: binding.objectKey('country-history-date', { id: entry.date, sourceOccurrence: entry.ordinal }) }])
    await binding.update({ coordinateSystem: 'utf16', edits })
    return { staged: true }
  }

  async function reportHistory({ snapshot, dates }, translate) {
    if (!snapshot.document) return
    const { documentId, revision } = snapshot.document
    return client.call('validator.report', { validatorId: 'dev.example.md-country-history-politics.support', file: snapshot.file, documentId, revision,
      diagnostics: supportDiagnostics(snapshot.content, dates, translate) })
  }

  async function readWriteLocale() {
    return projectWriteLocale(await client.projectLanguage.current())
  }

  async function requireWriteLocale(locale) {
    const current = await readWriteLocale()
    if (!current) throw new Error('noWriteLocale')
    if (current !== locale) throw new Error('writeLocaleChanged')
  }

  async function proposeName(locale, key, original, raw) {
    await requireWriteLocale(locale)
    const file = overridePath(locale)
    const titles = await resolveTitles(locale, [key], { exact: true })
    const current = titleEntry(titles, key, locale)
    if (Boolean(current) !== Boolean(original) || current?.value !== original?.value || current?.path !== original?.path) throw new Error('staleTitle')
    const value = proposeNameValue(locale, current, raw, key)
    await requireWriteLocale(locale)
    await declareKeys([{ file, locale, key }])
    return client.hoi4.localisation.stageBatch({ entries: [{ file, locale, key, value }] })
  }

  return {
    readHistory, resolveTitles, bindHistory, applySupport, reportHistory, proposeName, readWriteLocale,
    onProjectLanguageChanged: listener => client.projectLanguage.onDidChange(listener),
  }
}
