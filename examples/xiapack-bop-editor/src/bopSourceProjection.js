import { documentAffectedObjectBindings } from "@xiadev/extension-sdk"
import { extractBopDocument, pathKey } from "./astModel.js"
import { hydrateRangeIcons } from "./bopRangeIcons.js"
import { findSourceNode, readSourceBlock } from '@xiadev/extension-sdk'
import { bopAddress, projectBopSchema } from './bopSchema.js'

export const allBopRanges = bop => [...bop.ranges, ...bop.sides.flatMap(side => side.ranges)]

export function hydrateBlockSources(item, source, mapped) {
  item.blockSources = Object.fromEntries(item.scriptFields.map(field => [field,
    readSourceBlock(source, findSourceNode(mapped, [...bopAddress(item.sourcePath), { key: field, occurrence: 0 }]))]))
}

export function hydrateBopSource(bop, source, mapped) {
  const ranges = allBopRanges(bop)
  for (const item of [...bop.sides, ...ranges]) hydrateBlockSources(item, source, mapped)
  for (const range of ranges) hydrateRangeIcons(range, bop, source, mapped)
}

export function hydrateBopDocuments(bops, source, mapped) {
  for (const bop of bops) hydrateBopSource(bop, source, mapped)
}

export function loadBopSnapshot(state, bops) {
  state.bops = bops
  hydrateBopDocuments(bops, state.current.content, state.current.sourceNodes)
  state.activeBopIndex = 0
  state.previewSides = {}
  state.selection = 'overview'
  state.mode = bops.length ? 'visual' : 'source'
  state.saving = false
  state.sourceOutOfSync = false
  state.status = ''
}

export function selectionExists(bop, selection) {
  if (!bop || selection === "overview") return Boolean(bop)
  return [...bop.sides, ...allBopRanges(bop)].some(item => pathKey(item.sourcePath) === selection)
}

export async function validateBopSource({ state, rpc, view, documentBinding, t, decisionLinks }) {
  if (!state.current) return
  try {
    const owner = state.current, content = owner.content
    const parsed = await projectBopSchema(rpc, owner)
    if (state.current !== owner || owner.content !== content) return
    const selectedPath = state.bops[state.activeBopIndex]?.sourcePath
    const selection = state.selection
    owner.ast = parsed.ast
    owner.sourceNodes = parsed.sourceNodes
    state.bops = extractBopDocument(parsed.ast)
    for (const bop of state.bops) bop.objectKey = documentBinding?.objectKey('balance_of_power', { id: bop.id, sourceOccurrence: bop.sourcePath[0].ordinal })
    state.activeBopIndex = Math.max(0, selectedPath ? state.bops.findIndex(bop => pathKey(bop.sourcePath) === pathKey(selectedPath)) : 0)
    hydrateBopDocuments(state.bops, owner.content, parsed.sourceNodes)
    state.selection = selectionExists(state.bops[state.activeBopIndex], selection) ? selection : 'overview'
    state.sourceOutOfSync = false
    state.status = t('scriptValid')
    view.applyDocumentChanges(state, [], { selectedObjectChanged: selection !== state.selection })
    view.updateDirty(state)
    view.syncPicker?.(state)
    decisionLinks.refresh()
  } catch (error) {
    state.status = t('scriptInvalid', { error: error.message })
    view.updateDirty(state)
  }
}

export function restoreBopSource({ state, view, documentBinding, document, owner, location }) {
  let selection = state.selection
  const selected = state.bops[state.activeBopIndex]
  owner.content = documentBinding.applySourceChanges(owner.content, document)
  const failed = document.affected?.find(affected => affected.projectionError)
  if (failed) {
    state.sourceOutOfSync = true; view.applyDocumentChanges(state, [])
    throw Object.assign(Error(failed.projectionError), { projectionOnly: true })
  }
  if(!document.supportingOnly) { owner.ast = null; owner.sourceNodes = null }
  const bindings=documentAffectedObjectBindings(state.bops,document.affected||[],'balance_of_power'),replacements=new Map(),created=[]
  let selectedAfter=selected
  for (const {effect:affected,beforeObject} of bindings) {
    if (document.identitiesOnly) { if(beforeObject)beforeObject.objectKey=affected.objectKey; continue }
    if (affected.action === 'delete') { if(beforeObject)replacements.set(beforeObject,null);if(beforeObject===selected)selectedAfter=null;continue }
    if (!Array.isArray(affected.updatedDto?.ast) || typeof affected.updatedDto.source !== 'string') throw Error('XIAPACK_DOCUMENT_OBJECT_DTO_REQUIRED')
    const bop = extractBopDocument(affected.updatedDto.ast).find(item => item.id === affected.objectId)
    if (!bop) throw Error('XIAPACK_DOCUMENT_OBJECT_DTO_REQUIRED')
    const ranges = allBopRanges(bop)
    hydrateBopSource(bop, affected.updatedDto.source, affected.updatedDto.sourceNodes)
    bop.objectKey = affected.objectKey
    if(!Number.isInteger(affected.updatedDto.sourceOccurrence))throw Error('XIAPACK_DOCUMENT_SOURCE_IDENTITY_REQUIRED')
    const root={key:bop.id,ordinal:affected.updatedDto.sourceOccurrence}
    bop.sourcePath[0]=root
    for(const item of [...bop.sides,...ranges])item.sourcePath[0]=root
    if(beforeObject)replacements.set(beforeObject,bop);else created.push(bop)
    if(beforeObject===selected)selectedAfter=bop
  }
  if(!document.identitiesOnly)state.bops=[...state.bops.flatMap(bop=>replacements.has(bop)?replacements.get(bop)?[replacements.get(bop)]:[]:[bop]),...created]
  const restored = location && state.bops.find(bop => bop.objectKey === location.objectKey)
  if (restored) { selectedAfter = restored; selection = location.selection }
  state.activeBopIndex = Math.max(0, state.bops.indexOf(selectedAfter))
  state.selection = selectionExists(state.bops[state.activeBopIndex], selection) ? selection : 'overview'
  state.sourceOutOfSync = false; state.status = ''
  if (document.supportingOnly && !bindings.length) view.updateDirty(state)
  else view.applyDocumentChanges(state, document.affected || [], { selectedObjectChanged: selected?.objectKey !== state.bops[state.activeBopIndex]?.objectKey })
  if (location) view.restoreViewport?.(location.viewport)
}
