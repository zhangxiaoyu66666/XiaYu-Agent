import { readBopEditorContext } from './api2-context.js'
import { createApp } from './app.js'
import { createTranslator } from './i18n.js'
import { createRpc } from './rpc.js'

const OPEN_COMMAND = 'dev.example.hoi4-bop-editor.open'
const SOURCE_EXPORTER = 'dev.example.hoi4-bop-editor.source'
const rpc = createRpc()
let closed = false
let dispose = () => rpc.dispose()
let translate = createTranslator(globalThis.navigator?.language)
window.addEventListener('pagehide', () => {
  closed = true
  dispose()
}, { once: true })

async function start() {
  if (rpc.role === 'command') {
    rpc.registerCommand(OPEN_COMMAND, () => ({ refreshFiles: true }))
    return
  }

  const { context, features } = await readBopEditorContext(rpc)
  if (closed) return
  translate = createTranslator(context.language)
  const { installXiapackFluentTheme } = await import('@xiadev/extension-sdk/fluent')
  if (closed) return
  const releaseTheme = installXiapackFluentTheme()
  dispose = () => { releaseTheme(); rpc.dispose() }
  const app = createApp({
    rpc, translator: translate, projectLanguage: context.projectLanguage,
    supportsEmbeddedScriptEditor: context.supportsEmbeddedScriptEditor === true,
    supportsScriptFieldAi: context.supportsScriptFieldAi === true,
    decisionFeatures: features,
    presentation: {
      localisation: context.supportsLocalisationEditor === true,
      picker: context.supportsGfxSpritePicker === true,
      preview: context.supportsGfxSpritePreviews === true,
      gamePreview: context.supportsGameGuiPreview === true,
    },
  })
  dispose = () => { app.dispose(); releaseTheme(); rpc.dispose() }

  const ready = app.start({ file: context.file || '', documentDraft: context.documentDraft ?? null })
  rpc.onCommandResult(async ({ commandId, result }) => {
    if (commandId !== OPEN_COMMAND || result?.refreshFiles !== true) return
    await ready
    if (!closed) app.runCommand(commandId)
  })
  rpc.onExporter(async exporterId => {
    if (exporterId !== SOURCE_EXPORTER) return
    await ready
    if (closed) return
    const { content, suggestedName } = await app.exportCurrentSource()
    if (closed) return
    let bytes = ''
    for (const byte of new TextEncoder().encode(content)) bytes += String.fromCharCode(byte)
    await rpc('exporter.produce', { exporterId, suggestedName, base64: btoa(bytes) })
  })
  await ready
}

void start().catch(error => {
  dispose()
  const status = document.querySelector('[data-file-status]')
  if (status) status.textContent = translate.t('openFailed', { error: String(error?.message ?? error) })
  console.error('[bop] startup', error)
})
