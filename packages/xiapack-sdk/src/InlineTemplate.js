// The SDK validator and the host use the same small, non-executable language.
// Values are written to the output once, never parsed as template source.
const invalid = () => { throw Error('XIAPACK_INLINE_TOOL_TEMPLATE_INVALID') }
const overflow = () => { throw Error('XIAPACK_INLINE_TOOL_RESULT_INVALID') }
const encoder = new TextEncoder()
const maxBytes = 32 * 1024
const listKinds = new Set(['state_multi', 'province_multi'])

function compile(template, fields, picker) {
  if (typeof template !== 'string' || !template || template.includes('\0')
    || template.length > 16384 || [...template].length > 8192) invalid()
  const kinds = new Map(fields.map(field => [field.id, field.kind]))
  const root = []
  const stack = [{ body: root }]
  let cursor = 0
  let hasId = false
  while (cursor < template.length) {
    const open = template.indexOf('{{', cursor)
    const text = template.slice(cursor, open === -1 ? template.length : open)
    if (text.includes('}}')) invalid()
    if (text) stack.at(-1).body.push(text)
    if (open === -1) break
    const close = template.indexOf('}}', open + 2)
    if (close === -1) invalid()
    const token = template.slice(open + 2, close).trim()
    cursor = close + 2
    if (picker && token !== 'id') invalid()
    if (token === '/if' || token === '/each') {
      if (stack.length === 1 || stack.pop().op !== token.slice(1)) invalid()
      continue
    }
    const match = /^(?:#(if|each)\s+)?([A-Za-z_][A-Za-z0-9_]{0,63})$/u.exec(token)
    if (!match) invalid()
    const [, op, key] = match
    const current = !op && (key === 'this' || key === 'id') && stack.some(frame => frame.op === 'each')
    if (!current && !(picker && key === 'id') && !kinds.has(key)) invalid()
    if (op === 'each' && !listKinds.has(kinds.get(key))) invalid()
    if (key === 'id') hasId = true
    const node = { op, key, current, body: [] }
    stack.at(-1).body.push(node)
    if (op) {
      if (stack.length > 8) invalid()
      stack.push(node)
    }
  }
  if (stack.length !== 1 || (picker && !hasId)) invalid()
  return root
}

export function validateInlineTemplate(template, fields, { picker = false } = {}) {
  compile(template, fields, picker)
}

function scalar(value) {
  if (value == null) return ''
  if (typeof value === 'boolean') return value ? 'yes' : 'no'
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value !== 'string' || value.includes('\0')) invalid()
  return value
}

function output(indentation) {
  if (typeof indentation !== 'string' || !/^[ \t]*$/u.test(indentation)) invalid()
  let text = ''
  let steps = 0
  function tick() {
    // Bound even empty nested loops independently of the output byte budget.
    if (++steps > 131072) overflow()
  }
  function append(chunk) {
    if (text.length + chunk.length > maxBytes) overflow()
    text += chunk
  }
  function write(nodes, values, current) {
    for (const node of nodes) {
      tick()
      if (typeof node === 'string') {
        append(node)
        continue
      }
      const value = node.current ? current : Object.hasOwn(values, node.key) ? values[node.key] : undefined
      if (node.op === 'each') {
        if (value == null) continue
        if (!Array.isArray(value)) invalid()
        for (const item of value) {
          tick()
          write(node.body, values, scalar(item))
        }
      } else if (node.op === 'if') {
        if (Array.isArray(value) ? value.length : value) write(node.body, values, current)
      } else if (Array.isArray(value)) {
        for (const [index, item] of value.entries()) {
          tick()
          if (index) append(' ')
          append(scalar(item))
        }
      } else append(scalar(value))
    }
  }
  function finish(scope) {
    if (scope) {
      if (!/^[\p{L}\p{N}_:.@^\/-]+$/u.test(scope) || scope.length > 256) invalid()
      const body = text.replace(/\r\n?/gu, '\n').replace(/\n$/u, '')
      text = scope + ' = {\n\t' + body.replace(/\n/gu, '\n\t') + '\n}'
    }
    const lines = text.split(/\r\n?|\n/u)
    if ((lines.length - 1) * indentation.length > maxBytes) overflow()
    const result = lines.join('\n' + indentation)
    if (encoder.encode(result).length > maxBytes) overflow()
    return result
  }
  return { write, append, finish }
}

export function renderInlineTemplate(form, values, indentation = '') {
  const { template, fields, wrapScopeField } = form
  const tree = compile(template, fields, false)
  const result = output(indentation)
  result.write(tree, values)
  if (!wrapScopeField) return result.finish()
  if (!fields.some(field => field.id === wrapScopeField && !listKinds.has(field.kind))) invalid()
  return result.finish(Object.hasOwn(values, wrapScopeField) ? scalar(values[wrapScopeField]) : '')
}

export function renderPickerTemplate(template = '{{id}}', ids, indentation = '') {
  const tree = compile(template, [], true)
  const result = output(indentation)
  for (const [index, id] of ids.entries()) {
    if (index) result.append('\n')
    result.write(tree, { id: scalar(id) })
  }
  return result.finish()
}
