import { isLiteralBopSprite, rangeIconPhases, selectedRangeIconSide } from "./bopRangeIcons.js"

export function createBopPresentationMarkup({ t, escapeHtml: html, dropdown, choiceLabel, availability }) {
  const writable = state => !state.current.readOnly && !state.current.candidatePreview && !state.sourceOutOfSync
  const button = (action, field, label) =>
    `<fluent-button appearance="outline" type="button" data-bop-author="${action}" data-bop-author-field="${field}">${html(label)}</fluent-button>`

  function sprite(value) {
    return availability.preview && isLiteralBopSprite(value)
      ? `<img class="bop-sprite" data-bop-sprite="${html(value)}" alt="" hidden>`
      : ""
  }

  function localisation(state, item) {
    if (!availability.localisation || !item.id || !writable(state)) return ""
    return `<div class="bop-localisation-actions">
      ${button("localisation", "name", t("editName"))}
      ${button("localisation", "description", t("editDescription"))}
    </div>`
  }

  function sideIcon(state, side) {
    const canEdit = writable(state)
    return `<div class="bop-sprite-field">
      <label><span>${html(t("icon"))}</span>
        <fluent-text-input appearance="outline" data-field="icon" data-kind="text" value="${html(side.icon)}" aria-label="${html(t("icon"))}" ${canEdit ? "" : "disabled"}></fluent-text-input>
      </label>
      <div class="bop-sprite-actions"><span data-bop-side-preview>${sprite(side.icon)}</span>
        ${canEdit && availability.picker ? button("sprite", "icon", t("chooseIcon")) : ""}
      </div>
    </div>`
  }

  function rangeIcons(state, bop, item) {
    const sides = [...new Map(bop.sides.filter(side => side.id).map(side => [side.id, side])).values()]
    const side = selectedRangeIconSide(bop, item, state.rangeIconSide)
    if (!side) return ""
    const settings = item.iconsBySide?.get(side.id)
    const editable = writable(state) && availability.picker
    const hasSprite = sides.some(side => rangeIconPhases.some(phase => item.iconsBySide?.get(side.id)?.[phase]?.value))
    if (!editable && !hasSprite) return ""
    return `<section class="bop-range-icons" aria-label="${html(t("rangeIcons"))}">
      <strong>${html(t("rangeIcons"))}</strong>
      ${sides.length > 1 ? dropdown(t("side"), "data-bop-icon-side", side.id,
        sides.map(side => ({ value: side.id, label: choiceLabel(state, side.id) }))) : ""}
      ${rangeIconPhases.map(phase => {
        const label = t(phase === "on_activate" ? "enterIcon" : "exitIcon")
        const { editable: safe, value = "" } = settings?.[phase] ?? {}
        return `<div class="bop-range-icon">
          <span>${html(label)}</span>
          ${value ? `<div class="bop-sprite-summary">${sprite(value)}<code title="${html(value)}">${html(value)}</code></div>` : ""}
          ${editable && safe ? button("sprite", phase, t("chooseIcon")) : ""}
          ${editable && !safe ? `<small>${html(t("rangeIconInScript"))}</small>` : ""}
        </div>`
      }).join("")}
    </section>`
  }

  function segmentSprites(range, side) {
    const effects = range.iconsBySide
    const values = [effects?.get(side?.id)?.on_activate.value,
      ...[...(effects?.values() ?? [])].map(entry => entry.on_activate.value)]
    return [...new Set(values.filter(isLiteralBopSprite))].slice(0, 2).map(sprite).join("")
  }

  return { sprite, localisation, sideIcon, rangeIcons, segmentSprites }
}
