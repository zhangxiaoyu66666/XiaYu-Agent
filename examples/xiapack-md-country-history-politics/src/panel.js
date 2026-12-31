import { syncProgressLabel } from '@xiadev/extension-sdk/ui-controls'
import { applyLocalisationPresentation } from '@xiadev/extension-sdk/localisation-inline'
import { localizer } from './i18n.js'
import { countryFromFile, PARTIES, partyTitleRule } from './party-schema.js'
import { counterparts, displayPercent, supportCandidates, transferAmounts } from './history.js'
import { projectWriteLocale, titleEntry, titleForInput } from './localisation.js'

export function mountPartyPanel(doc, bridge, context, controls) {
  const { options, value: selection, text, setText } = controls
  const get = key => doc.getElementById('md-' + key)
  const date = get('date')
  const party = get('party')
  const donor = get('donor')
  const support = get('support')
  const locale = get('locale')
  const name = get('party-name')
  const nameHost = doc.createElement('div')
  name.before(nameHost)
  nameHost.append(name)
  const supportButton = get('review-support')
  const nameButton = get('review-name')
  const transfer = get('transfer')
  const reload = get('reload')

  let t = localizer('en-US')
  let file
  let tag
  let model
  let names
  let nameFailure = null
  let nameBinding = null
  let nameComposing = false
  let waiting = false
  let stopped = false
  let namesRequest = 0
  let historyRequest = 0
  let releaseHistory
  let languageRequest = 0
  let languagePending = false
  let writeLocale = ''
  const nameDrafts = new Map()

  const selectedDate = () => model?.dates.find(entry => entry.date === selection(date))
  const selectedParty = () => selection(party) ? selectedDate()?.seeds.get(Number(selection(party))) : null
  const nameDraftKey = (language, key) => JSON.stringify([language, key])

  function status(key, state) {
    const node = get('status')
    syncProgressLabel(node, key ? t(key) : '', state === 'loading' || state === 'reviewing')
    node.dataset.state = state
    reload.hidden = !['error', 'cancelled'].includes(state)
  }

  function currentTitle(slot) {
    const { key } = partyTitleRule(tag, slot)
    return key && names ? titleEntry(names, key, writeLocale) : null
  }

  function titlePresentation(slot) {
    const key = partyTitleRule(tag, slot).key
    return names?.presentations?.find(item => item.key === key) ?? null
  }

  function shownTitle(slot) {
    const key = partyTitleRule(tag, slot).key
    return names?.values?.find(item => item.key === key)
  }

  function label(slot) {
    const entry = shownTitle(slot)
    try { if (entry) return titleForInput(entry) } catch { /* The label may contain complex game markup. */ }
    return titlePresentation(slot)?.key || PARTIES[slot].key
  }

  function decorateOptions(control) {
    for (const option of control.querySelectorAll('fluent-option')) {
      applyLocalisationPresentation(option, titlePresentation(Number(option.value || option.getAttribute('value'))))
    }
    applyLocalisationPresentation(control, titlePresentation(Number(selection(control))))
  }

  function renderStatusOfTransfer(reportInvalid = false) {
    let message = ''
    delete transfer.dataset.invalid
    const donorSlot = selection(donor)
    supportButton.disabled = waiting || !donorSlot
    if (donorSlot && !waiting) {
      try {
        const change = transferAmounts(selectedDate(), Number(selection(party)), Number(donorSlot), text(support))
        supportButton.disabled = change.newUnits === change.target.units
        message = t('counterpart', {
          party: label(change.donor.slot), before: displayPercent(change.donor.units),
          after: displayPercent(change.donorUnits),
        })
      } catch (error) {
        if (reportInvalid) {
          const target = selectedParty()
          const peer = selectedDate().seeds.get(Number(donorSlot))
          transfer.dataset.invalid = 'true'
          message = t(error.message, { max: displayPercent(peer.units + target.units) })
        }
        supportButton.disabled = true
      }
    }
    transfer.textContent = message
  }

  function renderSupport(preserveInput = false) {
    const entry = selectedDate()
    const target = selectedParty()
    const choices = counterparts(entry, target)
    options(donor, choices.map(seed => ({ value: seed.slot, label: label(seed.slot) })), selection(donor))
    decorateOptions(donor)
    donor.disabled = waiting || !choices.length
    support.disabled = donor.disabled
    if (!preserveInput) setText(support, target ? displayPercent(target.units) : '')
    get('current-support').textContent = target ? t('current', { amount: displayPercent(target.units) }) : ''
    get('support-hint').textContent = t(entry?.reason || (choices.length ? 'normalization' : 'noCounterpart'))
    renderStatusOfTransfer(preserveInput)
  }

  function renderName() {
    const target = selectedParty()
    const rule = target ? partyTitleRule(tag, target.slot) : { reason: 'unknownTitle' }
    get('name-form').hidden = true
    nameBinding = null
    let title
    let reason = !writeLocale ? 'noWriteLocale' : rule.reason
    if (!reason) {
      if (nameFailure) reason = 'namesUnavailable'
      else if (!names) reason = 'loading'
      else title = currentTitle(target.slot)
    }
    applyLocalisationPresentation(name, null)
    if (!reason) {
      try {
        const language = writeLocale
        const key = nameDraftKey(language, rule.key)
        const fallback = !title && shownTitle(target.slot)
        let baseline = title ? titleForInput(title) : ''
        if (fallback) {
          try { baseline = titleForInput(fallback) } catch { /* Complex fallback is a label only. */ }
        }
        const presentation = titlePresentation(target.slot)
        nameBinding = { title, titleKey: rule.key, language, key, baseline, presentation }
        const value = nameDrafts.get(key) ?? baseline
        if (text(name) !== value) setText(name, value)
        name.disabled = waiting || languagePending
        get('name-form').hidden = false
        if (value === baseline) applyLocalisationPresentation(name, presentation, { fieldHost: nameHost })
        else if (presentation) applyLocalisationPresentation(name, { ...presentation, status: 'exact', badge: '', tooltip: '', resolvedLocale: language }, { fieldHost: nameHost })
      } catch (error) {
        nameBinding = null
        reason = error.message
      }
    }
    if (reason) {
      name.disabled = true
      if (text(name)) setText(name, '')
    }
    syncNameButton()
    syncProgressLabel(get('name-hint'), reason ? t(reason) : t('gameKey', { key: rule.key }),
      reason === 'loading' && get('status').dataset.state !== 'loading')
  }

  function renderParty(preserveSupport = false) {
    const entry = selectedDate()
    const seeds = entry ? supportCandidates(entry) : []
    options(party, seeds.map(seed => ({ value: seed.slot, label: label(seed.slot) })), selection(party))
    decorateOptions(party)
    date.disabled = waiting
    party.disabled = waiting || !seeds.length
    renderSupport(preserveSupport)
    renderName()
  }

  async function loadNames({ declare = true } = {}) {
    const request = ++namesRequest
    const selectedLocale = writeLocale
    const keys = Array.from(new Set(model.dates.flatMap(entry =>
      supportCandidates(entry).map(seed => partyTitleRule(tag, seed.slot).key).filter(Boolean))))
    names = null
    nameFailure = null
    renderName()
    try {
      const response = selectedLocale && keys.length ? await bridge.resolveTitles(selectedLocale, keys, { declare }) : { values: [] }
      if (stopped || request !== namesRequest || selectedLocale !== writeLocale) return
      names = response
    } catch (error) {
      if (stopped || request !== namesRequest || selectedLocale !== writeLocale) return
      nameFailure = error
    }
    renderParty(true)
  }

  function displayWriteLocale(value) {
    writeLocale = value
    locale.dataset.locale = value
    locale.textContent = t(value === 'l_english' ? 'english' : value === 'l_simp_chinese' ? 'simplified' : 'localeUnavailable')
  }

  async function refreshProjectLanguage() {
    const request = ++languageRequest
    languagePending = true
    name.disabled = true
    syncNameButton()
    const current = await bridge.readWriteLocale().catch(() => '')
    if (stopped || request !== languageRequest) return
    languagePending = false
    if (writeLocale !== current) {
      displayWriteLocale(current)
      if (model?.dates.length) await loadNames()
      return
    }
    name.disabled = waiting || !nameBinding
    syncNameButton()
  }

  async function refresh({ reloadNames = false, declare = true } = {}) {
    const request = ++historyRequest
    const updated = await bridge.readHistory(file, { declare })
    if (stopped || request !== historyRequest) return
    model = updated
    void bridge.reportHistory(updated, t).catch(error => {
      if (error?.message !== 'XIAPACK_VALIDATOR_DOCUMENT_STALE') console.warn('md.history.diagnostics', error?.message)
    })
    get('editor').hidden = !updated.dates.length
    if (!updated.dates.length) return status('empty', 'empty')
    options(date, updated.dates.map(entry => ({ value: entry.date, label: entry.date })), selection(date))
    renderParty()
    if (reloadNames || !names) await loadNames({ declare })
  }

  async function runChange(run, onCommitted, pending = 'reviewing') {
    if (waiting) return
    waiting = true
    date.disabled = party.disabled = donor.disabled = support.disabled = name.disabled = true
    supportButton.disabled = nameButton.disabled = true
    status(pending, 'reviewing')
    try {
      const reply = await run()
      if (stopped) return
      if (reply?.committed) {
        onCommitted?.()
        await refresh({ reloadNames: true })
        if (!stopped) status('committed', 'committed')
      } else if (reply?.cancelled) {
        status('cancelled', 'cancelled')
      } else if (reply?.staged) {
        onCommitted?.()
        await refresh({ reloadNames: Boolean(onCommitted) })
        if (!stopped) status(onCommitted ? 'nameStaged' : 'supportStaged', 'staged')
      } else {
        status('notCommitted', 'error')
      }
    } catch (error) {
      if (!stopped) {
        if (['noWriteLocale', 'writeLocaleChanged'].includes(error.message)) await refreshProjectLanguage()
        status(error.message, 'error')
      }
    } finally {
      waiting = false
      if (!stopped) {
        date.disabled = party.disabled = false
        name.disabled = languagePending || !nameBinding
        renderSupport(true)
        syncNameButton()
      }
    }
  }

  function syncNameButton() {
    const candidate = text(name).trim()
    nameButton.disabled = waiting || languagePending || nameComposing || !nameBinding || !candidate || candidate === nameBinding.baseline
  }

  date.addEventListener('change', () => renderParty())
  party.addEventListener('change', () => {
    decorateOptions(party)
    renderSupport()
    renderName()
  })
  donor.addEventListener('change', () => { decorateOptions(donor); renderStatusOfTransfer(true) })
  support.addEventListener('input', () => renderStatusOfTransfer(true))
  const releaseLanguage = bridge.onProjectLanguageChanged(() => { void refreshProjectLanguage() })
  function recordNameInput(event) {
    if (nameBinding && !name.disabled && !nameComposing && !event?.isComposing) {
      const binding = nameBinding
      const { key, baseline, presentation } = binding
      const value = text(name)
      if (value === baseline) nameDrafts.delete(key)
      else nameDrafts.set(key, value)
      if (presentation) queueMicrotask(() => {
        if (stopped || nameBinding !== binding || nameComposing || text(name) !== value) return
        const state = value === baseline ? presentation : { ...presentation, status: 'exact', resolvedLocale: binding.language, badge: '', tooltip: '' }
        applyLocalisationPresentation(name, state, { fieldHost: nameHost })
      })
    }
    syncNameButton()
  }
  name.addEventListener('compositionstart', () => { nameComposing = true; syncNameButton() })
  name.addEventListener('compositionend', () => { nameComposing = false; recordNameInput() })
  name.addEventListener('input', recordNameInput)
  reload.addEventListener('click', async () => {
    if (!file || waiting) return
    status('loading', 'loading')
    try {
      const current = await context()
      if (stopped) return
      connectHistory(current.documentDraft)
      await refreshProjectLanguage()
      await refresh({ reloadNames: true })
      if (!stopped && model.dates.length && get('status').dataset.state === 'loading') status('', 'ready')
    } catch {
      if (!stopped) status('unreadable', 'error')
    }
  })
  function reviewSupport() {
    if (!supportButton.disabled) void runChange(() => bridge.applySupport(
      model.snapshot, selectedDate(), Number(selection(party)), Number(selection(donor)), text(support),
    ), undefined, 'applyingSupport')
  }

  function reviewName() {
    if (nameButton.disabled) return
    const { language, title, titleKey, key } = nameBinding
    const value = text(name)
    void runChange(() => bridge.proposeName(language, titleKey, title, value), () => {
      if (nameDrafts.get(key) === value) nameDrafts.delete(key)
    }, 'applyingName')
  }

  function reviewOnEnter(input, action) {
    input.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.repeat || event.isComposing || event.keyCode === 229) return
      event.preventDefault()
      action()
    })
  }

  async function flushActiveInputs() {
    if (waiting || nameComposing || languagePending) return false
    const title = nameBinding, titleValue = title && text(name)
    const pendingName = title && titleValue !== title.baseline
    const partyEntry = selectedParty()
    const pendingSupport = partyEntry && !support.disabled && text(support) !== displayPercent(partyEntry.units)
    if ((pendingSupport && supportButton.disabled) || (pendingName && nameButton.disabled)) return false
    try {
      if (pendingSupport) {
        await bridge.applySupport(model.snapshot, selectedDate(), Number(selection(party)), Number(selection(donor)), text(support))
      }
      if (pendingName) {
        const reply = await bridge.proposeName(title.language, title.titleKey, title.title, titleValue)
        if (reply?.staged !== true) return false
        if (nameDrafts.get(title.key) === titleValue) nameDrafts.delete(title.key)
      }
      if (pendingSupport || pendingName) void refresh({ reloadNames: Boolean(pendingName) }).catch(() => {
        if (!stopped) status('unreadable', 'error')
      })
      return true
    } catch { return false }
  }

  async function resetActiveInputs() {
    if (nameBinding) nameDrafts.delete(nameBinding.key)
    renderSupport()
    renderName()
    await refresh({ reloadNames: true, declare: false })
  }

  supportButton.addEventListener('click', reviewSupport)
  nameButton.addEventListener('click', reviewName)
  reviewOnEnter(support, reviewSupport)
  reviewOnEnter(name, reviewName)

  function connectHistory(document) {
    releaseHistory?.()
    releaseHistory = bridge.bindHistory(document, ({ localisation } = {}) => {
      void refresh({ reloadNames: localisation }).then(() => {
        if (!stopped && !waiting && model?.dates.length) status('', 'ready')
      }).catch(() => { if (!stopped) status('unreadable', 'error') })
    }, () => { if (!stopped) status('staleHistory', 'error') }, { flush: flushActiveInputs, reset: resetActiveInputs })
  }

  async function start() {
    try {
      const current = await context()
      if (stopped) return
      t = localizer(current.language)
      doc.documentElement.lang = current.language || 'en-US'
      doc.querySelectorAll('[data-message]').forEach(element => {
        element.textContent = t(element.dataset.message)
      })
      file = current.file
      tag = countryFromFile(file)
      if (!tag) throw new Error('unreadable')
      connectHistory(current.documentDraft)
      if (!languageRequest) displayWriteLocale(projectWriteLocale(current.projectLanguage))
      status('loading', 'loading')
      await refresh()
      if (!stopped && model.dates.length && get('status').dataset.state === 'loading') status('', 'ready')
    } catch (error) {
      if (!stopped) get('status').dataset.errorCode = String(error?.message || error).slice(0, 160)
      if (!stopped) status('unreadable', 'error')
    }
  }

  void start()
  return () => {
    stopped = true
    releaseLanguage()
    releaseHistory?.()
  }
}
