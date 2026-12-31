export async function inspectSourceFile(rpc, file, offset = 0) {
  return rpc("hoi4.source.inspect", {
    file,
    offset: Math.max(0, Number(offset) || 0),
  })
}

export async function diagnoseSourceFile(rpc, file) {
  const response = await rpc("hoi4.source.diagnostics", { file })
  return Array.isArray(response?.diagnostics) ? response.diagnostics : []
}
