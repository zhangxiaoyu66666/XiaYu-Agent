import limits from '../schemas/xiapack/media-limits.json' with { type: 'json' }

export function imageAnimationFor(outputs) {
  let selected
  let pixels = 0
  for (const output of outputs) {
    const [w,h] = output.size
    const spec = output.animation
    const count = spec?.frameCount ?? output.frames?.length ?? 1
    pixels += w * h * count
    if (w * count > limits.imageDimension || h > limits.imageDimension || pixels * 4 > limits.decodedBytes ||
        (count > 1 && output.mipmaps) || (output.frames?.length ?? 1) > count ||
        spec?.endMs <= (spec?.startMs ?? 0)) throw Error('XIAPACK_IMAGE_TEMPLATE_INVALID')
    if (!spec) continue
    if (selected && ['fps','startMs','endMs','frameCount'].some(key => selected[key] !== spec[key])) {
      throw Error('XIAPACK_IMAGE_TEMPLATE_INVALID')
    }
    selected = spec
  }
  return selected
}

export function imageFieldFormat(file) {
  if (typeof file !== 'string' || file.length > 512 || /[\\:\u0000-\u001f\u007f]/u.test(file)
    || file.split('/').some(part => !part || part === '.' || part === '..')) return undefined
  return /\.(dds|tga)$/iu.exec(file)?.[1].toLowerCase()
}

export function requireImageFieldOutput(template, file) {
  const outputs = template?.outputs
  const format = file == null ? undefined : imageFieldFormat(file)
  if (outputs?.length !== 1 || file != null && (!format || outputs[0].format !== format)) {
    throw Error('XIAPACK_IMAGE_FIELD_OUTPUT_INVALID')
  }
  return outputs[0]
}

export function validateImageFieldTemplates(contributes) {
  const templates = new Map((contributes?.imageTemplates ?? []).map(template => [template.id, template]))
  for (const template of templates.values()) {
    const animation = imageAnimationFor(template.outputs)
    if (!template.editorSlot) continue
    if (animation) throw Error('XIAPACK_IMAGE_TEMPLATE_INVALID')
    const [w, h] = editorSlots[template.editorSlot]
    const [output] = template.outputs
    if (template.outputs.length !== 1 || output.size[0] !== w || output.size[1] !== h ||
      (output.frames?.length ?? 1) > (template.editorSlot === 'radio' ? 2 : 1)) {
      throw Error('XIAPACK_IMAGE_TEMPLATE_INVALID')
    }
  }
  const widgets = (contributes?.editorFields ?? []).map(field => field.binding?.widget)
  for (const validator of contributes?.validators ?? []) {
    for (const rule of validator.scriptFields ?? []) widgets.push(rule.editor?.widget)
  }
  for (const widget of widgets) {
    const bindings = widget?.kind === 'image' ? [widget] : widget?.columns?.filter(column => column.type === 'image') ?? []
    for (const binding of bindings) {
      if (binding.file != null && !imageFieldFormat(binding.file)) throw Error('XIAPACK_IMAGE_FIELD_OUTPUT_INVALID')
      if (binding.templateId) requireImageFieldOutput(templates.get(binding.templateId), binding.file)
    }
  }
}
import editorSlots from '../schemas/xiapack/image-editor-slots.json' with { type: 'json' }
