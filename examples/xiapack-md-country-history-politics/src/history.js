import { PARTIES } from './party-schema.js'
import { replaceSpans, sourceFields } from './source-ranges.js'

const DATE = /^(\d{1,4})\.(\d{1,2})\.(\d{1,2})$/
const SLOT = /^party_pop_array\^(\d+)$/
const ARRAY_REFERENCE = /(?:^|[.@:^])party_pop_array(?:\^|$)/i
const start = 'start_politics_input'
const startup = 'startup_politics'

const fields = node => node?.value?.Object ?? []
const scalar = node => node?.value?.Scalar
const ratioUnits = value => {
  const match = /^(0|1)(?:\.(\d{1,3}))?$|^\.(\d{1,3})$/.exec(String(value))
  if (!match) return null
  const units = Number(match[1] ?? 0) * 1000 + Number((match[2] ?? match[3] ?? '').padEnd(3, '0'))
  return units <= 1000 ? units : null
}

function hasPartyMutation(node) {
  if (node.key === start || node.key === startup || ARRAY_REFERENCE.test(node.key) ||
      ARRAY_REFERENCE.test(String(scalar(node) ?? ''))) return true
  if (['recalculate_party', 'recalculate_party_strength', 'add_up_party_totals', 'set_failsafe_values',
    'hold_elections', 'change_party_popularity', 'change_relative_party_popularity'].includes(node.key)) return true
  if (node.value?.Array?.some(value => ARRAY_REFERENCE.test(String(value)))) return true
  return fields(node).some(hasPartyMutation)
}

function collectDate(node, ordinal) {
  const seeds = new Map()
  const ambiguousSlots = new Set()
  const resets = []
  const initializations = []
  let unsupportedMutation = false
  let assignmentsOutOfOrder = false
  const effects = fields(node)

  effects.forEach((effect, index) => {
    if ((effect.key === start || effect.key === startup) && scalar(effect) === 'yes') {
      ;(effect.key === start ? resets : initializations).push(index)
      return
    }
    const children = fields(effect)
    const direct = effect.key === 'set_variable' && children.length === 1
      ? SLOT.exec(children[0].key) : null
    if (direct && direct[1] === String(Number(direct[1]))) {
      const slot = Number(direct[1])
      const units = ratioUnits(scalar(children[0]))
      if (seeds.has(slot) || units === null) ambiguousSlots.add(slot)
      if (!seeds.has(slot)) seeds.set(slot, { slot, units, index })
      return
    }
    if (hasPartyMutation(effect)) unsupportedMutation = true
  })

  for (const seed of seeds.values()) {
    if (seed.index <= resets[0] || seed.index >= initializations[0]) assignmentsOutOfOrder = true
  }
  const reason = unsupportedMutation ? 'scriptedSupport'
    : resets.length !== 1 || initializations.length !== 1 || assignmentsOutOfOrder ||
      resets[0] >= initializations[0] ? 'startupOrder' : null
  return { date: node.key, ordinal, seeds, ambiguousSlots, reason }
}

export function historyDates(ast) {
  if (!Array.isArray(ast)) throw new Error('unsupportedSource')
  const dates = []
  const topLevelMutations = ast.some(node => !DATE.test(node.key) && hasPartyMutation(node))
  const counts = new Map()
  const numericDate = value => value.split('.').map(Number).join('.')
  for (const node of ast) {
    if (!DATE.test(node.key)) continue
    const key = numericDate(node.key)
    counts.set(key, (counts.get(key) ?? 0) + 1)
    const date = collectDate(node, dates.filter(entry => entry.date === node.key).length)
    if (date.seeds.size) dates.push(date)
  }
  for (const entry of dates) {
    if (topLevelMutations) entry.reason = 'scriptedSupport'
    if (counts.get(numericDate(entry.date)) !== 1) entry.reason = 'duplicateDate'
  }
  return dates
}

export function supportCandidates(entry) {
  return [...entry.seeds.values()].filter(seed => PARTIES[seed.slot] && seed.units !== null)
    .sort((left, right) => left.slot - right.slot)
}

function isEditable(entry, seed) {
  return seed && seed.units !== null && !entry.ambiguousSlots.has(seed.slot)
}

export function counterparts(entry, target) {
  if (!entry || entry.reason || !isEditable(entry, target)) return []
  return supportCandidates(entry).filter(seed => seed.slot !== target.slot &&
    isEditable(entry, seed) && PARTIES[seed.slot].outlook === PARTIES[target.slot].outlook &&
    seed.units + target.units > 0)
}

export function displayPercent(units) {
  return String(units / 10)
}

function readPercent(raw) {
  const match = /^(0|[1-9]\d{0,2})(?:[.,](\d))?$/.exec(raw.trim())
  if (!match) throw new Error('invalidPercent')
  const units = Number(match[1]) * 10 + Number(match[2] ?? 0)
  if (units > 1000) throw new Error('invalidPercent')
  return units
}

export function transferAmounts(entry, slot, counterpartSlot, raw) {
  if (!entry || entry.reason) throw new Error(entry?.reason ?? 'unsupportedSource')
  const target = entry.seeds.get(slot)
  const donor = counterparts(entry, target).find(seed => seed.slot === counterpartSlot)
  if (!donor) throw new Error('noCounterpart')
  const newUnits = readPercent(raw)
  if (newUnits > target.units + donor.units) throw new Error('insufficientSupport')
  return { target, donor, newUnits, donorUnits: target.units + donor.units - newUnits }
}

function findSpan(date, seed) {
  const slotKey = 'party_pop_array^' + seed.slot
  const matches = date.children.flatMap(node =>
    node.key === 'set_variable' && node.operator === '=' && node.children?.length === 1 &&
    node.children[0].key === slotKey ? [node.children[0]] : [])
  const [node] = matches
  if (matches.length !== 1 || node.operator !== '=' || node.children || ratioUnits(node.value.text) !== seed.units) {
    throw new Error('unsupportedSource')
  }
  return node.value
}

function formatRatio(units, previous) {
  const originalPrecision = previous.split('.')[1]?.length ?? 0
  const requiredPrecision = units % 10 ? 3 : units % 100 ? 2 : units % 1000 ? 1 : 0
  return (units / 1000).toFixed(Math.max(originalPrecision, requiredPrecision))
}

export function proposeSupportContent(source, entry, slot, counterpartSlot, raw) {
  return replaceSpans(source, supportSourceEdits(source, entry, slot, counterpartSlot, raw)
    .map(({ from, to, insert }) => ({ start: from, end: to, text: insert })))
}

export function supportSourceEdits(source, entry, slot, counterpartSlot, raw) {
  const { target, donor, newUnits, donorUnits } = transferAmounts(entry, slot, counterpartSlot, raw)
  if (newUnits === target.units) throw new Error('noChange')
  const dates = sourceFields(source).filter(node => node.key === entry.date)
  const date = dates[entry.ordinal]
  if (dates.length !== 1 || date?.operator !== '=' || !date.children) throw new Error('unsupportedSource')
  return [[target, newUnits], [donor, donorUnits]].map(([seed, units]) => {
    const { start, end, text } = findSpan(date, seed)
    return { from: start, to: end, insert: formatRatio(units, text) }
  }).sort((left, right) => left.from - right.from)
}

export function supportDiagnostics(source, dates, translate) {
  const ambiguous = dates.filter(entry => entry.reason || entry.ambiguousSlots.size)
  if (!ambiguous.length) return []
  const fields = sourceFields(source)
  return ambiguous.flatMap(entry => {
    const date = fields.filter(node => node.key === entry.date)[entry.ordinal]
    if (!date) return []
    const reason = entry.reason || 'unsupportedSource'
    return [{ severity: 'warning', code: reason, message: translate(reason),
      range: { from: date.value.start, to: date.value.end } }]
  })
}
