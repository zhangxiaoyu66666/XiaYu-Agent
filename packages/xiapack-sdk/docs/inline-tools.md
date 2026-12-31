# Inline tools in XIAPACK 2.0

Declare up to 256 tools in `contributes.inlineTools`. The host admits up to 10,000 active tools across packages. The full UTF-8 manifest must fit in 256 KiB. Each ID starts with the package ID and a dot. Supply bilingual `labels`, matching `filePatterns`, and a trigger. Declare `games: ["hoi4"]` and `project.read` for the editable files. Optionally set `descriptions`, `icon`, `category`, `scopes` and `editScope`.

```json
{
  "id": "dev.example.author.batch",
  "labels": {"zh-CN": "批量调整", "en-US": "Batch adjustment"},
  "descriptions": {"zh-CN": "按顺序插入地区编号", "en-US": "Insert state IDs in selection order"},
  "icon": "map",
  "category": "map",
  "filePatterns": ["events/**/*.txt"],
  "scopes": ["effect", "syntax"],
  "trigger": {"kind": "mention", "mentions": {"zh-CN": "@调整", "en-US": "@adjust"}, "aliases": ["@batch"]},
  "target": "form",
  "form": {
    "fields": [
      {"id": "states", "kind": "state_multi", "labels": {"zh-CN": "地区", "en-US": "States"},
       "picker": {"multiple": true, "mode": "box"}}
    ],
    "template": "{{#each states}}log = \"{{this}}\"\n{{/each}}"
  }
}
```

## Trigger rules

Exact matches on a translated mention or alias appear before substring matches. Matching ignores letter case. Tools with the same rank keep their registration order.

Use `trigger.mention`, a nonempty `trigger.mentions` map keyed by language, or both. Add up to eight aliases. Each term starts with `@` and has 1–32 characters after it. Whitespace, control characters, equals signs, square brackets and braces are forbidden. Tools that include `localisation` must avoid three uppercase letters or digits and the reserved `@ROOT`, `@FROM`, `@PREV` and `@THIS` terms.

The user confirms a suggestion by clicking it or pressing Enter or Tab. Script comments, strings, embedded `@`, bracket expressions and variable assignments keep their native meaning. Statement tools are unavailable at script top level or in scripted variable files. For value positions, declare matching `assignmentKeys` or `valueKinds` on the trigger. The host also supports `valuePicker`, `codeAction` and `scriptEditorToolbar`.

## Widget

Set `target: "widget"` and declare `entrypoints.ui`. Choose `widget.presentation` from `popover`, `modal` and `drawer`. The default popover accepts widths of 240–720 and heights of 160–640 pixels. A modal or drawer accepts widths of 240–1200 and heights of 160–860 pixels.

```js
const { editorContext } = await client.widget.context()
const selection = await client.hoi4.map.pickState({ multiple: true, mode: 'box' })
if (selection) {
  const lines = selection.stateIds.map(id => `log = "${id}"`)
  await client.widget.submit({ insertText: lines.join('\n' + (editorContext.indentation ?? '')) })
}
```

`editorContext` includes `file` and `editScope` (`caret` or `block`). It can also carry `countryTag`, `scopePath`, `indentation`, `selectedText`, object and field identifiers, the initial text and action arguments. A block edit can supply the block range and text. Use `client.widget.cancel()` to dismiss the widget. A cancelled picker returns `null`.

## Native form

Set `target: "form"` and declare 1–16 fields. Each field requires a unique identifier, `kind` and bilingual `labels`. Identifiers use ASCII letters, underscores and digits, start with a letter or underscore and have at most 64 characters. Reserve `this`, `__proto__`, `prototype` and `constructor`. Descriptions and placeholders accept a string or bilingual labels. Use `optional` for fields that can be omitted.

| Kind | Value and options |
| --- | --- |
| `text`, `country_tag`, `character`, `idea`, `focus`, `ideology`, `gfx`, `color` | String |
| `number` | Number with optional `min`, `max`, positive `step` |
| `boolean` | Boolean |
| `select` | One string from `options`, each with a unique `value` and bilingual `labels` |
| `state`, `province` | Positive integer ID |
| `state_multi`, `province_multi` | Ordered array of positive integer IDs |

Defaults use the corresponding value type. Map fields can specify `picker.multiple` to match their kind. State pickers use `box`, province pickers use `path` and accept an optional `stateId`. For a widget, use `client.hoi4.map.pickProvince({ multiple: true, mode: 'path' })` and read `provinceIds`.

Choose exactly one output mode.

- `template` interpolates `{{field}}` and supports `{{#if field}}…{{/if}}` and `{{#each list}}…{{/each}}`. Inside a loop, `{{this}}` and `{{id}}` mean the current item. Lists render as space-separated IDs outside loops. Boolean values become `yes` or `no`. Values are inserted once without evaluation. The host indents each subsequent line. Set `wrapScopeField` to a scalar field containing the scope name to wrap the result in a block. Templates allow up to 8,192 characters and eight nested blocks. The `@xiadev/extension-sdk/inline-template` entry exports `validateInlineTemplate`, `renderInlineTemplate` and `renderPickerTemplate`.
- `formatter: "backend"` requires `backend.module` and `"renderInlineTool"` in `backend.exports`. Export `xia_render_inline_tool` with the standard JSON ABI `(i32, i32) -> i64` and `xia_alloc`. Use a pure module without imports. The host applies the existing sandbox, memory, fuel, timeout and cancellation limits. The request is `{toolId, values, editorContext}`. The result is `{insertText, cursorOffset?, companionDraft?}`. See `XiapackRenderInlineToolInput` and `XiapackRenderInlineToolResult`.

## Direct picker and drafts

Use `target: "host:map.state"` with `picker: {multiple: true, mode: "box"}`, or `host:map.province` with `mode: "path"`. The field `insertTemplate` defaults to `{{id}}` and accepts only this placeholder. The host expands it once per selected ID in order, preserving the current indentation. The `host:gfx.sprite` target selects one sprite.

Widget and formatter outputs accept up to 32 KiB of UTF-8 text. A cursor offset counts UTF-16 code units and must fall on a character boundary. It defaults to the end. An optional `companionDraft` can propose up to eight text, binary or localisation items within a combined 1 MiB budget. The primary script is supplied by the host. Grant `project.draft.propose` for the primary script and any related text files, `project.binary.draft.propose` for binary files, and `hoi4.localisation.read` plus `hoi4.localisation.propose` for localisation. The host checks permissions and document revisions before applying the proposed batch as one draft. The user reviews and saves the changes.
