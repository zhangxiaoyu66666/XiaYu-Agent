import { pathKey } from './astModel.js'

export function balanceTracks(bop, preview = {}) {
  const pick = (role, fallback) => bop.sides.find(side => pathKey(side.sourcePath) === preview[role])
    || bop.sides.find(side => side.id === fallback)
  return [
    { role: 'left', side: pick('left', bop.leftSide) },
    { role: 'neutral', ranges: bop.ranges },
    { role: 'right', side: pick('right', bop.rightSide) },
  ].flatMap(({ role, side, ranges = side?.ranges }) => {
    if (!ranges || role === 'neutral' && !ranges.length) return []
    return [{ role, side, ranges: [...ranges].sort((a, b) => bound(a.min) - bound(b.min) || bound(a.max) - bound(b.max)) }]
  })
}

function bound(value) {
  const number = String(value ?? '').trim() ? Number(value) : NaN
  return Number.isFinite(number) ? number : Infinity
}
