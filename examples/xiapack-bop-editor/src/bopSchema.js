const validatorId = 'dev.example.hoi4-bop-editor.balance-fields'

export function bopAddress(path) {
  return path.map(({ key, ordinal }) => ordinal == null ? { key } : { key, occurrence: ordinal })
}

export function projectBopSchema(rpc, document, edits) {
  return rpc('hoi4.clausewitz.parse', { file: document.file, content: document.content, projectGrammar: true,
    blockSchema: { validatorId, edits } })
}
