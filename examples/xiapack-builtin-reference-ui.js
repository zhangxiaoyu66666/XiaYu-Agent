import { createXiapackRpcClient } from '@xiadev/extension-sdk'

export function mountReferenceUi({ commandId, describe }) {
  const client = createXiapackRpcClient()
  const lifetime = new AbortController()
  window.addEventListener('pagehide', () => {
    lifetime.abort()
    client.dispose()
  }, { once: true })
  if (client.role === 'command') {
    client.commands.register(commandId, context => ({ message: describe(context) }))
    return
  }

  const summary = document.getElementById('selected-object-summary')
  let receivedUpdate = false
  const release = client.on('builtin.contextChanged', context => {
    receivedUpdate = true
    summary.textContent = context ? describe(context) : ''
  })
  lifetime.signal.addEventListener('abort', release, { once: true })
  void client.editor.context().then(context => {
    if (!lifetime.signal.aborted && !receivedUpdate && context) summary.textContent = describe(context)
  }).catch(error => {
    if (!lifetime.signal.aborted && !receivedUpdate) console.warn('object.context', { code: error?.code || error?.name })
  })
}
