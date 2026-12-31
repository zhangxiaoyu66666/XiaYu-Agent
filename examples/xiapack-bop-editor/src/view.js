import { syncProgressLabel } from '@xiadev/extension-sdk/ui-controls'
import { analyzeRanges, findItem, pathKey } from "./astModel.js"
import { createBopScriptControls } from "./bopScriptEditor.js"
import { createSourcePreview } from "./bopSourcePreview.js"
import { balanceTracks } from './bopAxisLayout.js'
import { renderDecisionLinks } from './bopDecisionLinksView.js'
import { createBopPresentationMarkup } from "./bopPresentationView.js"
import { createBopInspectorMarkup, scriptLineCount } from "./bopInspectorMarkup.js"
import { createBopSpritePreviews } from "./bopSpritePreviews.js"
import { createBopGameGuiPreview } from "./bopGameGuiPreview.js"
import { choiceLabel, displayName, decorateBopLabels, decorateBopPicker } from "./bopLocalisations.js"
import { fluentDropdownValue, setFluentDropdownValue, updateFluentDropdownOptions } from '@xiadev/extension-sdk/dropdown'
import { readFluentTextControlValue, writeFluentTextControlValue } from "@xiadev/extension-sdk/native-controls"

export function createView({ t, handlers, scriptUi, supportsScriptFieldAi, presentation = {}, gfxPreviewApi, gamePreviewApi }) {
  const elements = {
    title: document.querySelector("[data-title]"),
    refresh: document.querySelector("[data-refresh]"),
    search: document.querySelector("[data-file-search]"),
    fileStatus: document.querySelector("[data-file-status]"),
    fileList: document.querySelector("[data-file-list]"),
    empty: document.querySelector("[data-empty-state]"),
    emptyTitle: document.querySelector("[data-empty-title]"),
    emptyBody: document.querySelector("[data-empty-body]"),
    editor: document.querySelector("[data-editor]"),
    fileName: document.querySelector("[data-file-name]"),
    editorStatus: document.querySelector("[data-editor-status]"),
    picker: document.querySelector("[data-bop-picker]"),
    axis: document.querySelector("[data-axis]"),
    decisionLinks: document.querySelector('[data-decision-links]'),
    inspector: document.querySelector("[data-inspector]"),
    visual: document.querySelector("[data-visual-workspace]"),
    visualNotice: document.querySelector("[data-visual-notice]"),
    sourceWorkspace: document.querySelector("[data-source-workspace]"),
    sourceNotice: document.querySelector("[data-source-notice]"),
    source: document.querySelector("[data-source]"),
    sourceBox: document.querySelector("[data-source-box]"),
    modes: [...document.querySelectorAll("[data-mode]")],
  }

  const scripts = createBopScriptControls({ scriptUi, handlers, supportsScriptFieldAi })
  let opening = false
  let keepSource = false
  const sourcePreview = createSourcePreview(elements.sourceBox, () => { if (opening) keepSource = true })
  const artwork = createBopPresentationMarkup({ t, escapeHtml, dropdown, choiceLabel, availability: presentation })
  const inspectorMarkup = createBopInspectorMarkup({ t, artwork, escapeHtml, dropdown })
  const previews = createBopSpritePreviews(gfxPreviewApi, [elements.axis, elements.inspector])
  const gamePreview = createBopGameGuiPreview(gamePreviewApi)
  applyStaticCopy()
  bindEvents()

  function applyStaticCopy() {
    document.documentElement.lang = t.locale
    elements.title.textContent = t("title")
    elements.refresh.textContent = "↻"
    elements.refresh.ariaLabel = t("refresh")
    elements.search.placeholder = t("searchFiles")
    elements.emptyTitle.textContent = t("noSelectionTitle")
    elements.emptyBody.textContent = t("noSelectionBody")
    document.querySelector("[data-bop-label]").textContent = t("bop")
    elements.modes.forEach((button) => {
      button.textContent = t(button.dataset.mode)
    })
    elements.sourceNotice.textContent = t("sourceNotice")
    elements.source.setAttribute("aria-label", t("source"))
  }

  function bindEvents() {
    for (const pane of [elements.axis, elements.inspector]) {
      pane.addEventListener('wheel', () => handlers.navigateViewport?.(), { passive: true })
      pane.addEventListener('pointerdown', () => handlers.navigateViewport?.())
      pane.addEventListener('keydown', event => {
        if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.key)) handlers.navigateViewport?.()
      })
    }
    elements.refresh.addEventListener("click", handlers.refreshFiles)
    elements.search.addEventListener("input", () => handlers.search(elements.search.value))
    elements.fileList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-file]")
      if (button) handlers.openFile(button.dataset.file)
    })
    elements.picker.addEventListener("change", () => {
      const value = fluentDropdownValue(elements.picker)
      if (value) handlers.selectBop(Number(value))
    })
    elements.modes.forEach((button) => {
      button.addEventListener("click", () => {
        if (opening) { keepSource = true; return }
        handlers.setMode(button.dataset.mode)
      })
    })
    elements.axis.addEventListener("click", (event) => {
      const target = event.target.closest("[data-selection]")
      if (target) handlers.selectItem(target.dataset.selection)
    })
    elements.axis.addEventListener('change', event => {
      const dropdown = event.target.closest('[data-preview-side]')
      if (dropdown) handlers.previewSide(dropdown.dataset.previewSide, fluentDropdownValue(dropdown))
    })
    elements.decisionLinks?.addEventListener('click', event => {
      const item = event.target.closest('[data-decision-action]')
      if (item) void handlers.decisionAction(item.dataset.decisionAction, item.dataset.handle)
    })
    elements.inspector.addEventListener("click", event => {
      const button = event.target.closest("[data-bop-author]")
      if (button) void handlers.authorPresentation(button.dataset.bopAuthor, {
        field: button.dataset.bopAuthorField, input: elements.inspector.querySelector('[data-field="icon"]'),
      })
    })
    elements.inspector.addEventListener("input", (event) => {
      const input = event.target.closest("[data-field]")
      if (input && input.dataset.field !== 'decisionCategory' && input.localName !== 'fluent-dropdown') {
        handlers.editField(input.dataset.field, readFluentTextControlValue(input), input.dataset.kind, input)
      }
    })
    elements.inspector.addEventListener("change", (event) => {
      const side = event.target.closest("[data-bop-icon-side]")
      if (side) {
        handlers.selectRangeIconSide(fluentDropdownValue(side))
        return
      }
      const input = event.target.closest('[data-field]')
      if (input?.dataset.field === 'decisionCategory' || input?.localName === 'fluent-dropdown') {
        handlers.editField(input.dataset.field, input.localName === 'fluent-dropdown' ? fluentDropdownValue(input) : input.value, input.dataset.kind, input)
        return
      }
      const block = event.target.closest("[data-script-fallback]")?.closest("[data-effect-block]")
      if (block) {
        void handlers.editBlock(block.dataset.effectBlock, event.target.value, block)
      }
    })
    elements.source.addEventListener("input", () => {
      if (opening || elements.source.readOnly) return
      scripts.noteSourceInput(elements.sourceBox, elements.source.value)
      handlers.editSource(elements.source.value)
    })
  }

  function renderFiles(files, activeFile, statusText) {
    elements.fileStatus.textContent = statusText
    elements.fileList.replaceChildren(...files.map((file) => {
      const button = document.createElement("button")
      button.type = "button"
      button.dataset.file = file.file
      button.className = file.file === activeFile ? "active" : ""
      const name = document.createElement("strong")
      name.textContent = file.file.split("/").at(-1)
      const path = document.createElement("small")
      path.textContent = file.file
      button.append(name, path)
      return button
    }))
  }

  function showDocument(state) {
    elements.empty.hidden = true
    elements.editor.hidden = false
    elements.fileName.textContent = state.current.file
    for (const button of elements.modes) button.disabled = opening && button.dataset.mode !== "source"
    elements.sourceNotice.textContent = t(opening ? "openingSource" : "sourceNotice")
  }

  function showOpeningSource(state) {
    opening = true
    scripts.release(elements.sourceBox)
    showDocument(state)
    elements.picker.toggleAttribute("disabled", true)
    elements.source.readOnly = true
    setVisibleMode("source")
    updateSource(state)
  }

  function showFile(state) {
    if (opening && keepSource) state.mode = "source"
    opening = false
    keepSource = false
    showDocument(state)
    syncPicker(state)
    renderMode(state)
    renderVisual(state)
    updateDirty(state)
  }

  function syncPicker(state) {
    const choices = state.bops.map((bop, index) => ({ value: String(index), label: choiceLabel(state, bop.id) }))
    elements.picker.toggleAttribute('disabled', choices.length < 2)
    updateFluentDropdownOptions(elements.picker, choices, String(state.activeBopIndex))
    decorateBopPicker(state, elements.picker)
  }

  function setVisibleMode(mode) {
    const sourceMode = mode === "source"
    elements.visual.hidden = sourceMode
    elements.sourceWorkspace.hidden = !sourceMode
    elements.modes.forEach((button) => {
      const active = button.dataset.mode === mode
      button.classList.toggle("active", active)
      button.ariaSelected = String(active)
    })
  }

  function renderMode(state) {
    setVisibleMode(state.mode)
    if (state.mode === "source") updateSource(state)
    else sourcePreview.hide()
    previews.refresh(state)
  }

  function updateSource(state) {
    if (opening) {
      elements.source.hidden = true
      sourcePreview.show(state.current.content)
      return
    }
    if (state.mode !== "source") return
    scripts.update(elements.sourceBox, { value: state.current.content, label: t("source"),
      readOnly: state.current.readOnly === true, preview: sourcePreview })
  }

  function renderVisual(state) {
    gamePreview.update(state)
    scripts.release(elements.inspector)
    const bop = state.bops[state.activeBopIndex]
    if (!bop) {
      elements.axis.innerHTML = `<div class="parse-empty">${escapeHtml(t("parseUnavailable"))}</div>`
      elements.inspector.replaceChildren()
      previews.dispose()
      return
    }
    elements.visualNotice.hidden = !state.sourceOutOfSync
    elements.visualNotice.textContent = state.sourceOutOfSync ? t("sourceOutOfSync") : ""
    elements.axis.innerHTML = axisMarkup(state, bop, state.selection)
    elements.inspector.innerHTML = inspectorMarkup(state, bop, state.selection)
    updateBlockEditors(state, findItem(bop, state.selection))
    decorateBopLabels(state, [elements.axis, elements.inspector])
    previews.refresh(state)
  }

  function refreshArtwork(state, { axis = false, scripts = false } = {}) {
    const bop = state.bops[state.activeBopIndex], item = findItem(bop, state.selection)
    const region = elements.inspector.querySelector("[data-bop-range-icons]")
    if (region && item.kind === "range") {
      const focusSide = document.activeElement?.matches("[data-bop-icon-side]")
      region.innerHTML = artwork.rangeIcons(state, bop, item)
      if (focusSide) region.querySelector("[data-bop-icon-side]")?.focus()
    }
    if (axis) elements.axis.innerHTML = axisMarkup(state, bop, state.selection)
    if (scripts) updateBlockEditors(state, item)
    decorateBopLabels(state, [elements.axis, elements.inspector])
    previews.refresh(state)
    updateDirty(state)
  }

  function updateBlockEditors(state, item) {
    for (const container of elements.inspector.querySelectorAll("[data-effect-block]")) {
      const block = container.dataset.effectBlock
      scripts.update(container, { block, value: item.blockSources?.[block] ?? "", label: container.dataset.scriptLabel,
        objectId: item.id, readOnly: state.sourceOutOfSync || state.current.readOnly === true })
    }
  }

  function updateAfterFieldEdit(state, input, error) {
    input.classList.toggle("invalid", Boolean(error))
    input.setAttribute("aria-invalid", String(Boolean(error)))
    let errorNode = input.parentElement.querySelector(".field-error")
    if (error && !errorNode) {
      errorNode = document.createElement("small")
      errorNode.className = "field-error"
      input.parentElement.append(errorNode)
    }
    if (errorNode) {
      errorNode.textContent = error || ""
      errorNode.hidden = !error
    }
    if (!error) {
      elements.axis.innerHTML = axisMarkup(state, state.bops[state.activeBopIndex], state.selection)
      if (input.dataset.field === "icon") elements.inspector.querySelector("[data-bop-side-preview]").innerHTML = artwork.sprite(findItem(state.bops[state.activeBopIndex], state.selection).icon)
      decorateBopLabels(state, [elements.axis])
      previews.refresh(state)
      updateDirty(state)
    }
  }

  function updateAfterBlockEdit(state, input, error) {
    input.classList.toggle("invalid", Boolean(error))
    input.setAttribute("aria-invalid", String(Boolean(error)))
    input.title = error || ""
    scripts.setInvalid(input, error)
    if (!error) {
      const item = findItem(state.bops[state.activeBopIndex], state.selection)
      const count = scriptLineCount(item.blockSources?.[input.dataset.effectBlock] ?? "")
      input.closest("details")?.querySelector("summary small")?.replaceChildren(count ? t("fields", { count }) : t("emptyBlock"))
    }
    updateDirty(state)
  }

  function updateDirty(state) {
    gamePreview.update(state)
    elements.editorStatus.textContent = state.status || (state.dirty ? t("dirty") : t("clean"))
    elements.editorStatus.classList.toggle("dirty", state.dirty)
  }

  function applyDocumentChanges(state,affected,{resetInputs=false,selectedObjectChanged=false}={}){
    const structure=affected.some(change=>change.action!=='update')
    if(structure || selectedObjectChanged) syncPicker(state)
    const bop=state.bops[state.activeBopIndex],item=bop&&findItem(bop,state.selection)
    if(selectedObjectChanged||!item){renderVisual(state)}
    else {
      for(const input of elements.inspector.querySelectorAll('[data-field]')){
        if(!resetInputs&&input===document.activeElement&&input.getAttribute('aria-invalid')==='true')continue
        const value=String(item[input.dataset.field]??'')
        if (input.localName === 'fluent-dropdown') setFluentDropdownValue(input, value)
        else if(readFluentTextControlValue(input)!==value)writeFluentTextControlValue(input,value)
      }
      const sidePreview = elements.inspector.querySelector("[data-bop-side-preview]")
      if (sidePreview) sidePreview.innerHTML = artwork.sprite(item.icon)
      updateBlockEditors(state, item)
      if (affected.length) elements.axis.innerHTML = axisMarkup(state, bop, state.selection)
      refreshArtwork(state)
    }
    patchLocalisationLabels(state)
    updateSource(state)
    elements.visualNotice.hidden=!state.sourceOutOfSync
    elements.visualNotice.textContent=state.sourceOutOfSync?t('sourceOutOfSync'):''
    updateDirty(state)
  }

  function patchLocalisationLabels(state, keys) {
    gamePreview.update(state)
    if (!keys || state.bops.some(bop => keys.has(bop.id.toLowerCase()))) syncPicker(state)
    decorateBopLabels(state, [elements.axis, elements.inspector, elements.decisionLinks], keys)
  }

  function setBusy(isBusy) {
    elements.refresh.disabled = isBusy
  }

  return {
    setSingleFileMode: (enabled) => {
      document.querySelector("[data-xiapack-sidebar]")?.toggleAttribute("hidden", Boolean(enabled))
    },
    renderFiles,
    showOpeningSource,
    showFile,
    renderMode,
    updateSource,
    renderVisual,
    refreshArtwork,
    setSideIconValue: writeFluentTextControlValue,
    syncPicker,
    focusPreviewSide: role => elements.axis.querySelector(`[data-preview-side="${role}"]`)?.focus(),
    resetPreviewSide(state, role) {
      const side = balanceTracks(state.bops[state.activeBopIndex], state.previewSides).find(track => track.role === role)?.side
      setFluentDropdownValue(elements.axis.querySelector(`[data-preview-side="${role}"]`), side ? pathKey(side.sourcePath) : '')
    },
    renderDecisionLinks: state => {
      renderDecisionLinks(elements.decisionLinks, state, { t, escapeHtml, displayName })
      decorateBopLabels(state, [elements.decisionLinks])
    },
    updateAfterFieldEdit,
    updateAfterBlockEdit,
    updateDirty,
    applyDocumentChanges,
    captureViewport: () => [elements.axis.scrollLeft, elements.axis.scrollTop, elements.inspector.scrollLeft, elements.inspector.scrollTop],
    restoreViewport([axisLeft, axisTop, inspectorLeft, inspectorTop]) {
      elements.axis.scrollLeft = axisLeft; elements.axis.scrollTop = axisTop
      elements.inspector.scrollLeft = inspectorLeft; elements.inspector.scrollTop = inspectorTop
    },
    patchLocalisationLabels,
    setBusy,
    setFileStatus: (message, busy = false) => syncProgressLabel(elements.fileStatus, message, busy),
    flushScripts: scripts.flush,
    resetScripts: scripts.reset,
    dispose: () => { sourcePreview.dispose(); gamePreview.dispose(); previews.dispose(); scripts.release() },
  }

  function axisMarkup(state, bop, selection) {
    const tracks = balanceTracks(bop, state.previewSides)
    const issues = analyzeRanges(bop, tracks.flatMap(track => track.ranges))
    const issueTypes = [...new Set(issues.map((issue) => issue.type))]
    const sideFor = role => tracks.find(track => track.role === role)?.side
    const leftId = sideFor('left')?.id || bop.leftSide
    const rightId = sideFor('right')?.id || bop.rightSide
    const rows = tracks.map(({ side, ranges, role }) => rangeRow(state, side ? displayName(state, side.id) || t('side') : t('neutralRanges'),
      ranges, role, selection, side))
    return `
      <header class="axis-header">
        <div>
          <h2 data-bop-localisation-key="${escapeHtml(bop.id)}">${escapeHtml(displayName(state, bop.id))}</h2>
          <p class="axis-side-names">${artwork.sprite(sideFor("left")?.icon)}<span data-bop-localisation-key="${escapeHtml(leftId)}">${escapeHtml(displayName(state, leftId))}</span> <span>↔</span> ${artwork.sprite(sideFor("right")?.icon)}<span data-bop-localisation-key="${escapeHtml(rightId)}">${escapeHtml(displayName(state, rightId))}</span></p>
        </div>
        <button type="button" class="${selection === "overview" ? "selected" : ""}" data-selection="overview">${escapeHtml(t("overview"))}</button>
      </header>
      ${bop.sides.length && (bop.sides.length > 2 || !sideFor('left') || !sideFor('right')) ? `<div class="bop-side-previews">${['left', 'right'].map(role => {
        const other = sideFor(role === 'left' ? 'right' : 'left')
        const side = sideFor(role)
        return dropdown(t(role === 'left' ? 'previewLeft' : 'previewRight'), `data-preview-side="${role}"`, side ? pathKey(side.sourcePath) : '',
          bop.sides.filter(item => item !== other).map(item => ({ value: pathKey(item.sourcePath), key: item.id, label: choiceLabel(state, item.id) })))
      }).join('')}</div>` : ''}
      <div class="scale-labels"><span>-1</span><span>-0.5</span><span>0</span><span>0.5</span><span>1</span></div>
      <div class="scale-line"><i style="left:25%"></i><i style="left:50%"></i><i style="left:75%"></i></div>
      <div class="range-rows">${rows.join("")}</div>
      ${issueTypes.length ? `<div class="issue-list">${issueTypes.map((type) => `<span>${escapeHtml(t(type))}</span>`).join("")}</div>` : ""}
    `
  }

  function rangeRow(state, label, ranges, role, selection, side) {
    const sideSelection = side ? pathKey(side.sourcePath) : ""
    const localisationKey = side?.id
    return `
      <div class="range-row">
        <button type="button" class="range-label ${selection === sideSelection ? "selected" : ""}" ${sideSelection ? `data-selection="${escapeHtml(sideSelection)}"` : "disabled"}>
          <strong ${localisationKey?`data-bop-localisation-key="${escapeHtml(localisationKey)}"`:''}>${escapeHtml(label)}</strong><small>${escapeHtml(t("ranges", { count: ranges.length }))}</small>
        </button>
        <div class="range-track" data-role="${role}">
          <i class="zero-line"></i>
          ${ranges.map((range) => segmentMarkup(state, range, role, selection, side)).join("")}
        </div>
      </div>
    `
  }

  function segmentMarkup(state, range, role, selection, side) {
    const min = clamp(Number(range.min), -1, 1)
    const max = clamp(Number(range.max), -1, 1)
    const left = ((Math.min(min, max) + 1) / 2) * 100
    const width = Math.max(1.2, (Math.abs(max - min) / 2) * 100)
    const key = pathKey(range.sourcePath)
    return `<button type="button" class="range-segment ${selection === key ? "selected" : ""}" data-role="${role}" data-selection="${escapeHtml(key)}" style="left:${left}%;width:${width}%" title="${escapeHtml(range.id)} ${escapeHtml(range.min)}…${escapeHtml(range.max)}">${artwork.segmentSprites(range, side)}<span data-bop-localisation-key="${escapeHtml(range.id)}">${escapeHtml(displayName(state, range.id) || t("range"))}</span></button>`
  }

  function dropdown(label, attributes, value, choices) {
    return `<label><span>${escapeHtml(label)}</span><fluent-dropdown appearance="outline" aria-label="${escapeHtml(label)}" ${attributes} value="${escapeHtml(value)}"><fluent-listbox>${choices.map(item =>
      `<fluent-option data-bop-localisation-key="${escapeHtml(item.key ?? item.value)}" value="${escapeHtml(item.value)}" ${item.value === value ? 'selected' : ''}>${escapeHtml(item.label)}</fluent-option>`).join('')}</fluent-listbox></fluent-dropdown></label>`
  }


}

function clamp(value, min, max) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : 0
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")
}
