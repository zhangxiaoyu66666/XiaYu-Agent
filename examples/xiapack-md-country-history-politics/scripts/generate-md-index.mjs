import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { sourceFields } from '../src/source-ranges.js'

const [referenceDir] = process.argv.slice(2)
if (!referenceDir) throw new Error('Usage: node scripts/generate-md-index.mjs <Millennium Dawn reference directory>')

const [scriptedLoc, scriptedEffects] = await Promise.all([
  'common/scripted_localisation/00_MD_politicsview_scripted_localisation.txt',
  'common/scripted_effects/00_MD_politicsview_scripted_effects.txt',
].map(file => readFile(resolve(referenceDir, file), 'utf8').then(sourceFields)))

function one(nodes, key) {
  const results = nodes?.filter(node => node.key === key) ?? []
  if (results.length !== 1) throw new Error('Expected one ' + key + ', found ' + results.length)
  return results[0]
}
const value = node => node.value.text.replace(/^"|"$/g, '')
const exact = (nodes, key) => value(one(nodes, key))

function namedText(name) {
  const results = scriptedLoc.filter(node => node.key === 'defined_text' &&
    node.children?.some(child => child.key === 'name' && value(child) === name))
  if (results.length !== 1) throw new Error('Expected one defined_text for ' + name)
  return results[0].children.filter(node => node.key === 'text')
}

function partySlotText(name, parameter) {
  return namedText(name).map(row => {
    const trigger = one(row.children, 'trigger').children
    const slot = Number(exact(one(trigger, 'check_variable').children, parameter))
    const definedText = /^\[([A-Za-z0-9_]+)_L\]$/.exec(exact(row.children, 'localization_key'))
    if (!Number.isInteger(slot) || slot < 0 || !definedText) throw new Error('Unsupported slot in ' + name)
    return [slot, definedText[1]]
  }).sort(([left], [right]) => left - right)
}

const partySlots = partySlotText('show_biggest_party_elect', 'max_index_1')
const rulingSlots = partySlotText('show_second_biggest_party_elect', 'max_index_2')
if (JSON.stringify(partySlots) !== JSON.stringify(rulingSlots)) throw new Error('Party slot display maps disagree')
const reset = one(scriptedEffects, 'start_politics_input').children
const size = Number(exact(reset.filter(node => node.key === 'resize_array' &&
  exact(node.children, 'array') === 'party_pop_array')[0]?.children, 'size'))
if (partySlots.length !== size || partySlots.some(([slot], index) => slot !== index)) {
  throw new Error('The display map does not cover every party_pop_array slot')
}

const outlookEffect = one(scriptedEffects, 'set_outlook_from_party_index').children
const expression = one(one(outlookEffect, 'set_temp_variable').children, 'outlook_id').children
const lowerBounds = expression.map(block => {
  if (!['value', 'add'].includes(block.key) || exact(block.children, 'value') !== 'outlook_party_index') {
    throw new Error('Unexpected outlook classification expression')
  }
  const bound = Number(exact(block.children, 'greater_than'))
  if (block.children.length !== 2 || !Number.isInteger(bound)) throw new Error('Invalid outlook boundary')
  return bound
})
if (!lowerBounds.length || lowerBounds.some((bound, index) =>
  bound < 0 || bound >= size - 1 || (index && bound <= lowerBounds[index - 1]))) {
  throw new Error('Outlook boundaries are invalid')
}

const countriesForTrigger = (nodes = []) => nodes.flatMap(node =>
  ['original_tag', 'tag'].includes(node.key) && /^[A-Z0-9]{3}$/.test(value(node))
    ? [value(node)] : countriesForTrigger(node.children))

const keyUsage = new Map()
const slotBranches = partySlots.map(([, key]) => namedText(key + '_L').map(row => {
  const localisationKey = exact(row.children, 'localization_key')
  keyUsage.set(localisationKey, (keyUsage.get(localisationKey) ?? 0) + 1)
  const triggers = row.children.filter(child => child.key === 'trigger')
  if (triggers.length > 1) throw new Error('Unexpected multiple triggers for ' + localisationKey)
  const trigger = triggers[0]?.children ?? []
  return { localisationKey, trigger, countries: [...new Set(countriesForTrigger(trigger))] }
}))

const titles = slotBranches.map(branches => {
  const byCountry = new Map()
  for (const branch of branches) {
    for (const country of branch.countries) {
      const entries = byCountry.get(country) ?? []
      entries.push(branch)
      byCountry.set(country, entries)
    }
  }

  return Object.fromEntries([...byCountry.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([country, entries]) => {
      const [branch] = entries
      const direct = entries.length === 1 && branch.trigger.length === 1 &&
        branch.trigger[0].operator === '=' && branch.trigger[0].key === 'original_tag' &&
        value(branch.trigger[0]) === country && !branch.trigger[0].children
      const key = branch.localisationKey
      const unique = keyUsage.get(key) === 1 && new RegExp('^' + country + '[.][A-Za-z0-9_]+$').test(key)
      return [country, direct && unique ? key : null]
    }))
})

const parties = partySlots.map(([slot, key]) => ({
  slot, key, outlook: lowerBounds.filter(bound => slot > bound).length,
}))
const titlesByCountry = Object.create(null)
titles.forEach((entries, slot) => {
  for (const [tag, key] of Object.entries(entries)) {
    titlesByCountry[tag] ??= {}
    titlesByCountry[tag][slot] = key
  }
})
const formattedTitles = Object.keys(titlesByCountry).sort().map(tag =>
  '  ' + JSON.stringify(tag) + ': ' + JSON.stringify(titlesByCountry[tag])).join(',\n')
const generated = '// Generated from Millennium Dawn scripted localisation/effects by scripts/generate-md-index.mjs.\n' +
  'export const PARTIES = ' + JSON.stringify(parties, null, 2) + '\n' +
  'export const TITLES = {\n' + formattedTitles + '\n}\n'
const output = new URL('../src/md-index.generated.js', import.meta.url)
if (process.argv.includes('--check')) {
  if (await readFile(output, 'utf8') !== generated) throw new Error('The generated MD index is stale')
} else {
  await writeFile(output, generated)
}
const tagged = titles.flatMap(entries => Object.values(entries))
console.log(parties.length + ' slots, ' + tagged.filter(Boolean).length +
  ' unique static keys, ' + tagged.filter(key => key === null).length + ' conditional or ambiguous country–slot pairs')
