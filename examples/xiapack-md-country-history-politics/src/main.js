import { createXiapackRpcClient } from '@xiadev/extension-sdk'
import { fluentDropdownValue, installXiapackFluentTheme, readFluentTextControlValue,
  updateFluentDropdownOptions, writeFluentTextControlValue } from '@xiadev/extension-sdk/fluent'
import { createPartyBridge } from './bridge.js'
import { mountPartyPanel } from './panel.js'

const client = createXiapackRpcClient()
const releaseTheme = installXiapackFluentTheme()
const cleanup = mountPartyPanel(document, createPartyBridge(client), () => client.editor.context(), {
  options: updateFluentDropdownOptions, value: fluentDropdownValue,
  text: readFluentTextControlValue, setText: writeFluentTextControlValue,
})
window.addEventListener('pagehide', () => {
  cleanup()
  releaseTheme()
  client.dispose()
}, { once: true })
