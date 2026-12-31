const cancellableReadMethods = new Set([
  'extensions.queryProvider', 'project.listFiles', 'project.readText', 'project.readBinary',
  'hoi4.clausewitz.parse', 'hoi4.catalog.query', 'hoi4.knowledge.query',
  'hoi4.environment.info', 'hoi4.history.project', 'hoi4.history.projectBatch', 'hoi4.references.query',
  'hoi4.map.context', 'hoi4.map.query', 'hoi4.map.openMode', 'hoi4.map.focusState', 'hoi4.map.publishColors',
  'hoi4.localisation.readDisplayBatch', 'hoi4.localisation.planWrite',
  'hoi4.script.explainFragment', 'hoi4.script.complete', 'hoi4.source.inspect',
  'hoi4.source.diagnostics', 'hoi4.localisation.readDisplay', 'hoi4.debug.readLogs',
  'host.previewGfxSprites', 'host.previewCountries', 'hoi4.decisions.listCategory', 'media.decodeImage',
  'storage.get', 'storage.getMany', 'storage.list',
])

export function isCancellableXiapackRead(method, params = {}) {
  return cancellableReadMethods.has(method) && params?.action !== 'cancel'
}

const cancellableOperations = new Set(['project.createOverride', 'project.createOverrides', 'draft.stageBatch', 'hoi4.objects.create',
  'hoi4.localisation.stageBatch', 'hoi4.gfx.importSprite', 'host.editImage', 'ai.generateImage'])
export const isCancellableXiapackOperation = method => cancellableOperations.has(method)

// Receipts, cancellation and teardown must make progress even when all read
// slots are occupied. Never merge, supersede or automatically retry a write.
const control = new Set([
  'hoi4.gui.clearPreviewOverlay', 'host.completeDocumentInputBoundary', 'project.cancelList', 'hoi4.decisions.cancelCategory',
  'hoi4.localisation.unwatch', 'workspace.change.unsubscribe', 'scheduler.checkpoint',
  'scheduler.complete', 'scheduler.fail', 'hoi4.map.clearOverlay', 'widget.cancel',
])
const persistence = new Set([
  'host.updateDocument', 'host.bindDocumentKeys', 'host.requestSave', 'host.clearDocument', 'draft.proposeText',
  'draft.proposeBinary', 'draft.proposeBatch', 'exporter.produce', 'widget.submit',
  'draft.stageBatch', 'project.createOverride', 'project.createOverrides',
  'hoi4.objects.create',
  'hoi4.gfx.importSprite', 'hoi4.localisation.stageBatch',
])
// Only operations whose handlers actually interpret this action may bypass
// the queue. Arbitrary extra fields on a parse request never change its lane.
const explicitCancel = new Set([
  'host.editScript', 'host.editLocalisation', 'host.pickGfxSprite', 'host.previewGfxSprites',
  'hoi4.pickEntity', 'host.pickColor', 'hoi4.map.pickState', 'hoi4.map.pickProvince',
  'host.pickLocalFile', 'host.exportFile', 'hoi4.debug.readLogs', 'hoi4.debug.inspectSave', 'hoi4.map.selectSnapshot', 'hoi4.runtime.step',
  'media.probeAudio', 'media.transcodeAudio', 'hoi4.catalog.query', 'hoi4.knowledge.query',
  'hoi4.script.explainFragment',
])
export function reservedLane(method, params) {
  if (control.has(method) || (explicitCancel.has(method) && params?.action === 'cancel')
    || (method === 'host.scriptEditor' && params?.action === 'close')) return 'control'
  if (persistence.has(method) || (method === 'host.scriptEditor' && params?.action === 'update')) return 'write'
  if (method === 'host.getContext') return 'connect'
  return null
}
