import { findSourceNode } from '@xiadev/extension-sdk'
import { bopAddress } from './bopSchema.js'

const effectKey = "set_power_balance_gfx"
export const rangeIconPhases = ["on_activate", "on_deactivate"]
const identifier = /^[\p{L}\p{N}_.-]+$/u
export const isLiteralBopSprite = value => typeof value === "string" && value.length <= 256 && /^GFX_[\p{L}\p{N}_.-]+$/iu.test(value)
const children = (node, key) => node?.children.filter(field => field.key === key) ?? []
const isBlock = node => node?.operator === "=" && Number.isInteger(node.blockOpen)

function scalar(source, node, key) {
  const fields = children(node, key)
  if (fields.length !== 1 || fields[0].operator !== "=" || fields[0].blockOpen !== undefined) return null
  const field = fields[0]
  const raw = source.slice(field.valueStart, field.valueEnd)
  return { field, raw, value: raw.startsWith('"') && raw.endsWith('"') ? raw.slice(1, -1) : raw }
}

export function rangeIcon(source, sourcePath, balance, side, phase, mapped) {
  return readRangeIcon(source, findSourceNode(mapped, bopAddress(sourcePath)), balance, side, phase)
}

function readRangeIcon(source, range, balance, side, phase) {
  const blocks = children(range, phase)
  const block = blocks[0]
  if (!isBlock(range) || blocks.length > 1 || (block && !isBlock(block))) return { editable: false, value: "" }
  let match
  let effectOccurrence
  for (const [occurrence, effect] of children(block, effectKey).entries()) {
    const id = scalar(source, effect, "id")?.value
    const targetSide = scalar(source, effect, "side")?.value
    if (id && identifier.test(id) && id !== balance) continue
    if (targetSide && identifier.test(targetSide) && targetSide !== side) continue
    if (!isBlock(effect) || id !== balance || targetSide !== side || match) return { editable: false, value: "" }
    match = scalar(source, effect, "gfx")
    effectOccurrence = occurrence
    if (!match) return { editable: false, value: "" }
  }
  return { editable: true, block, match, effectOccurrence, value: match?.value ?? "" }
}

export function hydrateRangeIcons(range, bop, source, mapped) {
  const node = findSourceNode(mapped, bopAddress(range.sourcePath))
  range.iconsBySide = new Map(bop.sides.filter(side => side.id).map(side => [side.id,
    Object.fromEntries(rangeIconPhases.map(phase => {
      const { value, editable } = readRangeIcon(source, node, bop.id, side.id, phase)
      return [phase, { value, editable }]
    })),
  ]))
}

export function selectedRangeIconSide(bop, range, selected) {
  const sides = bop.sides.filter(side => side.id)
  const explicit = sides.find(side => side.id === selected)
  if (explicit) return explicit
  const owner = range.sourcePath[1]?.key === "side"
    ? sides.find(side => side.sourcePath[1].ordinal === range.sourcePath[1].ordinal) : undefined
  const hasSprite = side => rangeIconPhases.some(phase => range.iconsBySide?.get(side.id)?.[phase]?.value)
  if (owner && hasSprite(owner)) return owner
  return sides.find(hasSprite) ?? owner ?? sides.find(side => side.id === bop.leftSide) ?? sides[0]
}

export function rangeIconChanges(source, mapped, { sourcePath, bop, side, phase, value }) {
  const targetSide = bop.sides.find(candidate => candidate.id === side)
  if (!rangeIconPhases.includes(phase) || !identifier.test(bop.id) || !targetSide || !identifier.test(side)
    || !isLiteralBopSprite(value)) throw Error("BOP_RANGE_ICON_INVALID")
  const icon = rangeIcon(source, sourcePath, bop.id, side, phase, mapped)
  if (!icon.editable) throw Error("BOP_RANGE_ICON_AMBIGUOUS")
  if (icon.value === value) return []
  const changes = [writeEffect(icon, sourcePath, phase, bop.id, side, value)]
  if (phase === "on_activate" && !icon.match && targetSide.icon) {
    const reset = rangeIcon(source, sourcePath, bop.id, side, "on_deactivate", mapped)
    if (reset.editable && !reset.match) {
      changes.push(writeEffect(reset, sourcePath, "on_deactivate", bop.id, side, targetSide.icon))
    }
  }
  return changes
}

function writeEffect(icon, sourcePath, phase, balance, side, value) {
  const path = [...bopAddress(sourcePath), { key: phase }]
  if (icon.match) {
    return { path: [...path, { key: effectKey, occurrence: icon.effectOccurrence }, { key: 'gfx' }],
      change: { kind: 'scalar', value } }
  }
  if (!isLiteralBopSprite(value)) throw Error('BOP_RANGE_ICON_INVALID')
  return { path: [...path, { key: effectKey }], createParents: true,
    change: { kind: 'appendBlock', body: `id = ${balance} side = ${side} gfx = "${value}"` } }
}
