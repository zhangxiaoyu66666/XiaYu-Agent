// The public AST has no offsets. This cursor follows the source's field order
// to locate original UTF-16 scalar spans. Semantics and validation use the host AST.
function* scan(source) {
  const tokens = /(?:[\s\uFEFF]+|#[^\r\n]*)|"(?:\\[\s\S]|[^"\\])*"|[{}]|[=<>!?]+|[^\s\uFEFF#{}"=<>!?]+|./gy
  for (let match = tokens.exec(source); match; match = tokens.exec(source)) {
    const [text] = match
    if (!text.trim() || text.startsWith('#')) continue
    yield { text, start: match.index, end: tokens.lastIndex }
  }
}

function isAtom(token) {
  return token && !/^[{}=<>!?]$/.test(token.text[0]) && token.text !== '"'
}

function keyText(token) {
  return token.text.startsWith('"') ? token.text.slice(1, -1) : token.text
}

export function sourceFields(source) {
  const stream = scan(source)
  let lookahead = stream.next().value
  function take() {
    const token = lookahead
    lookahead = stream.next().value
    return token
  }

  function fields(inBlock, depth) {
    if (depth > 200) throw new Error('unsupportedSource')
    const result = []
    while (lookahead) {
      const key = take()
      if (key.text === '}') {
        if (!inBlock) throw new Error('unsupportedSource')
        return result
      }
      if (key.text === '{') {
        fields(true, depth + 1)
        continue
      }
      if (!isAtom(key) || !/^[=<>!?]+$/.test(lookahead?.text ?? '')) continue
      const operator = take().text
      const value = take()
      if (!value || value.text === '}') throw new Error('unsupportedSource')
      const item = { key: keyText(key), operator, value }
      if (value.text === '{') item.children = fields(true, depth + 1)
      else if (lookahead?.text === '{') {
        // Clausewitz also has tagged blocks such as rgb { ... }.
        take()
        item.children = fields(true, depth + 1)
      }
      result.push(item)
    }
    if (inBlock) throw new Error('unsupportedSource')
    return result
  }

  return fields(false, 0)
}

export function replaceSpans(source, replacements) {
  let result = source
  for (const { start, end, text } of replacements.sort((first, second) => second.start - first.start)) {
    result = result.slice(0, start) + text + result.slice(end)
  }
  return result
}
