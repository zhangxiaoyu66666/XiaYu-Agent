import type { XiapackEditorClient } from './index.js'
import type { XiapackDocumentBinding, XiapackDocumentBindOptions } from './document.js'
export type { XiapackDocumentKey, XiapackDocumentKeyBinding, XiapackDocumentKeyDeclaration,
  XiapackDocumentScope, XiapackDocumentScopeMember } from './document.js'

export function bindXiapackDocument<Location = unknown>(
  options: XiapackDocumentBindOptions<Location> & { editor: XiapackEditorClient }
): XiapackDocumentBinding
