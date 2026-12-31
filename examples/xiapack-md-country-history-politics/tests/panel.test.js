import { JSDOM } from 'jsdom'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { setImmediate } from 'node:timers/promises'
import { mountPartyPanel as mount } from '../src/panel.js'

const controls = {
  options(field, choices, current) {
    field.value = choices.some(choice => String(choice.value) === current) ? current : String(choices[0]?.value ?? '')
  },
  value: field => field.value,
  text: field => String(field.value ?? ''),
  setText: (field, value) => { field.value = value },
}

function mountPartyPanel(document, bridge, context) {
  return mount(document, { bindHistory() { return () => {} }, async reportHistory() {}, ...bridge }, context, controls)
}

const panelHtml = await readFile(new URL('../package/ui/index.html', import.meta.url), 'utf8')
function documentFixture() {
  const { window } = new JSDOM(panelHtml)
  const { document } = window
  for (const field of document.querySelectorAll('[id]')) {
    field.dispatch = (type, details = {}) => {
      const event = type === 'keydown' ? new window.KeyboardEvent(type, { bubbles: true, ...details })
        : new window.Event(type, { bubbles: true })
      field.dispatchEvent(event)
    }
  }
  return document
}

test('the native input boundary stages valid current inputs and retains an invalid input until reset', async () => {
  const locale = 'l_english', key = 'USA.conservatism', file = 'history/countries/USA - USA.txt'
  const document = documentFixture(), get = id => document.getElementById('md-' + id)
  const date = { date: '2000.1.1', ambiguousSlots: new Set(), seeds: new Map([
    [1, { slot: 1, units: 270 }], [2, { slot: 2, units: 320 }],
  ]) }
  let value = 'Original Party', boundary
  const staged = []
  const bridge = {
    bindHistory(_document, _changed, _error, inputBoundary) { boundary = inputBoundary; return () => {} },
    readHistory: async () => ({ snapshot: { file }, dates: [date] }),
    resolveTitles: async () => ({ values: [{ key, locale, value, path: 'titles_l_english.yml' }] }),
    onProjectLanguageChanged: () => () => {},
    async proposeName(language, titleKey, _title, raw) {
      staged.push({ language, titleKey, raw }); value = raw; return { staged: true }
    },
    async applySupport() { assert.fail('invalid support must not stage') },
  }
  const cleanup = mountPartyPanel(document, bridge, async () => ({ language: 'en-US', file,
    projectLanguage: { targetLocale: locale } }))
  try {
    await setImmediate()
    get('support').value = '101'
    get('support').dispatch('input')
    assert.equal(await boundary.flush(), false)
    assert.equal(get('support').value, '101')
    assert.deepEqual(staged, [])
    await boundary.reset()
    assert.equal(get('support').value, '27')
    get('party-name').value = 'Draft Party'
    get('party-name').dispatch('input')
    assert.equal(await boundary.flush(), true)
    await setImmediate()
    assert.deepEqual(staged, [{ language: locale, titleKey: key, raw: 'Draft Party' }])
    assert.equal(get('party-name').value, 'Draft Party')
    assert.equal(get('review-name').disabled, true)
  } finally { cleanup() }
})

test('write language events gate the name field and reload the correct locale', async () => {
  const english = 'l_english'
  const chinese = 'l_simp_chinese'
  const key = 'USA.conservatism'
  const entry = (locale, value) => ({
    locale, values: [{ key, locale, value, path: 'titles_' + locale + '.yml' }],
  })
  const date = {
    date: '2000.1.1', ambiguousSlots: new Set(), seeds: new Map([
      [1, { slot: 1, units: 270 }], [2, { slot: 2, units: 320 }],
    ]),
  }
  let activeLocale = english
  let languageListener
  let released = false
  const releases = Promise.withResolvers()
  let chineseResult = releases.promise
  const bridge = {
    readHistory: async () => ({ snapshot: {}, dates: [date] }),
    readWriteLocale: async () => activeLocale,
    resolveTitles: locale => locale === english
      ? Promise.resolve(entry(english, 'Example Party')) : chineseResult,
    onProjectLanguageChanged(listener) {
      languageListener = listener
      return () => { released = true }
    },
  }
  const document = documentFixture()
  const get = id => document.getElementById('md-' + id)
  const cleanup = mountPartyPanel(document, bridge, async () => ({
    language: 'en-US', file: 'history/countries/USA - USA.txt',
    projectLanguage: { targetLocale: english },
  }))
  await setImmediate()
  assert.equal(get('locale').dataset.locale, english)
  assert.equal(get('party-name').value, 'Example Party')

  get('party-name').value = 'Pending English Edit'
  get('party-name').dispatch('input')
  assert.equal(get('review-name').disabled, false)
  activeLocale = chinese
  languageListener()
  assert.equal(get('review-name').disabled, true)
  await setImmediate()
  assert.equal(get('locale').dataset.locale, chinese)
  assert.equal(get('name-form').hidden, true)

  releases.resolve(entry(chinese, '示例党'))
  await setImmediate()
  assert.equal(get('name-form').hidden, false)
  assert.equal(get('party-name').value, '示例党')
  assert.equal(get('review-name').disabled, true)

  activeLocale = english
  languageListener()
  await setImmediate()
  assert.equal(get('party-name').value, 'Pending English Edit')
  assert.equal(get('review-name').disabled, false)

  activeLocale = ''
  languageListener()
  await setImmediate()
  assert.equal(get('locale').dataset.locale, '')
  assert.equal(get('name-form').hidden, true)

  activeLocale = chinese
  chineseResult = Promise.resolve(entry(chinese, '重载党'))
  get('reload').dispatch('click')
  await setImmediate()
  assert.equal(get('locale').dataset.locale, chinese)
  assert.equal(get('party-name').value, '重载党')
  cleanup()
  assert.equal(released, true)
})

test('name drafts follow the language and party key, and only a confirmed draft is cleared', async () => {
  const english = 'l_english'
  const chinese = 'l_simp_chinese'
  const key = 'USA.conservatism'
  const other = 'USA.liberalism'
  const localeTitles = {
    [english]: { [key]: 'English original', [other]: 'Another party' },
    [chinese]: { [key]: '中文原名', [other]: '另一个党' },
  }
  const date = { date: '2000.1.1', ambiguousSlots: new Set(), seeds: new Map([
    [1, { slot: 1, units: 270 }], [2, { slot: 2, units: 320 }],
  ]) }
  let activeLocale = english
  let languageListener
  let confirm = false
  const requests = []
  const bridge = {
    readHistory: async () => ({ snapshot: {}, dates: [date] }),
    readWriteLocale: async () => activeLocale,
    resolveTitles: async locale => ({ locale, values: Object.entries(localeTitles[locale]).map(([key, value]) => ({
      key, locale, value, path: `titles_${locale}.yml`,
    })) }),
    onProjectLanguageChanged(listener) { languageListener = listener; return () => {} },
    async proposeName(locale, key, title, raw) {
      requests.push({ locale, key, old: title.value, raw })
      if (!confirm) return { cancelled: true }
      localeTitles[locale][key] = raw
      return { committed: true }
    },
  }
  const document = documentFixture()
  const get = id => document.getElementById('md-' + id)
  const edit = value => { get('party-name').value = value; get('party-name').dispatch('input') }
  async function changeLanguage(locale) {
    activeLocale = locale
    languageListener()
    assert.equal(get('review-name').disabled, true)
    await setImmediate()
  }
  const cleanup = mountPartyPanel(document, bridge, async () => ({
    language: 'en-US', file: 'history/countries/USA - USA.txt', projectLanguage: { targetLocale: english },
  }))
  await setImmediate()
  edit('English draft')
  get('party').value = '2'
  get('party').dispatch('change')
  assert.equal(get('party-name').value, 'Another party')
  edit('Other party draft')
  get('party').value = '1'
  get('party').dispatch('change')
  assert.equal(get('party-name').value, 'English draft')

  await changeLanguage(chinese)
  assert.equal(get('party-name').value, '中文原名')
  edit('中文草稿')
  await changeLanguage(english)
  assert.equal(get('party-name').value, 'English draft')
  get('review-name').dispatch('click')
  await setImmediate()
  assert.equal(get('status').dataset.state, 'cancelled')
  assert.equal(get('party-name').value, 'English draft')

  confirm = true
  get('review-name').dispatch('click')
  await setImmediate()
  assert.equal(get('status').dataset.state, 'committed')
  assert.equal(get('review-name').disabled, true)
  await changeLanguage(chinese)
  assert.equal(get('party-name').value, '中文草稿')
  get('review-name').dispatch('click')
  await setImmediate()
  assert.deepEqual(requests, [
    { locale: english, key, old: 'English original', raw: 'English draft' },
    { locale: english, key, old: 'English original', raw: 'English draft' },
    { locale: chinese, key, old: '中文原名', raw: '中文草稿' },
  ])

  localeTitles[english][key] = 'New source value'
  await changeLanguage(english)
  assert.equal(get('party-name').value, 'New source value')
  get('party').value = '2'
  get('party').dispatch('change')
  assert.equal(get('party-name').value, 'Other party draft')
  cleanup()
})

test('sandbox actions use Fluent buttons and delayed party names preserve support input before staging', async () => {
  const html = await readFile(new URL('../package/ui/index.html', import.meta.url), 'utf8')
  assert.doesNotMatch(html, /<form\b|type="submit"/)
  assert.match(html, /<fluent-button[^>]*type="button"[^>]*id="md-review-support"/)
  assert.match(html, /<fluent-button[^>]*type="button"[^>]*id="md-review-name"/)

  const locale = 'l_english'
  const date = {
    date: '2000.1.1', ambiguousSlots: new Set(), seeds: new Map([
      [1, { slot: 1, units: 270 }], [2, { slot: 2, units: 320 }],
    ]),
  }
  const snapshot = { file: 'history/countries/USA - USA.txt', fingerprint: 'original' }
  const deferredNames = Promise.withResolvers()
  const proposals = []
  const bridge = {
    readHistory: async () => ({ snapshot, dates: [date] }),
    resolveTitles: () => deferredNames.promise,
    onProjectLanguageChanged: () => () => {},
    async applySupport(...args) {
      proposals.push(['support', ...args])
      return { staged: true }
    },
    async proposeName(...args) {
      proposals.push(['name', ...args])
      return { cancelled: true }
    },
  }
  const document = documentFixture()
  const get = id => document.getElementById('md-' + id)
  const cleanup = mountPartyPanel(document, bridge, async () => ({
    language: 'en-US', file: snapshot.file, projectLanguage: { targetLocale: locale },
  }))
  await setImmediate()
  assert.equal(get('support').value, '27')
  get('support').value = '28'
  get('support').dispatch('input')

  const name = { key: 'USA.conservatism', locale, value: 'Example Party', path: 'titles_l_english.yml' }
  deferredNames.resolve({ locale, values: [name] })
  await setImmediate()
  assert.equal(get('support').value, '28')
  assert.equal(get('review-support').disabled, false)

  get('review-support').dispatch('click')
  assert.deepEqual(proposals, [['support', snapshot, date, 1, 2, '28']])
  await setImmediate()
  assert.equal(get('status').dataset.state, 'staged')

  get('party-name').value = 'New Example Party'
  get('party-name').dispatch('input')
  get('party-name').dispatch('keydown', { key: 'Enter', isComposing: true })
  get('party-name').dispatch('keydown', { key: 'Enter', keyCode: 229 })
  get('party-name').dispatch('keydown', { key: 'Enter', repeat: true })
  assert.equal(proposals.length, 1)
  get('review-name').dispatch('click')
  assert.deepEqual(proposals[1], ['name', locale, name.key, name, 'New Example Party'])
  await setImmediate()

  get('party-name').dispatch('keydown', { key: 'Enter' })
  assert.deepEqual(proposals[2], proposals[1])
  await setImmediate()
  cleanup()
})


test('fallback title is display-only until input, then an explicit target draft creates a translation', async () => {
  const target = 'l_simp_chinese', key = 'USA.conservatism', requests = []
  const document = documentFixture(), get = id => document.getElementById('md-' + id)
  const fallback = { key, locale: 'l_english', value: '§YEnglish party§!', path: 'titles_l_english.yml' }
  const date = { date: '2000.1.1', ambiguousSlots: new Set(), seeds: new Map([[1, { slot: 1, units: 270 }]]) }
  const cleanup = mountPartyPanel(document, {
    readHistory: async () => ({ snapshot: {}, dates: [date] }),
    resolveTitles: async () => ({ values: [fallback], presentations: [{ key, status: 'fallback', targetLocale: target,
      resolvedLocale: 'l_english', badge: '[EN]', tooltip: 'Missing Chinese translation' }] }),
    onProjectLanguageChanged: () => () => {},
    proposeName: async (...args) => { requests.push(args); return { cancelled: true } },
  }, async () => ({ language: 'zh-CN', file: 'history/countries/USA - USA.txt', projectLanguage: { targetLocale: target } }))
  await setImmediate()
  const input = get('party-name')
  assert.equal(input.value, 'English party')
  assert.equal(input.dataset.localisationStatus, 'fallback')
  assert.ok(input.parentElement.querySelector('[data-localisation-indicator]'))
  assert.equal(get('review-name').disabled, true)
  get('review-name').dispatch('click')
  assert.equal(requests.length, 0)
  input.dispatch('compositionstart')
  input.value = '中'
  input.dispatch('input')
  assert.equal(input.dataset.localisationStatus, 'fallback')
  assert.equal(get('review-name').disabled, true)
  input.value = '中文党名'
  input.dispatch('compositionend')
  await setImmediate()
  assert.equal(input.dataset.localisationStatus, 'exact')
  input.value = 'English party'
  input.dispatch('input')
  await setImmediate()
  assert.equal(input.dataset.localisationStatus, 'fallback')
  assert.equal(get('review-name').disabled, true)
  input.value = '中文党名'
  input.dispatch('input')
  assert.equal(input.dataset.localisationStatus, 'exact')
  assert.equal(input.parentElement.querySelector('[data-localisation-indicator]'), null)
  get('review-name').dispatch('click')
  await setImmediate()
  assert.deepEqual(requests, [[target, key, null, '中文党名']])
  cleanup()
  document.defaultView.close()
})
