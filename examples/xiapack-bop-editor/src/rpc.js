import { createXiapackRpcClient } from "@xiadev/extension-sdk"

export function createRpc(target = parent) {
  const client = createXiapackRpcClient({ target, idPrefix: "bop" })
  const rpc = (method, params = {}) => client.call(method, params)
  rpc.role = client.role
  rpc.ui = client.ui
  rpc.decisions = { ...client.hoi4.decisions, navigate: client.editor.navigate }
  rpc.gfx = client.hoi4.gfx
  rpc.gui = client.hoi4.gui
  rpc.localisation = client.hoi4.localisation
  rpc.onProjectLanguageChanged = client.projectLanguage.onDidChange
  rpc.registerCommand = client.commands.register
  rpc.onCommandResult = (listener) => client.on('command.result', listener)
  rpc.onExporter = (listener) => client.onExporter(listener)
  rpc.bindDocument = options => client.editor.bindDocument(options)
  rpc.onLocalisationChanged = listener => client.hoi4.localisation.onChanged(listener)
  rpc.dispose = () => client.dispose()
  return rpc
}
