import { renderProgressLabel } from '@xiadev/extension-sdk/ui-controls'
export function renderDecisionLinks(region, state, { t, escapeHtml: html, displayName }) {
  const value = state.decisionLinks
  if (!region) return
  region.hidden = !value || (value.status === 'unbound' && !value.canCreate)
  if (region.hidden) { region.replaceChildren(); return }

  const item = (action, label, attributes = '') => `<fluent-button appearance="outline" type="button" data-decision-action="${action}" ${attributes}>${renderProgressLabel(label, action === 'create' && value.status === 'creating')}</fluent-button>`
  const link = entry => entry.navigationHandle
    ? `<fluent-button appearance="subtle" type="button" data-decision-action="open" data-handle="${html(entry.navigationHandle)}"><span data-bop-localisation-key="${html(entry.titleKey)}">${html(displayName(state, entry.titleKey) || entry.id)}</span></fluent-button>`
    : `<span data-bop-localisation-key="${html(entry.titleKey)}">${html(displayName(state, entry.titleKey) || entry.id)}</span>`

  let content = ''
  if (['unbound', 'creating'].includes(value.status)) {
    content = item('create', t('createBopDecision'), value.status === 'creating' ? 'disabled' : '')
    if (value.createFailed) content += `<p role="status">${html(t('bopDecisionCreateFailed'))}</p>`
  } else {
    if (value.registration) content += `<div class="bop-decision-category">${link(value.registration)}</div>`
    if (value.decisions?.length) content += `<ul>${value.decisions.map(decision => `<li>${link(decision)}</li>`).join('')}</ul>`
    if (value.status === 'loading') content += `<p role="status">${renderProgressLabel(t('bopDecisionsLoading'))}</p>`
    if (value.status === 'error') content += `<p role="status">${html(t('bopDecisionsFailed'))}</p>${item('retry', t('retry'))}`
    if (value.status === 'ready' && !value.decisions.length) content += `<p>${html(t(value.registration ? 'bopDecisionsEmpty' : 'bopDecisionCategoryMissing', { id: value.categoryId }))}</p>`
    if (value.status === 'ready' && value.nextCursor != null) content += item('more', t('moreDecisions'))
  }
  region.innerHTML = `<h3>${html(t('bopDecisions'))}</h3>${content}`
}
