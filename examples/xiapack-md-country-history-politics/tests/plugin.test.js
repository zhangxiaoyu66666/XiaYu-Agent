import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createPartyBridge } from '../src/bridge.js'
import { counterparts, historyDates, proposeSupportContent, supportCandidates } from '../src/history.js'
import { overridePath, projectWriteLocale, proposeNameValue, titleEntry, titleForInput } from '../src/localisation.js'
import { countryFromFile, partyTitleRule } from '../src/party-schema.js'

const source = (await readFile(new URL('../fixtures/illustrative-history.txt', import.meta.url), 'utf8'))
  .replace(/\r?\n/g, '\r\n')
const scalar = (key, Scalar) => ({ key, operator: 'None', value: { Scalar } })
const block = (key, Object) => ({ key, operator: 'None', value: { Object } })
const seed = (slot, value) => block('set_variable', [scalar('party_pop_array^' + slot, value)])
const start = scalar('start_politics_input', 'yes')
const startup = scalar('startup_politics', 'yes')
const ast = [
  block('2000.1.1', [start, seed(1, '0.270'), seed(2, '0.320'), seed(3, '0.110'), seed(4, '0.300'), startup]),
  block('2017.1.1', [start, seed(1, '0.230'), seed(2, '0.770'), startup]),
]
const [early, late] = historyDates(ast)
const file = 'history/countries/USA - USA.txt'
const locale = 'l_english'
const key = 'USA.conservatism'
const override = overridePath(locale)
const entry = { key, locale, value: '£demo_icon §YExample Party§!', path: 'localisation/english/sample_l_english.yml', line: 10 }
const english = { locale, values: [entry] }
const missingError = new Error('XIAPACK_PROJECT_READ_FAILED: test path (os error 2)')

test('country names are restricted to audited original-tag branches', () => {
  assert.equal(countryFromFile(file), 'USA')
  assert.equal(countryFromFile('history\\countries\\subdir\\ENG - United Kingdom.txt'), 'ENG')
  assert.equal(countryFromFile('history/countries/USACustom.txt'), undefined)
  assert.equal(countryFromFile('history/states/USA - USA.txt'), undefined)
  assert.deepEqual(partyTitleRule('USA', 1), { key })
  assert.deepEqual(partyTitleRule('ENG', 2), { key: 'ENG.liberalism' })
  assert.deepEqual(partyTitleRule('GER', 2), { reason: 'dynamicTitle' })
  assert.deepEqual(partyTitleRule('ARG', 1), { reason: 'dynamicTitle' })
  assert.deepEqual(partyTitleRule('ZZZ', 1), { reason: 'unknownTitle' })
})

test('a transfer changes only the two numeric ranges in the selected date', () => {
  assert.deepEqual(supportCandidates(early).map(row => row.slot), [1, 2, 3, 4])
  assert.deepEqual(counterparts(early, early.seeds.get(1)).map(row => row.slot), [2, 3])
  assert.equal(proposeSupportContent(source, early, 1, 2, '28'), source
    .replace('^1 = 0.270', '^1 = 0.280').replace('^2 = 0.320', '^2 = 0.310'))
  assert.equal(proposeSupportContent(source, late, 1, 2, '23,1'), source
    .replace('^1 = 0.230', '^1 = 0.231').replace('^2 = 0.770', '^2 = 0.769'))
})

test('range checks prevent cross-outlook transfers, rounding and stale source', () => {
  assert.throws(() => proposeSupportContent(source, early, 1, 4, '28'), /noCounterpart/)
  assert.throws(() => proposeSupportContent(source, early, 1, 2, '28.05'), /invalidPercent/)
  assert.throws(() => proposeSupportContent(source, early, 1, 2, '60'), /insufficientSupport/)
  assert.throws(() => proposeSupportContent(source, early, 1, 2, '27'), /noChange/)
  assert.throws(() => proposeSupportContent(source.replace('0.270', '0.260'), early, 1, 2, '28'), /unsupportedSource/)
})

test('duplicate dates, scripted support, duplicate values and startup order fail closed', () => {
  const duplicated = historyDates([...ast, block('2000.01.01', [])])
  assert.equal(duplicated[0].reason, 'duplicateDate')
  const alternatives = [
    [start, startup, seed(1, '.5'), seed(2, '.5')],
    [start, seed(1, '.5'), seed(2, '.5'), block('if', [seed(1, '.4')]), startup],
    [start, seed(1, '.5'), seed(1, '.5'), seed(2, '.5'), startup],
  ]
  for (const effects of alternatives) {
    const [model] = historyDates([block('2000.1.1', effects)])
    assert.deepEqual(counterparts(model, model.seeds.get(1)), [])
  }
})

test('new override sends decoded text with an exact locale, key and display markup', () => {
  assert.equal(titleForInput(entry), 'Example Party')
  assert.equal(titleEntry(english, key, 'l_simp_chinese'), null)
  assert.equal(proposeNameValue(locale, entry, 'New "Party"'), '£demo_icon §YNew "Party"§!')
  assert.throws(() => proposeNameValue(locale, entry, '$OTHER$'), /invalidTitle/)
  assert.throws(() => proposeNameValue(locale, { ...entry, value: '§Y[GetParty]§!' }, 'New'), /complexTitle/)
})

test('existing overrides retain the semantic value and reject a competing override', () => {
  const winner = { ...entry, path: 'C:/mod/' + override }
  assert.equal(proposeNameValue(locale, winner, 'New Party'), '£demo_icon §YNew Party§!')
  assert.throws(() => proposeNameValue(locale, { ...entry, path: 'localisation/english/replace/other_l_english.yml' }, 'New'), /competingOverride/)
})

function mockClient({ historyAst = ast, reads = {}, titles = english, result = { staged: true }, projectLocales = [locale] } = {}) {
  const calls = []
  let localeRead = 0
  const client = {
    projectLanguage: { async current() {
      calls.push(['host.getProjectLanguage'])
      return { targetLocale: projectLocales[Math.min(localeRead++, projectLocales.length - 1)] }
    } },
    project: { async parseDocument(path, content) {
      assert.equal(path, file)
      assert.equal(content, source)
      calls.push(['hoi4.clausewitz.parse', { file: path, content, projectGrammar: true }])
      return { ast }
    }, async readText(path, options) {
      assert.equal(options.scope, 'effective')
      calls.push(['project.readText', path])
      if (path === file) return {
        file, content: source, ast: historyAst, fingerprint: 'sha256:history',
        document: { documentId: 14, revision: 2 },
      }
      const selected = reads[path] ?? missingError
      if (selected instanceof Error) throw selected
      return selected
    } },
    hoi4: { localisation: { async readDisplay(query) {
      calls.push(['hoi4.localisation.readDisplay', query])
      return titles
    }, async stageBatch(params) {
      calls.push(['hoi4.localisation.stageBatch', params])
      if (result instanceof Error) throw result
      return result
    } } },
    editor: { bindDocument({ document, onState }) {
      onState(document)
      return {
        objectKey: (kind, object) => JSON.stringify([kind, object.id, object.sourceOccurrence, '']),
        async declareKeys(bindings) { calls.push(['host.bindDocumentKeys', { bindings }]) },
        async update(intent) { calls.push(['host.updateDocument', { ...intent, documentId: document.documentId, revision: document.revision }]) },
        dispose() {},
      }
    } },
  }
  return { calls, bridge: createPartyBridge(client) }
}

test('support uses the host AST once and stages only two spans on the bound revision', async () => {
  const { bridge, calls } = mockClient()
  const { snapshot, dates } = await bridge.readHistory(file)
  const release = bridge.bindHistory(snapshot.document, () => {}, () => {})
  assert.equal((await bridge.applySupport(snapshot, dates[0], 1, 2, '28')).staged, true)
  assert.deepEqual(calls.map(([method]) => method), ['project.readText', 'host.bindDocumentKeys', 'host.updateDocument'])
  assert.deepEqual(calls[1][1], { bindings: [{ documentId: 14, objectKind: 'country-history-date', objectKey: '["country-history-date","2000.1.1",0,""]' }] })
  const { edits, ...params } = calls[2][1]
  assert.deepEqual(edits.map(({ from, to, insert }) => [snapshot.content.slice(from, to), insert]),
    [['0.270', '0.280'], ['0.320', '0.310']])
  assert.deepEqual(params, { coordinateSystem: 'utf16', documentId: 14, revision: 2 })
  await assert.rejects(bridge.applySupport({ ...snapshot, document: { ...snapshot.document, revision: 1 } }, dates[0], 1, 2, '28'), /staleHistory/)
  release()
  const fallback = mockClient({ historyAst: null })
  await fallback.bridge.readHistory(file)
  assert.deepEqual(fallback.calls.map(([method]) => method), ['project.readText', 'hoi4.clausewitz.parse'])
})

test('first and subsequent name proposals submit only the exact key through the host draft transaction', async () => {
  const first = mockClient({ result: { staged: false } })
  assert.deepEqual(await first.bridge.proposeName(locale, key, entry, 'New'), { staged: false })
  assert.deepEqual(first.calls.find(([method]) => method === 'hoi4.localisation.stageBatch'), ['hoi4.localisation.stageBatch', {
    entries: [{ file: override, locale, key, value: '£demo_icon §YNew§!' }],
  }])

  const current = { ...entry, path: override }
  const existing = {
    file: override, content: 'l_english:\n USA.conservatism:0 "£demo_icon §YExample Party§!"\n',
    fingerprint: 'sha256:override', document: { documentId: 38, revision: 6 },
  }
  const next = mockClient({ reads: { [override]: existing }, titles: { values: [current] } })
  const result = await next.bridge.proposeName(locale, key, current, 'Renamed')
  assert.equal(result.staged, true)
  const params = next.calls.find(([method]) => method === 'hoi4.localisation.stageBatch')[1]
  assert.deepEqual(params, { entries: [{ file: override, locale, key, value: '£demo_icon §YRenamed§!' }] })
  assert.equal(next.calls.some(([method]) => method === 'project.readText'), false)

  const stale = mockClient({ titles: { values: [{ ...entry, value: 'Different' }] } })
  await assert.rejects(stale.bridge.proposeName(locale, key, entry, 'New'), /staleTitle/)
  const access = mockClient({ result: new Error('XIAPACK_PROJECT_READ_FAILED: denied (os error 5)') })
  await assert.rejects(access.bridge.proposeName(locale, key, entry, 'New'), /os error 5/)
})


test('name proposals stop if the write language is unknown or changes during title reads', async () => {
  const chinese = 'l_simp_chinese'
  assert.equal(projectWriteLocale({ displayLocale: locale }), '')
  for (const [projectLocales, error] of [
    [[undefined], /noWriteLocale/],
    [['l_french'], /noWriteLocale/],
    [[chinese], /writeLocaleChanged/],
    [[locale, chinese], /writeLocaleChanged/],
  ]) {
    const { bridge, calls } = mockClient({ projectLocales })
    await assert.rejects(bridge.proposeName(locale, key, entry, 'New'), error)
    assert.equal(calls.some(([method]) => method === 'hoi4.localisation.stageBatch'), false)
  }
})

test('a refreshed Chinese title uses the Chinese source and strictly isolated create target', async () => {
  const chinese = 'l_simp_chinese'
  const original = { ...entry, locale: chinese, value: '£demo_icon 示例党名', path: 'localisation/simp_chinese/sample_l_simp_chinese.yml' }
  const { bridge, calls } = mockClient({ projectLocales: [chinese], titles: { locale: chinese, values: [original] } })
  assert.equal(await bridge.readWriteLocale(), chinese)
  await bridge.proposeName(chinese, key, original, '新党名')
  const proposal = calls.find(([method]) => method === 'hoi4.localisation.stageBatch')[1]
  assert.deepEqual(proposal, { entries: [{ file: 'localisation/simp_chinese/replace/zz_xia_md_party_titles_cn_l_simp_chinese.yml',
    locale: chinese, key, value: '£demo_icon 新党名' }] })
  const manifest = JSON.parse(await readFile(new URL('../package/manifest.json', import.meta.url), 'utf8'))
  for (const permission of manifest.permissions.filter(item => item.capability.startsWith('project.') || item.capability === 'hoi4.localisation.propose')) {
    const chineseRedirectOfEnglish = overridePath(locale)
      .replace('/english/', '/simp_chinese/').replace('_l_english.yml', '_l_simp_chinese.yml')
    const englishRedirectOfChinese = overridePath(chinese)
      .replace('/simp_chinese/', '/english/').replace('_l_simp_chinese.yml', '_l_english.yml')
    assert.ok(permission.patterns.includes(overridePath(locale)))
    assert.ok(permission.patterns.includes(overridePath(chinese)))
    assert.ok(!permission.patterns.includes(chineseRedirectOfEnglish))
    assert.ok(!permission.patterns.includes(englishRedirectOfChinese))
  }
})


test('display fallback metadata is requested, but a new target name uses an exact recheck and only the authored title', async () => {
  const chinese = 'l_simp_chinese'
  const fallback = { ...entry, path: 'localisation/simp_chinese/misleading_l_simp_chinese.yml' }
  assert.equal(titleEntry({ values: [fallback] }, key, chinese), null, 'actual row locale is authoritative')
  const { bridge, calls } = mockClient({ projectLocales: [chinese], titles: { values: [fallback] } })
  await bridge.resolveTitles(chinese, [key])
  assert.equal(calls.find(([method]) => method === 'hoi4.localisation.readDisplay')[1].includePresentation, true)
  await bridge.proposeName(chinese, key, null, '新名称')
  const reads = calls.filter(([method]) => method === 'hoi4.localisation.readDisplay')
  assert.equal(reads.at(-1)[1].exact, true)
  const proposal = calls.find(([method]) => method === 'hoi4.localisation.stageBatch')[1]
  assert.deepEqual(proposal.entries, [{ file: overridePath(chinese), locale: chinese, key, value: '新名称' }])
})
