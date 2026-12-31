import { documentSourceEdit, applyDocumentSourceRanges, documentObjectKey } from './DocumentSourceEdits.js'
import { createDocumentViewHistory } from './DocumentViewHistory.js'

// One view subscription and a bounded FIFO of input intents. The host accepts
// content/history; a sandbox can neither preview nor veto that acceptance.
export function bindXiapackDocument({ editor, document, onChanged, onState, onFlush, onReset, viewHistory, onError = () => {} }) {
  if (document?.documentId == null || !document.file || !document.ownerScope || [onChanged, onState, onFlush, onReset, editor.onInputBoundary, editor.completeInputBoundary].some(value => typeof value !== 'function')) throw Error('XIAPACK_DOCUMENT_BINDING_REQUIRED')
  const { file, ownerScope } = document
  let documentId=document.documentId,lastSupportingRequest
  let active = true, generation = 0, pending = 0, applying = 0, unpublished = false, boundary = null, viewFault = false, projectionFault = false
  if (viewHistory && [viewHistory.capture, viewHistory.matches, viewHistory.navigationRevision].some(value => typeof value !== 'function'))
    throw Error('XIAPACK_VIEW_HISTORY_ADAPTER_REQUIRED')
  const ownRequests = new Map()
  const bookmarks = viewHistory && createDocumentViewHistory()
  // A custom canvas can fail to read its position while it is unmounting.
  // Its optional presentation state must not interrupt a document publication.
  function readView(read) {
    if (viewHistory) {
      try { return read() } catch (error) { onError(error) }
    }
  }
  const captureView = () => readView(() => ({ location: viewHistory.capture(), navigation: viewHistory.navigationRevision() }))
  let deliveries = 0, presentationTail = Promise.resolve()
  let revision = Number(document.revision), sendRevision = revision, displayedRevision = revision, dirty = document.dirty === true, tail = Promise.resolve()
  let savedRevision = document.savedRevision
  let scope = document.scope
  const emit = () => onState({ documentId, file, revision, savedRevision, dirty, ...(scope && { scope }), pending, unpublished, viewFault, projectionFault })
  const unsubscribe = editor.onChanged(event => {
    if (!active || event.file !== file) return
    const changingDocument=event.documentId!==documentId
    if(changingDocument&&event.previousDocumentId!==documentId)return
    if (event.metadataOnly) {
      if (changingDocument || event.revision !== revision || event.savedRevision < savedRevision) return
      savedRevision = event.savedRevision ?? savedRevision
      dirty = event.dirty === true
      scope = event.scope ?? scope
      emit()
      return
    }
    if(!changingDocument&&(event.supportingOnly?event.revision<revision||event.requestId!==undefined&&event.requestId===lastSupportingRequest:event.revision<=revision))return
    if(changingDocument){
      if(event.sourceActivation?.documentId!==event.documentId||event.sourceActivation?.revision!==event.revision||typeof event.sourceActivation.content!=='string'){
        viewFault=true;unpublished=true;onError(Error('XIAPACK_DOCUMENT_ACTIVATION_REQUIRED'));emit();return
      }
      documentId=event.documentId
    }
    if(event.supportingOnly)lastSupportingRequest=event.requestId
    revision = event.revision; savedRevision = event.savedRevision ?? savedRevision; dirty = event.dirty === true; scope = event.scope ?? scope
    const own = ownRequests.has(event.requestId)
    const submittedView = ownRequests.get(event.requestId)
    if (!own && (pending || viewFault)) { viewFault = true; unpublished = true; onError(Error('XIAPACK_DOCUMENT_VIEW_FAULT')); emit(); return }
    event = own ? { ...event, sourceAlreadyApplied: true, identitiesOnly: pending > 1 } : event
    const identity = generation
    if (deliveries >= 32) { unpublished = true; onError(Error('XIAPACK_DOCUMENT_DELIVERY_BACKPRESSURE')); emit(); return }
    deliveries++
    unpublished = pending > 0
    if (!pending) tail = Promise.resolve()
    let sourcePublished = false
    presentationTail = presentationTail.catch(() => {}).then(() => {
      if (!active || generation !== identity) return
      const isCurrent = () => active && generation === identity
      // Capture eligibility before the content projection can itself change the
      // selection. A later explicit navigation cancels the pending restoration.
      const transaction = { transactionId: event.transactionId, historyAction: event.historyAction, sessionId: document }
      const restoredView = event.localHistory && readView(() => bookmarks.restore(transaction, viewHistory,
        from => from.navigation === viewHistory.navigationRevision() && viewHistory.matches(viewHistory.capture(), from.location)))
      const historyView = () => restoredView && isCurrent() && readView(() => restoredView.navigation === viewHistory.navigationRevision())
        ? restoredView.location : undefined
      const publishVersion = () => {
        projectionFault = false
        displayedRevision = changingDocument ? event.revision : Math.max(displayedRevision, event.revision)
        if (!pending) sendRevision = event.revision
        if (!event.identitiesOnly && submittedView?.location != null && !event.historyAction && event.affected?.some(effect => effect.action === 'delete')) {
          const after = captureView()
          if (after?.location != null && after.navigation === submittedView.navigation)
            bookmarks.record(transaction, {target: viewHistory, before: submittedView, after})
        }
      }
      const publishSource = apply => {
        if (!isCurrent() || sourcePublished) return false
        // Only the synchronous source/control projection is a replay. Optional
        // presentation reads cannot keep the already displayed version uneditable.
        const result = applyProjection(apply)
        if (typeof result?.then === 'function') {
          void Promise.resolve(result).catch(() => {})
          throw Error('XIAPACK_DOCUMENT_SOURCE_PROJECTION_MUST_BE_SYNCHRONOUS')
        }
        if (!isCurrent()) return false
        sourcePublished = true
        publishVersion()
        applyProjection(emit)
        return true
      }
      const result = applyProjection(() => onChanged(event, { isCurrent, publishSource, historyView, authoritative: true }))
      return Promise.resolve(result).then(() => { if (isCurrent() && !sourcePublished) publishVersion() })
    }).catch(error => { if (active && generation === identity) {
      if (error.projectionOnly) { projectionFault = true; displayedRevision = event.revision; if (!pending) sendRevision = event.revision }
      else { viewFault = true; unpublished = true }
      sourcePublished = false
      onError(error)
    } })
      .finally(() => { deliveries--; if (active && !sourcePublished) emit() })
  })
  function applyProjection(apply) {
    applying++
    try { return apply() } finally { applying-- }
  }
  const unsubscribeBoundary = editor.onInputBoundary(request => {
    if (!active || request.documentId !== documentId) return
    if (boundary) { void editor.completeInputBoundary({ requestId: request.requestId, documentId:request.documentId, result: 'failed', code: 'XIAPACK_INPUT_BOUNDARY_BUSY' }); return }
    const current = () => active && boundary === request && Date.now() <= request.deadlineUtc
    boundary = request
    void (async () => {
      let result = 'flushed', code
      try {
        let rejectedInput
        try { await tail } catch (error) { rejectedInput = error }
        if (!current()) throw Error('XIAPACK_INPUT_BOUNDARY_TIMEOUT')
        const mayReset = ['reset', 'undo', 'redo', 'discard'].includes(request.reason)
        if (rejectedInput && !mayReset) throw rejectedInput
        if (request.reason === 'reset' || (mayReset && (rejectedInput || viewFault))) await presentationTail
        const reset = request.reason==='reset' || (mayReset && (rejectedInput || viewFault))
          || await onFlush({ ...request, isCurrent: current }) === false
        if (reset) {
          if (request.reason === 'save') throw Object.assign(Error('EDITOR_INPUT_INVALID'), { code: 'EDITOR_INPUT_INVALID' })
          if (!current()) throw Error('XIAPACK_INPUT_BOUNDARY_TIMEOUT')
          let acceptedDocument
          if (rejectedInput || viewFault) {
            acceptedDocument = (await editor.context()).documentDraft
            if (!current() || acceptedDocument?.file !== file || acceptedDocument?.documentId == null
              || typeof acceptedDocument.content !== 'string') throw Error('XIAPACK_DOCUMENT_CONTEXT_MISMATCH')
          }
          await onReset({ ...request, isCurrent: current, authoritative: true, ...(acceptedDocument && { acceptedDocument }) })
          if (!current()) throw Error('XIAPACK_INPUT_BOUNDARY_TIMEOUT')
          if (acceptedDocument) {
            documentId = acceptedDocument.documentId
            revision = sendRevision = displayedRevision = acceptedDocument.revision
            savedRevision = acceptedDocument.savedRevision
            dirty = acceptedDocument.dirty === true
            scope = acceptedDocument.scope
            viewFault = false; projectionFault = false; unpublished = false
            tail = Promise.resolve()
            emit()
          }
          result = 'reset'
        }
        await tail; await presentationTail
        if (!current()) throw Error('XIAPACK_INPUT_BOUNDARY_TIMEOUT')
      } catch (error) { result = 'failed'; code = error?.code || 'XIAPACK_INPUT_BOUNDARY_FAILED' }
      finally { if (boundary === request) boundary = null }
      if (active) await editor.completeInputBoundary({ requestId: request.requestId, documentId:request.documentId, result, ...(code ? { code } : {}) })
    })().catch(error => { if (active) onError(error) })
  })
  function update(intent) {
    if (!active) return Promise.reject(Error('XIAPACK_DOCUMENT_BINDING_DISPOSED'))
    if (viewFault) return Promise.reject(Error('XIAPACK_DOCUMENT_VIEW_FAULT'))
    if (boundary && Date.now() > boundary.deadlineUtc) return Promise.reject(Error('XIAPACK_INPUT_BOUNDARY_TIMEOUT'))
    if (applying) return Promise.reject(Error('XIAPACK_DOCUMENT_REPLAY_ACTIVE'))
    if (pending >= 32) return Promise.reject(Error('XIAPACK_DOCUMENT_BACKPRESSURE'))
    if (!Array.isArray(intent?.edits) || intent.edits.length > 1024 || intent.coordinateSystem !== 'utf16') return Promise.reject(Error('XIAPACK_DOCUMENT_SOURCE_EDITS_REQUIRED'))
    const requestId = crypto.randomUUID(), identity = ++generation
    ownRequests.set(requestId, captureView())
    pending++; unpublished = true; emit()
    const task = tail.then(async () => {
      if (!active) throw Error('XIAPACK_DOCUMENT_BINDING_DISPOSED')
      const submittedDocumentId=documentId
      const receipt = await editor.updateDocument({ ...intent, file, documentId:submittedDocumentId, revision: sendRevision, requestId, ownerScope })
      if (receipt.documentId !== documentId) {
        if(receipt.previousDocumentId!==documentId)throw Error('XIAPACK_DOCUMENT_CONTEXT_MISMATCH')
        documentId=receipt.documentId
      }
      if (active) { sendRevision = receipt.revision; displayedRevision = receipt.documentId!==submittedDocumentId?receipt.revision:Math.max(displayedRevision, receipt.revision); if (receipt.documentId!==submittedDocumentId||receipt.revision >= revision) { revision = receipt.revision; dirty = receipt.dirty === true; scope = receipt.scope ?? scope } if (!viewFault && generation === identity) unpublished = false }
      return receipt
    }).finally(() => { ownRequests.delete(requestId); pending--; if (active) emit() })
    // An invalid predecessor remains a real failure. Later intents authored
    // against its unsent text must not be replayed onto another native version.
    tail = task
    void task.catch(error => { if (active && generation === identity) { viewFault = true; unpublished = true; onError(error); emit() } })
    return task
  }
  function declareKeys(bindings) {
    if (!active) return Promise.reject(Error('XIAPACK_DOCUMENT_BINDING_DISPOSED'))
    if (!Array.isArray(bindings) || !bindings.length || bindings.length > 256) return Promise.reject(Error('XIAPACK_DOCUMENT_KEYS_INVALID'))
    const predecessor = tail
    const task = predecessor.then(async () => {
      if (!active) throw Error('XIAPACK_DOCUMENT_BINDING_DISPOSED')
      const accepted = await editor.bindDocumentKeys({ documentId, revision: sendRevision, bindings })
      if (active) {
        scope = accepted
        dirty = accepted.dirty === true
        emit()
      }
      return accepted
    })
    tail = task.then(() => undefined, () => predecessor)
    return task
  }
  emit()
  return Object.freeze({ update, declareKeys, objectKey: documentObjectKey,
    updateSource: (before, after) => update({ coordinateSystem: 'utf16', edits: [documentSourceEdit(before, after)], wholeDocument: true }),
    applySourceChanges(source, event) {
      if (event.sourceAlreadyApplied) return source
      if(event.sourceActivation)return event.sourceActivation.content
      if(event.supportingOnly)return source
      if (event.fromRevision !== displayedRevision) throw Error('XIAPACK_DOCUMENT_PUBLICATION_GAP')
      return applyDocumentSourceRanges(source, event.changedRanges || [], event.coordinateUnit)
    },
    get isApplyingHistory() { return applying > 0 },
    flush: () => tail,
    dispose() { if (!active) return; active = false; generation++; ownRequests.clear(); unsubscribe(); unsubscribeBoundary();
      if (boundary) void editor.completeInputBoundary({ requestId: boundary.requestId, documentId:boundary.documentId, result: 'failed', code: 'XIAPACK_INPUT_BOUNDARY_DISPOSED' }).catch(() => {})
      boundary = null
    },
  })
}
