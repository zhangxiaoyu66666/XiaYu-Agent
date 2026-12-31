/** Address a parsed field by source occurrence. Nodes come from the host. */
export function findSourceNode(nodes, path) {
  let node
  for (const part of path) {
    const matches = nodes?.filter(value => value.key === part.key) ?? []
    node = part.occurrence == null ? (matches.length === 1 && matches[0].occurrence == null ? matches[0] : null)
      : matches.find((value, index) => (value.occurrence ?? index) === part.occurrence)
    if (!node) return null
    nodes = node.children
  }
  return node ?? null
}

/** Apply the host's UTF-16 plan to the exact candidate it inspected. */
export function applyBlockSchemaEdits(source, edits) {
  let end = 0
  let result = ''
  for (const { from, to, insert } of edits) {
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < end || to < from || to > source.length || typeof insert !== 'string') {
      throw Error('XIAPACK_BLOCK_EDIT_INVALID')
    }
    result += source.slice(end, from) + insert
    end = to
  }
  return result + source.slice(end)
}

export function readSourceBlock(source, node) {
  if (!Number.isInteger(node?.blockOpen) || !Number.isInteger(node.blockClose)) return ''
  const text = source.slice(node.blockOpen + 1, node.blockClose)
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  if (lines.length === 1) return text.trim()
  while (lines.length && !lines[0].trim()) lines.shift()
  while (lines.length && !lines.at(-1).trim()) lines.pop()
  const prefixes = lines.filter(line => line.trim()).map(line => /^[ \t]*/.exec(line)[0])
  let indent = prefixes[0] ?? ''
  for (const prefix of prefixes.slice(1)) while (!prefix.startsWith(indent)) indent = indent.slice(0, -1)
  return lines.map(line => line.startsWith(indent) ? line.slice(indent.length) : line).join('\n')
}
