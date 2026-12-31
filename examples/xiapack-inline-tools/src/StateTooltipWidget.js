import { labels } from './locales.js'

const button = id => document.getElementById(id)
const choose = button('choose')
const submit = button('submit')
const cancel = button('cancel')
const error = button('error')

export async function mountStateTooltipWidget(client) {
  const context = await client.widget.context().catch(() => null)
  if (!context) {
    error.textContent = labels['en-US'].error
    return
  }
  const { language, editorContext } = context
  const text = labels[language] ?? labels['en-US']
  document.documentElement.lang = language
  for (const control of [choose, submit, cancel]) control.textContent = text[control.id]
  let ids = []
  async function run(action) {
    choose.disabled = submit.disabled = true
    error.textContent = ''
    try {
      await action()
    } catch {
      error.textContent = text.error
    } finally {
      choose.disabled = false
      submit.disabled = !ids.length
    }
  }
  choose.onclick = () => run(async () => {
    const selection = await client.hoi4.map.pickState({ multiple: true, mode: 'box' })
    if (!selection) return
    ids = selection.stateIds
    button('states').textContent = ids.join(', ')
  })
  submit.onclick = () => run(async () => {
    const key = 'EXAMPLE_STATE_' + crypto.randomUUID().replaceAll('-', '')
    const indent = editorContext.indentation ?? ''
    const lines = ids.map(id => `transfer_state = ${id}`)
    await client.widget.submit({
      insertText: [`custom_effect_tooltip = ${key}`, ...lines].join('\n' + indent),
      companionDraft: [{ kind: 'localisation', entries: [{ key, value: `${text.prefix} ${ids.join(', ')}`, createOnly: true }] }],
    })
  })
  cancel.onclick = () => client.widget.cancel()
}
