import { createXiapackRpcClient } from '@xiadev/extension-sdk'
import {
  syncProgressRing,
  installXiapackFluentTheme,
} from '@xiadev/extension-sdk/fluent'

const commandId = 'dev.example.workbench.copy-csv'
const copy = {
  en: { choose: 'Choose CSV', export: 'Save a copy', close: 'Close', filter: 'CSV files',
    failed: 'The file operation failed.', saved: 'Saved' },
  zh: { choose: '选择 CSV', export: '另存副本', close: '关闭', filter: 'CSV 文件',
    failed: '文件操作失败。', saved: '已保存' },
}

const client = createXiapackRpcClient()
const removeTheme = installXiapackFluentTheme()
window.addEventListener('pagehide', () => { removeTheme(); client.dispose() }, { once: true })

if (client.role === 'command') {
  client.commands.register(commandId, async (context, { signal }) => {
    const locale = String(context.language ?? document.documentElement.lang).startsWith('zh') ? 'zh' : 'en'
    const labels = copy[locale]
    const choose = document.getElementById('choose')
    const save = document.getElementById('export')
    const close = document.getElementById('close')
    const status = document.getElementById('status')
    document.documentElement.lang = locale
    choose.textContent = labels.choose
    save.textContent = labels.export
    close.textContent = labels.close
    let file
    let busy = false
    let closed = false
    const update = () => {
      choose.disabled = closed || busy
      save.disabled = closed || busy || !file
      syncProgressRing(status, busy && !closed)
    }
    syncProgressRing(status, true)
    const capabilities = await client.host.capabilities().finally(() => syncProgressRing(status, false))
    if (signal.aborted) return null
    if (!capabilities.features.includes('host.pickLocalFile') || !capabilities.features.includes('host.exportFile')) {
      status.textContent = labels.failed
      return null
    }
    const run = action => async () => {
      if (busy || closed || signal.aborted) return
      busy = true
      update()
      try { await action() }
      catch { if (!closed && !signal.aborted) status.textContent = labels.failed }
      finally { busy = false; update() }
    }
    return await new Promise(resolve => {
      const handlers = new AbortController()
      function release(selection) {
        if (!selection?.blobHandle) return
        void client.media.releaseBlob(selection.blobHandle).then(released => {
          if (!released && !signal.aborted) console.debug('csv.release', { released })
        }).catch(error => {
          if (!signal.aborted) console.warn('csv.release', { code: error?.code || error?.name })
        })
      }
      function finish(result) {
        if (closed) return
        closed = true
        handlers.abort()
        release(file)
        update()
        resolve(result)
      }
      choose.addEventListener('click', run(async () => {
        const selection = await client.host.pickLocalFile({ signal: handlers.signal, filters: [{ name: labels.filter, extensions: ['csv'] }] })
        if (selection && !closed && !signal.aborted) {
          if (file?.blobHandle !== selection.blobHandle) release(file)
          file = selection
          status.textContent = selection.name
        } else release(selection)
      }), { signal: handlers.signal })
      save.addEventListener('click', run(async () => {
        if (!file) return
        const content = 'blobHandle' in file ? { blobHandle: file.blobHandle } : { content: file.textPreview }
        const base = file.name?.split(/[\\/]/).at(-1)?.replace(/\.csv$/i, '')
        const suggestedName = base ? base + '-copy.csv' : 'csv-copy.csv'
        const result = await client.host.exportFile({ signal: handlers.signal, suggestedName, format: 'csv', ...content })
        if (result && !closed && !signal.aborted) {
          status.textContent = labels.saved + ' ' + result.name
          finish({ exportedBytes: result.bytes })
        }
      }), { signal: handlers.signal })
      close.addEventListener('click', () => finish(null), { signal: handlers.signal })
      signal.addEventListener('abort', () => finish(null), { once: true, signal: handlers.signal })
      if (signal.aborted) finish(null)
      update()
    })
  })
}
