import { mountReferenceUi } from '../../xiapack-builtin-reference-ui.js'

mountReferenceUi({
  commandId: 'dev.example.focus-completion-flag.check-prerequisites',
  describe(context) {
    const name = context.label || context.objectId
    const prerequisites = context.facts?.prerequisiteIds ?? []
    const names = prerequisites.slice(0, 6).join('、')
    if (context.language === 'en-US') {
      return prerequisites.length
        ? `${name} has ${prerequisites.length} prerequisite entries: ${prerequisites.slice(0, 6).join(', ')}${prerequisites.length > 6 ? '…' : ''}.`
        : `${name} has no prerequisites.`
    }
    return prerequisites.length ? `${name} 有 ${prerequisites.length} 个前置条目：${names}${prerequisites.length > 6 ? '…' : '。'}`
      : `${name} 没有前置国策。`
  },
})
