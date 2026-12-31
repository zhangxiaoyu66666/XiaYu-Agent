// Source edits use the control's UTF-16 coordinates; native converts them with
// the shared source-span boundary. This is an input intent, never a checkpoint.
export function documentSourceEdit(before, after) {
  before = String(before ?? ''); after = String(after ?? '')
  let from = 0, oldEnd = before.length, newEnd = after.length
  while (from < oldEnd && from < newEnd && before.charCodeAt(from) === after.charCodeAt(from)) from++
  while (oldEnd > from && newEnd > from && before.charCodeAt(oldEnd - 1) === after.charCodeAt(newEnd - 1)) { oldEnd--; newEnd-- }
  // Do not split a surrogate pair at either native conversion boundary.
  if (!isUtf16Boundary(before, from)) from--
  if (!isUtf16Boundary(before, oldEnd)) { oldEnd++; newEnd++ }
  return { from, to: oldEnd, insert: after.slice(from, newEnd) }
}

export function applyDocumentSourceRanges(source, ranges, coordinateUnit = 'utf8') {
  return projectDocumentSourceRanges(source, ranges, coordinateUnit).source
}

// A native receipt carries UTF-8 byte spans. Derive the corresponding editor
// edits in the same pass that builds its accepted source text.
export function projectDocumentSourceRanges(source, ranges, coordinateUnit = 'utf8') {
  if (!ranges.length) return { source, edits: [], lineDelta: 0 }
  if (coordinateUnit !== 'utf8') throw Error('DOCUMENT_SOURCE_COORDINATE_INVALID')
  const encoder = new TextEncoder(), decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  const bytes = encoder.encode(source), ordered = [...ranges].sort((left, right) => left.from - right.from)
  const parts = [], edits = []
  let offset = 0, editorOffset = 0, lineDelta = 0
  for (const range of ordered) {
    if(typeof range.text!=='string')throw Error('DOCUMENT_SOURCE_RANGE_TEXT_REQUIRED')
    if (!Number.isSafeInteger(range.from) || !Number.isSafeInteger(range.to) || range.from < offset || range.to < range.from || range.to > bytes.length) throw Error('DOCUMENT_SOURCE_RANGE_INVALID')
    // Native UTF-8 decoding validates that spans do not bisect a code point.
    const before = decoder.decode(bytes.subarray(offset, range.from))
    const removed = decoder.decode(bytes.subarray(range.from, range.to))
    const insert = decoder.decode(encoder.encode(range.text))
    editorOffset += before.length
    const to = editorOffset + removed.length
    edits.push({ from: editorOffset, to, insert })
    lineDelta += newlineCount(insert) - newlineCount(removed)
    parts.push(before, insert)
    offset = range.to
    editorOffset = to
  }
  parts.push(decoder.decode(bytes.subarray(offset)))
  return { source: parts.join(''), edits, lineDelta }
}

function newlineCount(value) {
  let count = 0
  for (let offset = value.indexOf('\n'); offset >= 0; offset = value.indexOf('\n', offset + 1)) count++
  return count
}

// A displayed source fragment follows exact native ranges without parsing or
// retaining an older body. A range that destroys either boundary is a view fault.
export function translateDocumentSourceRange(before,after,selection,ranges,{ownInput=false}={}){
  const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
  const start=encoder.encode(before.slice(0,selection.from)).length,end=encoder.encode(before.slice(0,selection.to)).length
  const ordered=[...ranges].sort((left,right)=>left.from-right.from)
  const translate=(offset,affinity)=>{
    let delta=0
    for(const change of ordered){
      if(offset<change.from)break
      const length=typeof change.text==='string'?encoder.encode(change.text).length:change.text?.kind==='text-reference'&&Number.isSafeInteger(change.text.byteLength)?change.text.byteLength:NaN
      if(!Number.isFinite(length)||length<0)throw Error('DOCUMENT_SOURCE_RANGE_INVALID')
      if(offset===change.from){if(change.from===change.to&&affinity==='after')delta+=length;break}
      if(offset<change.to)throw Error('DOCUMENT_SOURCE_FRAGMENT_BOUNDARY_LOST')
      delta+=length-(change.to-change.from)
    }
    return offset+delta
  }
  const bytes=encoder.encode(after)
  const from=translate(start,ownInput?'before':'after'),to=translate(end,ownInput?'after':'before')
  if(from>to||from<0||to>bytes.length)throw Error('DOCUMENT_SOURCE_FRAGMENT_BOUNDARY_LOST')
  return {from:decoder.decode(bytes.subarray(0,from)).length,to:decoder.decode(bytes.subarray(0,to)).length}
}


export function documentObjectKey(kind, object, {
  sourceKey = object?.sourceKey, scope = object?.sourceCategoryKey ?? object?.sourceCategoryId ?? '',
} = {}) {
  return object?.objectKey || sourceKey || JSON.stringify([kind, object?.sourceId || object?.id, object?.sourceOccurrence ?? object?.occurrence ?? 0, scope])
}

function defaultObjectIdentity(kind, object) {
  return { key: documentObjectKey(kind, object), bound: Boolean(object?.objectKey || object?.sourceKey) }
}

export function documentAffectedObjectBindings(objects,effects,kind,{allowAliases=false, identity=defaultObjectIdentity}={}){
  const byNativeKey=new Map(),byInputId=new Map()
  for(const object of objects){
    const { key, bound } = identity(kind, object)
    const aliases=byNativeKey.get(key)||[];aliases.push(object);byNativeKey.set(key,aliases)
    if(object.inputObjectId&&!bound){
      const pending=byInputId.get(object.inputObjectId)||[];pending.push(object);byInputId.set(object.inputObjectId,pending)
    }
  }
  return effects.filter(effect=>effect.objectKind===kind).map(effect=>{
    const key=effect.previousObjectKey||effect.objectKey
    const matches=effect.action==='create'?(effect.inputObjectId?byInputId.get(effect.inputObjectId)||[]:[]):byNativeKey.get(key)||[]
    if(matches.length>1&&!allowAliases)throw Error('DOCUMENT_AFFECTED_OBJECT_AMBIGUOUS')
    return {effect,beforeObject:matches[0]||null,beforeObjects:matches,previousId:matches[0]?.id}
  })
}

// A native formatter proves that every physical member kept its order. Reuse
// only those current view objects; structural edits deliberately retire them.
export function mergePreservedNestedCollection(previous,updated,collection,field=collection){
  const next=updated?.[field]
  if(!previous||!updated?.preservedNestedCollections?.includes(collection))return next
  const current=previous[field]
  if(!Array.isArray(current)||!Array.isArray(next)||current.length!==next.length)throw Error('DOCUMENT_NESTED_COLLECTION_PROOF_MISMATCH')
  next.forEach((member,index)=>Object.assign(current[index],member))
  return current
}

export function isUtf16Boundary(text, offset) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > text.length) return false
  const before = text.charCodeAt(offset - 1)
  const after = text.charCodeAt(offset)
  return !(before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff)
}
