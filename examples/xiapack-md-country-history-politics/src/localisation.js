export const LOCALES = Object.freeze({
  l_english: 'english',
  l_simp_chinese: 'simp_chinese',
})

export function projectWriteLocale(projectLanguage) {
  const target = projectLanguage?.targetLocale
  return Object.hasOwn(LOCALES, target) ? target : ''
}

export function overridePath(locale) {
  if (!Object.hasOwn(LOCALES, locale)) throw new Error('invalidLocale')
  const language = LOCALES[locale]
  // Distinct stems make a host remap to the other language fail its path permission check.
  const stem = locale === 'l_simp_chinese' ? 'zz_xia_md_party_titles_cn' : 'zz_xia_md_party_titles'
  return 'localisation/' + language + '/replace/' + stem + '_' + locale + '.yml'
}

export function normalPath(path) {
  return String(path ?? '').replaceAll('\\', '/').toLowerCase()
}

export function belongsToFile(path, file) {
  const actual = normalPath(path)
  const relative = normalPath(file)
  return actual === relative || actual.endsWith('/' + relative)
}

export function titleEntry(result, key, locale) {
  const match = result.values?.find(entry => entry.key === key)
  if (!match || match.locale !== locale) return null
  return match
}

function titleParts(value) {
  const match = /^(?<prefix>(?:(?:£[A-Za-z0-9_.-]+|§[A-Za-z0-9])\s*)*)(?<title>.*?)(?<suffix>(?:\s*§!)*$)/u.exec(value)
  const parts = match?.groups
  if (!parts?.title?.trim() || /[£§$\\[\]]/u.test(parts.title)) throw new Error('complexTitle')
  return parts
}

function validTitle(raw) {
  const title = raw.trim()
  if (!title || title.length > 120 || /[\p{Cc}£§$[\]]/u.test(title)) throw new Error('invalidTitle')
  return title
}

export function titleForInput(entry) {
  return entry.value === '' ? '' : titleParts(entry.value).title
}

export function proposeNameValue(locale, entry, raw, key = entry?.key) {
  const file = overridePath(locale)
  if (!key || !/^[A-Z0-9]{3}[.][A-Za-z0-9_]+$/.test(key) || (entry && !titleEntry({ values: [entry] }, key, locale))) {
    throw new Error('missingTitle')
  }
  const existingWinner = Boolean(entry && belongsToFile(entry.path, file))
  if (entry && !existingWinner && /\/replace\//.test(normalPath(entry.path))) throw new Error('competingOverride')
  const { prefix, title, suffix } = entry && entry.value ? titleParts(entry.value) : { prefix: '', title: '', suffix: '' }
  const name = validTitle(raw)
  if (name === title) throw new Error('noChange')
  return prefix + name + suffix
}
