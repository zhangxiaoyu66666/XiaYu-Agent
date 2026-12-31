import { isLiteralBopSprite } from "./bopRangeIcons.js"

const batchSize = 16

export function createBopSpritePreviews(api, regions) {
  let request

  function dispose() {
    request?.abort.abort()
    request = null
  }

  function refresh(state) {
    if (!api || state.mode !== "visual") return dispose()
    const images = () => regions.flatMap(region => [...region.querySelectorAll("img[data-bop-sprite]")])
    const names = [...new Set(images().map(image => image.dataset.bopSprite).filter(isLiteralBopSprite))].sort()
    const owner = state.current, key = names.join("|")
    const paint = data => {
      for (const image of images()) {
        const url = data.get(image.dataset.bopSprite)
        if (!url) continue
        if (image.getAttribute("src") !== url) image.src = url
        image.hidden = false
      }
    }
    if (request?.owner === owner && request.key === key) {
      paint(request.data)
      return
    }
    const data = request?.owner === owner ? new Map(names.filter(name => request.data.has(name)).map(name => [name, request.data.get(name)])) : new Map()
    dispose()
    if (!names.length) return
    const abort = new AbortController(), flight = { owner, key, abort, data }
    request = flight
    paint(data)
    const missing = names.filter(name => !data.has(name))
    void (async () => {
      for (let offset = 0; offset < missing.length && request === flight; offset += batchSize) {
        const names = missing.slice(offset, offset + batchSize)
        try {
          const result = await api.previewSprites({ names, signal: abort.signal })
          if (request !== flight) return
          for (const sprite of result?.sprites ?? []) {
            if (names.includes(sprite.name) && /^data:image\/png;base64,/u.test(sprite.dataUrl)) data.set(sprite.name, sprite.dataUrl)
          }
          paint(data)
        } catch (error) {
          if (!abort.signal.aborted) console.warn("[bop] sprite previews", String(error?.message || "").split(":")[0])
        }
      }
    })()
  }

  return { refresh, dispose }
}
