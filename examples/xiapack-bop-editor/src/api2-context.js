export async function readBopEditorContext(rpc) {
  const capabilities = await rpc('host.getCapabilities')
  if (capabilities?.apiVersion !== '2.0' || !capabilities.games?.includes('hoi4') ||
      !capabilities.features?.includes('host.getCapabilities')) {
    throw Error('XIAPACK_BOP_API_20_REQUIRED')
  }
  return { context: await rpc('host.getContext'), features: capabilities.features }
}
