import { PARTIES, TITLES } from './md-index.generated.js'

export { PARTIES }

export function countryFromFile(file) {
  return /^history\/countries\/(?:[^/]+\/)*([A-Z0-9]{3})(?=\s+-\s+|[.]txt$)[^/]*[.]txt$/i
    .exec(String(file).replaceAll('\\', '/'))?.[1].toUpperCase()
}

export function partyTitleRule(tag, slot) {
  const key = TITLES[tag]?.[slot]
  return key ? { key } : { reason: key === null ? 'dynamicTitle' : 'unknownTitle' }
}
