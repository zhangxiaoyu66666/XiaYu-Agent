## Saved worlds and bounded projections (Author Kit r29)

Use `hoi4.debug.inspectSave({scope: 'state', kind: 'variables', names: ['supply']})` with
`hoi4.debug.save.read` in a visible client. The native picker returns a v3 page or null on dismissal.
Omit `scope` for the v2 country summary. Handles belong to a package, grant, project and session.
Reselecting a v3 save, revocation, file changes, session teardown and memory eviction invalidate its pages.
A v2 handle continues to reference its selected immutable country snapshot.

- Query country or state subjects, variables, flags or arrays. Use a string `subjectId`, exact
  `names` or a `variablePrefix` for the selected field kind. Reuse `snapshot.saveHandle`,
  the same filters and `cursor: page.nextCursor` until the cursor is null. Limits are 100 rows
  and 512 KiB per page. Array segments have offset, length and up to 100 values.
  A null segment indicates unverified contents. Zero is a recorded number. Missing facts remain unknown.
- A map mode with visible controls, map overlay, project read and save grants may call
  `map.selectSnapshot({source: 'save', revision: context.revision, signal})`. The mode receives
  `map.onModeChanged` with a new revision, snapshot, date and docked preview ID after selection.
  The opening switch uses `source: 'opening'`. A dismissed picker preserves the current mode.
  In save mode, read the active handle through inspectSave. State map queries provide the project
  geometry and names. Use the save for ownership and numerical facts. Bind the same snapshot to
  colors and preview models. The inspector outside the mode stays on the project opening.
  A changed or evicted save resets the mode to opening when detected during reads or at the
  next five-second check. Ignore old revisions and abort in-flight reads on a switch.
- A temporary GUI overlay can set a single existing array slot with
  `state: { variables: { 'samples^3': 0.4 } }`. Only literal indices from 0 through 2047 are accepted.
  Other slots continue to come from the effective draft. Whole arrays are still supported.

`hoi4.runtime.step` requires project read and a visible view, workbench or widget.
Provide a base snapshot, scope, string subject ID and 1–30 steps. Opening inputs are caller-projected
variables, flags and scalars for the chosen opening revision. A save uses its native read grant and
loads only required fields from that handle. Supplying overrides for a save is rejected. Map calls
must match the active snapshot. Always label a successful result as a script projection.

```js
const result = await client.hoi4.runtime.step({
  snapshot: context.snapshot, scope: 'state', subjectId: String(id), steps: 2,
  ...(context.snapshot.source === 'opening' && { inputs: { variables: openingValues } }),
  script: 'add_to_variable = { stock = delivery }', writes: ['stock'], signal,
})
if (result?.complete) showProjection(result.variables.stock)
else if (result) showUnavailable(result.reason, result.unknown)
```

Choose a numeric effect script with explicit outputs or an owned `runtimeEvaluators` effect ID.
The numeric subset accepts set, add, subtract, multiply and divide on local variables with scalar
operands. Named and compact assignments share the engine-facing parser. The Wasm form uses
`evaluatorId` and an optional scalar `value`, the existing country effect ABI, its declared inputs
and its sole `writeVariable`. Imported functions and foreign providers are unavailable.
The limits are 16 KiB for a script, 64 KiB per request or result, 256 operations per step,
4,096 operations total, one million fuel per Wasm step, 30 million total and two seconds per request.
A caller may shorten the timeout and cancel with an AbortSignal. Unknown inputs, unsupported effects,
arithmetic failures and exhausted budgets produce no partial output. Invalid requests, cancellation
and stale grants can reject the RPC. The operation never writes to drafts, undo history or saves.

See [save queries](../schemas/xiapack/save-world.schema.json), [step requests](../schemas/xiapack/runtime-step.schema.json)
and [snapshot types](../types/snapshots.d.ts).
