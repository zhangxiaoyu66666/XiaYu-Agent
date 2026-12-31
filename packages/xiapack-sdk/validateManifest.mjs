import { permissionPatterns } from './src/PermissionPatterns.js'
import { isUtf16Boundary } from './src/DocumentSourceEdits.js'
import limits from './schemas/xiapack/runtime-limits.json' with { type: 'json' }
import { readFile } from 'node:fs/promises'
import Ajv2020 from 'ajv/dist/2020.js'
import validRange from 'semver/ranges/valid.js'
import validVersion from 'semver/functions/valid.js'
import { validateImageFieldTemplates } from './src/ImageTemplateContract.js'
import { validateInlineTemplate } from './src/InlineTemplate.js'

const readSchema = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'))

// Cargo uses comma-separated comparisons. npm also accepts unions and hyphen
// ranges, which a host using semver::VersionReq cannot evaluate.
function validDependencyRange(value) {
  if (/[^ -~]/u.test(value)) return false
  const parts = value.trim().split(',').map(part => part.trim())
  if (parts.length === 1 && /^[*xX]$/u.test(parts[0])) return true
  return parts.length <= 32 && parts.every(part => {
    const match = /^((?:[<>]=?|[=~^])? *)([0-9]+(?:\.(?:[0-9]+|[*xX])){0,2})([-+][0-9A-Za-z.+-]+)?$/u.exec(part)
    if (!match) return false
    const identifiers = match[2].split('.')
    if (identifiers.some(id => /^\d/u.test(id) && (/^0\d/u.test(id) || BigInt(id) > 18446744073709551615n))) return false
    // This is a syntax check. npm arithmetic uses JS numbers, whereas the
    // native resolver accepts u64 identifiers and compares the original text.
    const safeCore = identifiers.map(id => id.length >= 15 ? '1' : id).join('.')
    if (match[3]) {
      // Cargo accepts a prerelease or build only after a concrete patch.
      return identifiers.length === 3 && validVersion(safeCore + match[3]) !== null
    }
    return validRange(match[1] + safeCore) !== null
  })
}

// Inline the same published $ref resources used by standalone JSON Schema tools.
// Some SDK consumers inspect particular fields directly, before validation.
export async function readManifestSchema() {
  const root = await readSchema('schemas/xiapack/manifest.schema.json')
  const groups = [root.$defs, root.properties.contributes.properties]
  const refs = groups.flatMap(group => Object.values(group).map(value => value.$ref))
  const files = [...new Set(refs.filter(ref => ref?.includes('.schema.json#')).map(ref => ref.split('#')[0]))]
  const fragments = await Promise.all(files.map(async file => {
    const fragment = await readSchema('schemas/xiapack/' + file)
    return [file, JSON.parse(JSON.stringify(fragment).replaceAll('"manifest.schema.json#/', '"#/')).$defs]
  }))
  const definitions = new Map(fragments)
  for (const group of groups) {
    for (const [key, value] of Object.entries(group)) {
      const [file, name] = value.$ref?.split('#/$defs/') ?? []
      if (!file) continue
      const definition = definitions.get(file)?.[name]
      if (!definition) throw new Error('XIAPACK_UNKNOWN_SCHEMA_REF ' + value.$ref)
      group[key] = definition
    }
  }
  return root
}

export async function loadXiapackManifestValidator() {
  const [schema, modSupport] = await Promise.all([
    readManifestSchema(),
    readSchema('schemas/mod-support.schema.json'),
  ])
  const ajv = new Ajv2020({ strict: false, allErrors: true })
  ajv.addSchema(modSupport)
  const validate = ajv.compile(schema)
  const slotKinds = new Map(schema.$defs.editorSectionSlot.oneOf.map(slot => [slot.const, slot['x-objectKind']]))
  const launchOnly = new Set(schema.$defs.editorSectionSlot.oneOf.filter(slot => slot['x-launchOnly']).map(slot => slot.const))
  return {
    schema,
    assertValid(manifest) {
      if (!validate(manifest)) {
        const toolError = validate.errors.find(error => error.instancePath.startsWith('/contributes/inlineTools/'))
        if (toolError) {
          const tool = manifest.contributes.inlineTools[toolError.instancePath.split('/')[3]]
          throw Error('XIAPACK_INLINE_TOOL_INVALID:' + tool?.id)
        }
        if (manifest?.contributes?.inlineTools?.some?.(tool => tool?.form?.formatter === 'backend')
          && !manifest.backend?.exports?.includes?.('renderInlineTool')) throw Error('XIAPACK_INLINE_TOOL_BACKEND_REQUIRED')
        throw Error(`${manifest?.id ?? 'manifest'}: ${ajv.errorsText(validate.errors)}`)
      }
      validateEditorSections(manifest.contributes, slotKinds, launchOnly)
      validateImageFieldTemplates(manifest.contributes)
      if (manifest.contributes?.editors?.some(editor => editor.mediaReceiver) &&
          !manifest.permissions?.some(permission => permission.capability === 'host.localFile.import')) {
        throw Error('XIAPACK_MEDIA_HANDOFF_INVALID')
      }
      const entries = manifest.contributes ?? {}
      validateAgentTools(manifest, entries)
      if (entries.mapModes?.some(mode => mode.guiPreview)) {
        const grant = manifest.permissions.find(permission => permission.capability === 'project.read')
        const matches = permissionPatterns(grant?.patterns ?? [])
        for (const mode of entries.mapModes) {
          for (const { file } of mode.guiPreview?.layers ?? []) {
            if (!matches(file)) throw Error('XIAPACK_PERMISSION_DENIED: project.read')
          }
        }
      }
      const panels = (entries.editors ?? []).filter(editor => editor.builtin).length
      const fields = (entries.editorFields ?? []).length + (entries.validators ?? []).reduce((count, validator) =>
        count + (validator.scriptFields ?? []).filter(rule => rule.editor).length, 0)
      const completionIds = new Set()
      const scriptCompletions=(entries.scriptCompletions ?? []).reduce((n,entry)=>{
        const { id, insertText, cursorOffset } = entry
        if (completionIds.has(id.toLowerCase())) throw Error('XIAPACK_SCRIPT_COMPLETION_ID_DUPLICATE: ' + id)
        completionIds.add(id.toLowerCase())
        if (cursorOffset !== undefined && (!isUtf16Boundary(insertText, cursorOffset) || insertText.includes('\r'))) {
          throw Error('XIAPACK_SCRIPT_COMPLETION_CURSOR_INVALID: ' + id)
        }
        const range=entry.explanation?.variableArray
        return n+(range?range.end-range.start+1:1)
      },0)
      const counts={...Object.fromEntries(Object.entries(entries).map(([key,items])=>[key,items.length])),editorFields:fields,scriptCompletions}
      if (panels > limits.builtinPanels || Object.entries(counts).some(([key,n])=>!(n<=limits.contributions[key])) ||
          Buffer.byteLength(JSON.stringify(manifest)) > limits.activeManifestBytes) {
        throw Error(manifest.id + ': XIAPACK_ACTIVE_BUDGET_EXCEEDED')
      }
      const dependencies = new Set()
      for (const dependency of manifest.dependsOn ?? []) {
        if (dependencies.has(dependency.id) || !validDependencyRange(dependency.versions)) {
          throw Error('XIAPACK_DEPENDENCY_INVALID: ' + dependency.id)
        }
        dependencies.add(dependency.id)
      }
      const groups = new Map()
      for (const { ribbonGroup } of entries.commands ?? []) {
        if (typeof ribbonGroup !== 'object') continue
        const { id, labels } = ribbonGroup
        const previous = groups.get(id)
        if (previous && (previous['en-US'] !== labels['en-US'] || previous['zh-CN'] !== labels['zh-CN'])) {
          throw Error('XIAPACK_RIBBON_GROUP_CONFLICT: ' + id)
        }
        groups.set(id, labels)
      }
      const templates = new Set()
      for (const item of manifest.contributes?.textTemplates ?? []) {
        if (templates.has(item.id)) throw Error('XIAPACK_TEXT_TEMPLATE_INVALID: ' + item.id)
        templates.add(item.id)
      }
      const ids = new Set()
      for (const tool of manifest.contributes?.inlineTools ?? []) {
        const id = tool.id.toLowerCase()
        if (!tool.id.startsWith(manifest.id + '.')) throw Error('XIAPACK_INLINE_TOOL_ID_INVALID:' + tool.id)
        if (ids.has(id)) throw Error('XIAPACK_INLINE_TOOL_DUPLICATE:' + tool.id)
        ids.add(id)
        validateInlineTool(tool)
      }
      for (const kind of ['providers', 'auditors', 'mapModes', 'tutorials', 'textSymbols', 'runtimeEvaluators', 'localisationReferences', 'localisationConflicts']) {
        const seen = new Set()
        for (const item of manifest.contributes?.[kind] ?? []) {
          const key = item.id.toLowerCase()
          if (kind === 'localisationConflicts' && item.keyPattern === item.conflictsWith) throw Error('XIAPACK_CONFLICT_PATTERN_INVALID')
          if (!item.id.startsWith(manifest.id + '.') || seen.has(key)) throw Error('XIAPACK_CONTRIBUTION_ID_INVALID: ' + item.id)
          seen.add(key)
        }
      }
    },
  }
}

function validateAgentTools(manifest, entries) {
  const ids = new Set()
  for (const tool of entries.agentTools ?? []) {
    const invalid = () => { throw Error('XIAPACK_AGENT_TOOL_INVALID: ' + tool.id) }
    if (!tool.id.startsWith(manifest.id + '.') || ids.has(tool.id)) invalid()
    ids.add(tool.id)
    const games = tool.games ?? manifest.games
    if (games.some(game => game !== game.trim() || !manifest.games.includes(game))) invalid()
    if (tool.runtime.type === 'objectProvider') {
      const provider = entries.objectProviders.find(item => item.id === tool.runtime.providerId)
      if (!provider?.id.startsWith(manifest.id + '.') || provider.source !== 'hoi4-ast-jsonpath'
          || games.some(game => game !== 'hoi4')) invalid()
      const grant = manifest.permissions.find(permission => permission.capability === 'project.read')
      if (!grant?.patterns?.length) invalid()
      permissionPatterns(grant.patterns)
    }
    const schema = tool.inputSchema
    if (Buffer.byteLength(JSON.stringify(schema)) > 16384) invalid()
    const pending = [schema]
    while (pending.length) {
      const current = pending.pop()
      if (!current || typeof current !== 'object') continue
      if (Object.hasOwn(current, '$id') || Object.hasOwn(current, '$dynamicRef')
          || Object.hasOwn(current, '$recursiveRef') || Object.hasOwn(current, '$vocabulary')
          || (Object.hasOwn(current, '$ref') && !current.$ref?.startsWith?.('#/'))
          || (Object.hasOwn(current, '$schema') && current.$schema !== 'https://json-schema.org/draft/2020-12/schema')) invalid()
      pending.push(...Object.values(current))
    }
    new Ajv2020({ strict: false }).compile(schema)
  }
}

function validateInlineTool(tool) {
  if (tool.insertTemplate !== undefined) validateInlineTemplate(tool.insertTemplate, [], { picker: true })
  if (!tool.form) return
  const { fields, template, wrapScopeField } = tool.form
  const ids = new Set()
  const invalid = () => { throw Error('XIAPACK_INLINE_TOOL_INVALID:' + tool.id) }
  for (const field of fields) {
    if (ids.has(field.id)) invalid()
    ids.add(field.id)
    if (field.kind === 'number' && (field.min > field.max || field.default < field.min || field.default > field.max)) invalid()
    if (field.kind === 'select') {
      const options = new Set(field.options.map(option => option.value))
      if (options.size !== field.options.length || (field.default !== undefined && !options.has(field.default))) invalid()
    }
  }
  if (wrapScopeField !== undefined && !fields.some(field => field.id === wrapScopeField && !field.kind.endsWith('_multi'))) {
    throw Error('XIAPACK_INLINE_TOOL_TEMPLATE_INVALID')
  }
  if (template !== undefined) validateInlineTemplate(template, fields)
}

function validateEditorSections(contributes, slotKinds, launchOnly) {
  const editors = contributes?.editors ?? []
  const editorsById = new Map(editors.map(editor => [editor.id, editor]))
  const sectionTargets = new Set()
  for (const item of contributes?.implementations ?? []) {
    for (const route of item.routes ?? []) {
      if (!route.action || route.action === 'builtin') continue
      const editor = editorsById.get(route.target)
      const kind = route.action === 'section' ? 'editor-section' : 'scene'
      const valid = route.action === 'editor'
        ? editor && editor.fileOpenMode !== 'augment'
        : contributes.implementations.some(other => other.kind === kind && other.id === route.target)
      if (!valid) throw Error('XIAPACK_OPENING_TARGET_INVALID: ' + item.id)
    }
    if (item.kind !== 'editor-section') continue
    if (launchOnly.has(item.target)) throw Error('XIAPACK_SECTION_OBJECT_KIND_MISMATCH: ' + item.id)
    const editor = editorsById.get(item.implementation)
    if (editor?.fileOpenMode !== 'augment') throw Error('XIAPACK_SECTION_REQUIRES_AUGMENT_EDITOR: ' + item.id)
    if (editor.fileKinds && !editor.fileKinds.includes(slotKinds.get(item.target))) {
      throw Error('XIAPACK_SECTION_OBJECT_KIND_MISMATCH: ' + item.id)
    }
    sectionTargets.add(item.target)
  }
  for (const editor of editors) {
    if (editor.launchFrom?.some(slot => !sectionTargets.has(slot)
      && !(launchOnly.has(slot) && editor.fileOpenMode === 'standalone'))) {
      throw Error('XIAPACK_LAUNCH_SLOT_INVALID: ' + editor.id)
    }
  }
}
