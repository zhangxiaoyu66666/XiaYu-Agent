import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sourceFields } from '../src/source-ranges.js'
import { historyDates, proposeSupportContent } from '../src/history.js'
import { partyTitleRule } from '../src/party-schema.js'

const reference = process.env.MD_REFERENCE_DIR

// This local corpus check deliberately exercises source ranges only.
// The runtime uses the host-supplied AST, and the isolated fixture tests that DTO.
function toTestAst(fields) {
  return fields.map(field => ({
    key: field.key,
    value: field.children
      ? { Object: toTestAst(field.children) }
      : { Scalar: field.value.text.replace(/^"|"$/g, '') },
  }))
}

for (const country of [
  { file: 'USA - USA.txt', tag: 'USA', newSupport: '28', from: ['0.270', '0.320'], to: ['0.280', '0.310'] },
  { file: 'ENG - United Kingdom.txt', tag: 'ENG', newSupport: '22', from: ['0.21', '0.183'], to: ['0.22', '0.173'] },
]) {
  test(country.tag + ' reference history preserves every character outside the two edited ranges',
    { skip: !reference }, async () => {
      const source = await readFile(join(reference, 'history', 'countries', country.file), 'utf8')
      const [date] = historyDates(toTestAst(sourceFields(source)))
      assert.equal(date.date, '2000.1.1')
      const proposal = proposeSupportContent(source, date, 1, 2, country.newSupport)
      const expected = source.replace('^1 = ' + country.from[0], '^1 = ' + country.to[0])
        .replace('^2 = ' + country.from[1], '^2 = ' + country.to[1])
      assert.equal(proposal, expected)
    })
}

test('Brazil and Canada resolve real extra-country title keys; conditional alternatives stay distinct',
  { skip: !reference }, async () => {
    const localisation = await readFile(join(reference, 'localisation', 'english', 'MD_politics_view_parties_l_english.yml'), 'utf8')
    for (const [country, key] of [['BRA', 'BRA.liberalism'], ['CAN', 'CAN.liberalism']]) {
      assert.deepEqual(partyTitleRule(country, 2), { key })
      assert.equal(partyTitleRule(country, 1).reason, 'dynamicTitle')
      assert.match(localisation, new RegExp('^\\s*' + key.replace('.', '\\.') + ':', 'm'))
    }
  })
