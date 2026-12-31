import { findSourceNode } from '@xiadev/extension-sdk'
import { bopAddress, projectBopSchema } from './bopSchema.js'

export async function planBopDecisionCreation(rpc, bop, document) {
  const fieldKey = 'decision_category'
  const source = document.content
  const revision = document.revision
  const nodes = document.sourceNodes ?? (await projectBopSchema(rpc, document)).sourceNodes
  const path = bopAddress(bop.sourcePath)
  const object = typeof source === 'string' && findSourceNode(nodes, path)
  if (!object || object.operator !== '=' || object.blockOpen !== object.valueStart || source[object.blockClose] !== '}') {
    throw Error('DECISION_LINK_SOURCE_CHANGED')
  }
  const [binding, duplicate] = object.children.filter(field => field.key.toLowerCase() === fieldKey)
  const [astBinding, ...otherBindings] = bop.decisionCategoryBindings
  if (duplicate || otherBindings.length || (astBinding && astBinding.Scalar !== '') || (binding && (binding.key !== fieldKey
    || binding.operator !== '=' || binding.blockOpen != null || !['', '""'].includes(source.slice(binding.valueStart, binding.valueEnd))))) {
    throw Error('DECISION_LINK_ALREADY_BOUND')
  }
  const id = `${bop.id}_bop_decisions`
  if (!/^[A-Za-z0-9_.-]+$/u.test(id) || id.includes('..')) throw Error('DECISION_LINK_CATEGORY_ID_INVALID')
  const { edits } = await projectBopSchema(rpc, document, [{ path: [...path, { key: fieldKey }],
    change: { kind: 'scalar', value: id } }])
  if (document.revision !== revision || document.content !== source || !edits?.length) throw Error('DECISION_LINK_SOURCE_CHANGED')
  return {
    categoryDefaults: { id, file: `common/decisions/${id}.txt`, registrationFile: `common/decisions/categories/${id}_categories.txt`,
      title: id, icon: 'GFX_decision_category_power_struggle',
      visible: `has_power_balance = { id = ${bop.id} }` },
    companionEdits: { documentId: document.documentId, baseVersion: revision, edits },
  }
}
