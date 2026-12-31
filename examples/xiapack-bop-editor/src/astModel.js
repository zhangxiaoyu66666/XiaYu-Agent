function objectFields(value) {
  return Array.isArray(value?.Object) ? value.Object : []
}

function scalar(value) {
  return value && Object.prototype.hasOwnProperty.call(value, "Scalar")
    ? String(value.Scalar)
    : ""
}

function fieldsByKey(fields, key) {
  return fields.filter((field) => field?.key === key)
}

function firstScalar(fields, key) {
  return scalar(fields.find((field) => field?.key === key)?.value)
}

function blockSummary(fields) {
  return fields.map((field) => field.key).filter(Boolean)
}

const activationBlocks = ['on_activate', 'on_deactivate']
const rangeBlocks = ['modifier', ...activationBlocks]
const scalars = {
  bop: { initialValue: 'initial_value', leftSide: 'left_side', rightSide: 'right_side', decisionCategory: 'decision_category' },
  side: { id: 'id', icon: 'icon' },
  range: { id: 'id', min: 'min', max: 'max' },
}
const childLists = { bop: ['side', 'range'], side: ['range'], range: [] }
const blockFields = { bop: [], side: activationBlocks, range: rangeBlocks }
export const bopStructuredFields = Object.fromEntries(Object.keys(scalars).map(kind => [kind,
  [...Object.values(scalars[kind]), ...childLists[kind], ...blockFields[kind]],
]))
const projectScalars = (kind, fields) => Object.fromEntries(Object.entries(scalars[kind]).map(([property, key]) => [property, firstScalar(fields, key)]))
export const isBopDefinitionField = key => bopStructuredFields.bop.includes(key) && key !== 'decision_category'

function makeRange(field, sourcePath, kind) {
  const fields = objectFields(field.value)
  return {
    kind: "range",
    sourcePath,
    rangeKind: kind,
    ...projectScalars('range', fields),
    scriptFields: rangeBlocks,
    modifierKeys: blockSummary(objectFields(fields.find((item) => item.key === "modifier")?.value)),
    onActivateKeys: blockSummary(objectFields(fields.find((item) => item.key === "on_activate")?.value)),
    onDeactivateKeys: blockSummary(objectFields(fields.find((item) => item.key === "on_deactivate")?.value)),
  }
}

function makeSide(field, sourcePath) {
  const fields = objectFields(field.value)
  const ranges = fieldsByKey(fields, "range").map((range, index) =>
    makeRange(range, [...sourcePath, { key: "range", ordinal: index }], "side"),
  )
  return {
    kind: "side",
    sourcePath,
    ...projectScalars('side', fields),
    scriptFields: activationBlocks.filter(key => fields.some(item => item.key === key)),
    ranges,
  }
}

export function extractBopDocument(ast) {
  if (!Array.isArray(ast)) return []
  return ast
    .map((field, rootIndex) => ({ field, rootIndex }))
    .filter(({ field }) => objectFields(field?.value).some((child) =>
      isBopDefinitionField(child.key),
    ))
    .map(({ field, rootIndex }) => {
      const fields = objectFields(field.value)
      const rootPath = [{ key: field.key, ordinal: occurrenceBefore(ast, rootIndex, field.key) }]
      return {
        kind: "bop",
        sourcePath: rootPath,
        id: field.key,
        ...projectScalars('bop', fields),
        decisionCategoryBindings: fieldsByKey(fields, 'decision_category').map(({ value }) => value),
        ranges: fieldsByKey(fields, "range").map((range, index) =>
          makeRange(range, [...rootPath, { key: "range", ordinal: index }], "neutral"),
        ),
        sides: fieldsByKey(fields, "side").map((side, index) =>
          makeSide(side, [...rootPath, { key: "side", ordinal: index }]),
        ),
      }
    })
}

function occurrenceBefore(fields, index, key) {
  let count = 0
  for (let cursor = 0; cursor < index; cursor += 1) {
    if (fields[cursor]?.key === key) count += 1
  }
  return count
}

export function analyzeRanges(bop, layoutRanges = [...bop.ranges, ...bop.sides.flatMap((side) => side.ranges)]) {
  const ranges = layoutRanges
    .map((range) => ({ range, min: Number(range.min), max: Number(range.max) }))
    .filter((entry) => Number.isFinite(entry.min) && Number.isFinite(entry.max))
    .sort((a, b) => a.min - b.min || a.max - b.max)
  const issues = []
  for (const entry of ranges) {
    if (entry.min < -1 || entry.max > 1) issues.push({ type: "outside", range: entry.range })
    if (entry.min >= entry.max) issues.push({ type: "rangeOrder", range: entry.range })
  }
  for (let index = 1; index < ranges.length; index += 1) {
    const previous = ranges[index - 1]
    const current = ranges[index]
    if (current.min < previous.max) issues.push({ type: "overlap", range: current.range })
    else if (current.min > previous.max) issues.push({ type: "gap", range: current.range })
  }
  return issues
}

export function findItem(bop, selectionPath) {
  if (!bop || !selectionPath || selectionPath === "overview") return bop
  for (const range of bop.ranges) if (pathKey(range.sourcePath) === selectionPath) return range
  for (const side of bop.sides) {
    if (pathKey(side.sourcePath) === selectionPath) return side
    for (const range of side.ranges) if (pathKey(range.sourcePath) === selectionPath) return range
  }
  return bop
}

export function pathKey(path) {
  return path.map((part) => `${part.key}:${part.ordinal}`).join("/")
}
