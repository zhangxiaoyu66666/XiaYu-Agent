import { findItem } from './astModel.js'
import { choiceLabel, displayName } from './bopLocalisations.js'

export function createBopInspectorMarkup({ t, artwork, escapeHtml, dropdown }) {
  function inspectorMarkup(state, bop, selection) {
    const item = findItem(bop, selection)
    if (item.kind === "bop") {
      return panel(t("overview"), displayName(state, bop.id), bop.id, [
        artwork.localisation(state, item),
        field(t("initialValue"), "initialValue", bop.initialValue, "number"),
        sideField(state, bop, 'leftSide'),
        sideField(state, bop, 'rightSide'),
        field(t("decisionCategory"), "decisionCategory", bop.decisionCategory),
      ])
    }
    if (item.kind === "side") {
      return panel(t("side"), displayName(state, item.id), item.id, [
        artwork.localisation(state, item),
        field(t("id"), "id", item.id),
        artwork.sideIcon(state, item),
        ...(item.scriptFields ?? []).map(key => blockEditorMarkup(t(key === 'on_activate' ? 'onActivate' : 'onDeactivate'), key, item.blockSources?.[key])),
      ])
    }
    return panel(t("range"), displayName(state, item.id), item.id, [
      artwork.localisation(state, item),
      field(t("id"), "id", item.id),
      `<div class="field-grid">${field(t("minimum"), "min", item.min, "number")}${field(t("maximum"), "max", item.max, "number")}</div>`,
      `<div data-bop-range-icons>${artwork.rangeIcons(state, bop, item)}</div>`,
      blockEditorMarkup(t("modifiers"), "modifier", item.blockSources?.modifier),
      blockEditorMarkup(t("onActivate"), "on_activate", item.blockSources?.on_activate),
      blockEditorMarkup(t("onDeactivate"), "on_deactivate", item.blockSources?.on_deactivate),
    ])
  }

  function panel(kicker, title, rawId, content) {
    return `<header><small>${escapeHtml(kicker)}</small><h2 data-bop-localisation-key="${escapeHtml(rawId)}">${escapeHtml(title || "—")}</h2><code data-raw-id ${title && title !== rawId ? "" : "hidden"}>${escapeHtml(rawId)}</code></header><form class="inspector-form">${content.join("")}</form>`
  }

  function field(label, key, value, kind = "text") {
    return `<label><span>${escapeHtml(label)}</span><input type="${kind === "number" ? "number" : "text"}" ${kind === "number" ? 'min="-1" max="1" step="0.01"' : ""} value="${escapeHtml(value)}" data-field="${key}" data-kind="${kind}"></label>`
  }

  function sideField(state, bop, key) {
    const id = bop[key]
    const choices = [...new Set([id, ...bop.sides.map(side => side.id)].filter(Boolean))]
    if (choices.length < 2 || !id) return field(t(key), key, id)
    return dropdown(t(key), `data-field="${key}" data-kind="text"`, id,
      choices.map(value => ({ value, label: choiceLabel(state, value) })))
  }

  function blockEditorMarkup(label, key, value) {
    const source = String(value ?? "")
    const count = scriptLineCount(source)
    return `<details class="effect-editor" open>
      <summary><span>${escapeHtml(label)}</span><small>${escapeHtml(count ? t("fields", { count }) : t("emptyBlock"))}</small></summary>
      <div data-effect-block="${escapeHtml(key)}" data-script-label="${escapeHtml(label)}">
        <div data-script-control hidden></div>
        <fluent-textarea appearance="outline" aria-label="${escapeHtml(label)}" data-script-fallback></fluent-textarea>
      </div>
    </details>`
  }
  return inspectorMarkup
}

export function scriptLineCount(value) {
  return value.split("\n").filter(line => line.trim() && !line.trimStart().startsWith("#")).length
}
