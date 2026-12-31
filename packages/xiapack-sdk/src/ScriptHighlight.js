import Prism from "prismjs/components/prism-core.js"

const LANGUAGE = "hoi4script"

if (!Prism.languages[LANGUAGE]) {
  Prism.languages[LANGUAGE] = {
    comment: /#.*/,
    string: {
      pattern: /"(?:\\[\s\S]|[^"\\])*"/,
      greedy: true,
    },
    variable: [
      {
        pattern: /\$(?:[^$\r\n]|\$\$)+\$/,
        greedy: true,
      },
      /@[A-Za-z0-9_.:-]+/,
      /\[[^\]\r\n]+\]/,
    ],
    boolean: /\b(?:yes|no)\b/i,
    number: {
      pattern: /(^|[^\w.])[-+]?(?:\d+(?:\.\d+)?|\.\d+)(?![\w.])/,
      lookbehind: true,
    },
    property: /\b[A-Za-z_][A-Za-z0-9_.:-]*(?=\s*(?:[!<>?]?=|[<>]))/,
    reference: {
      pattern: /(^|[=<>]\s*)[A-Za-z_][A-Za-z0-9_.:-]*/m,
      lookbehind: true,
    },
    operator: /!=|<=|>=|\?=|==|[=<>]/,
    punctuation: /[{}()[\],]/,
    symbol: /\b[A-Za-z_][A-Za-z0-9_.:-]*\b/,
  }
}

export function highlightHoi4Script(source) {
  return Prism.highlight(String(source ?? ""), Prism.languages[LANGUAGE], LANGUAGE)
}
