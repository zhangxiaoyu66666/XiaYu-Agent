import { mountReferenceUi } from '../../xiapack-builtin-reference-ui.js'

mountReferenceUi({
  commandId: 'dev.example.tno-state-gdp-rules.inspect-state',
  describe(context) {
    const name = context.label || context.objectId
    const count = context.facts?.provinceCount ?? 0
    const owner = context.facts?.owner
    if (context.language === 'en-US') {
      return `${name} contains ${count} provinces${owner ? ` and belongs to ${owner}` : ''}.`
    }
    return `${name} 包含 ${count} 个省份${owner ? `，所有者为 ${owner}` : ''}。`
  },
})
