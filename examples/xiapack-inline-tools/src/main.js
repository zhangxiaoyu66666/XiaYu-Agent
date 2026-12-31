import { createXiapackRpcClient } from '@xiadev/extension-sdk'
import { installXiapackFluentTheme } from '@xiadev/extension-sdk/fluent'
import { mountStateTooltipWidget } from './StateTooltipWidget.js'

const client = createXiapackRpcClient()
const disposeTheme = installXiapackFluentTheme()
window.addEventListener('pagehide', () => {
  client.dispose()
  disposeTheme()
}, { once: true })

void mountStateTooltipWidget(client)
