import { extractBopDocument } from "./astModel.js"
import { projectBopSchema } from './bopSchema.js'

export async function resolveBopSnapshot(rpc, snapshot) {
  const parsed = Array.isArray(snapshot?.ast) && Array.isArray(snapshot.sourceNodes) ? snapshot
    : await projectBopSchema(rpc, snapshot)
  return {
    snapshot: { ...snapshot, ast: parsed.ast, sourceNodes: parsed.sourceNodes },
    bops: extractBopDocument(parsed.ast),
  }
}
