import { pathKey } from "./astModel.js"
import { isLiteralBopSprite } from "./bopRangeIcons.js"

function rangeAtInitialValue(bop, left, right) {
  const value = Number(bop.initialValue || 0)
  const side = value < 0 ? left : value > 0 ? right : null
  const ranges = [...bop.ranges, ...(side?.ranges ?? [])]
  const containing = ranges.filter(range => value >= Number(range.min) &&
    (value < Number(range.max) || (value === 1 && Number(range.max) === 1)))
  return containing.length === 1 ? containing[0] : null
}

export function bopGameGuiPreviewTarget(state) {
  const bop = state.bops[state.activeBopIndex]
  if (!bop || state.sourceOutOfSync || !state.current?.file) return null
  const name = id => state.gameLocalisations?.[id.toLowerCase()] ?? id
  const left = bop.sides.find(side => side.id && side.id === bop.leftSide)
  const right = bop.sides.find(side => side.id && side.id === bop.rightSide)
  const range = rangeAtInitialValue(bop, left, right)
  const bindings = [{ control: "power_balance_name", text: name(bop.id) },
    { control: "power_balance_value", sprite: "GFX_bop_bar_bg" }]
  if (range?.id) bindings.push({ control: "active_range_name", text: name(range.id) })
  for (const [control, side] of [["left_power_icon", left], ["right_power_icon", right]]) {
    if (!side) continue
    const sprite = range?.iconsBySide?.get(side.id)?.on_activate?.value || side.icon
    if (isLiteralBopSprite(sprite)) bindings.push({ control, sprite })
  }
  return {
    file: "interface/powerbalanceview.gui", window: "powerbalanceview",
    label: name(bop.id), objectKey: `${state.current.file}/${pathKey(bop.sourcePath)}`, bindings,
  }
}

export function createBopGameGuiPreview(api) {
  let disposed = false
  let signature = "null", pending, publishing = false

  function update(state) {
    if (!api || disposed) return
    const target = bopGameGuiPreviewTarget(state)
    const next = JSON.stringify(target)
    if (signature === next) return
    signature = next
    pending = { target, signature }
    if (!publishing) void publish()
  }

  async function publish() {
    publishing = true
    try {
      while (pending && !disposed) {
        const request = pending
        pending = undefined
        try { await api.setPreview(request.target) }
        catch (error) {
          if (request.signature === signature) signature = undefined
          if (!disposed) console.warn("[bop] game GUI preview", String(error?.message || "").split(":")[0])
        }
      }
    } finally { publishing = false }
  }

  return { update, dispose() { disposed = true; pending = undefined } }
}
