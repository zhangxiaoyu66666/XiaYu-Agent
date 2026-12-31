import { Observable } from '@microsoft/fast-element/observable.js'
import { Updates } from '@microsoft/fast-element/updates.js'

const pendingValues = new WeakMap()
const syncingValues = new WeakMap()

export function isFluentDropdownSyncing(dropdown) {
  return syncingValues.has(dropdown) || pendingValues.has(dropdown)
}

function syncSelection(dropdown, update) {
  const token = {}
  syncingValues.set(dropdown, token)
  try {
    return update()
  } finally {
    Updates.enqueue(() => {
      if (syncingValues.get(dropdown) === token) syncingValues.delete(dropdown)
    })
  }
}

export function fluentDropdownValue(dropdown) {
  // Fluent omits disabled choices from its form value while keeping them
  // selected. A temporary lock during review must preserve that selection.
  return String(pendingValues.get(dropdown)?.desired ?? dropdown?.value ?? dropdown?.selectedOptions?.[0]?.value ?? '')
}

export function updateFluentDropdownOptions(dropdown, choices, selected) {
  const doc = dropdown.ownerDocument
  const draft = doc.createElement('div')
  const list = doc.createElement('fluent-listbox')
  const desired = choices.some(item => String(item.value) === selected) ? selected : String(choices[0]?.value ?? '')
  for (const { value, label } of choices) {
    const item = doc.createElement('fluent-option')
    item.setAttribute('value', String(value))
    item.textContent = label
    if (String(value) === desired) item.setAttribute('selected', '')
    list.append(item)
  }
  draft.append(list)
  if (!syncFluentDropdownOptions(dropdown, draft)) throw Error('FLUENT_LISTBOX_REQUIRED')
  setFluentDropdownValue(dropdown, desired)
}

export function setFluentDropdownValue(dropdown, value = "") {
  if (!dropdown) return false
  const desired = String(value ?? "")
  pendingValues.get(dropdown)?.dispose()
  if (ready(dropdown) && !waitingForEnable(dropdown, desired)) return applyValue(dropdown, desired)
  // Selection is authored immediately; the native setter also needs the
  // independently mounted control and the current slotted option collection.
  const matched = syncSelection(dropdown, () => selectAuthoredOptions(dropdown, desired))
  deferNativeValue(dropdown, desired)
  return matched
}

function applyValue(dropdown, desired) {
  if (dropdown.disabled) return syncSelection(dropdown, () => selectAuthoredOptions(dropdown, desired))
  syncSelection(dropdown, () => { dropdown.value = desired })
  return true
}

// Fluent propagates disabled to its options on the FAST update queue. During
// unlock the synchronous value setter would search an empty enabled list.
function waitingForEnable(dropdown, desired) {
  return dropdown.disabled || dropdown.listbox?.options?.some(option =>
    String(option.value) === desired && option.disabled && !option.disabledAttribute)
}

function authoredOptions(dropdown) {
  return [...(dropdown.querySelectorAll?.('fluent-option') ?? [])]
}

function ready(dropdown) {
  const options = authoredOptions(dropdown), published = dropdown.listbox?.options
  return Boolean(dropdown.control && dropdown.control.isConnected !== false
    && Array.isArray(published) && options.length === published.length
    && options.every((option, index) => option === published[index]))
}

function selectAuthoredOptions(dropdown, desired) {
  let matched = false
  for (const option of authoredOptions(dropdown)) {
    const optionValue = String(option.value ?? option.getAttribute?.("value") ?? "")
    const selected = optionValue === desired
    // Before custom-element upgrade an own selected property would shadow the
    // component accessor. The selected attribute survives that upgrade safely.
    if ('selected' in option) option.selected = selected
    option.toggleAttribute?.("selected", selected)
    matched ||= selected
  }
  return matched
}

function deferNativeValue(dropdown, desired) {
  const subscriptions = [], slots = new Set()
  let controller, queued = false, disposed = false, connected = dropdown.isConnected === true
  const observer = { handleChange: (_, property) => property === 'disabled' ? enqueue() : reconcile() }
  const behavior = { connectedCallback: enqueue, disconnectedCallback: dispose }
  const record = { dispose, desired }
  pendingValues.set(dropdown, record)
  function dispose() {
    if (disposed) return
    disposed = true
    if (pendingValues.get(dropdown) === record) pendingValues.delete(dropdown)
    for (const [notifier, property] of subscriptions.splice(0)) notifier.unsubscribe(observer, property)
    for (const root of slots) root.removeEventListener('slotchange', enqueue)
    slots.clear()
    controller?.removeBehavior?.(behavior)
    dropdown.removeEventListener?.('change', userChanged)
  }
  function enqueue() {
    if (queued || pendingValues.get(dropdown) !== record) return
    queued = true
    // Use the component's own update queue after an actual lifecycle/slot
    // notification; there is no timer, polling, retry, or workspace refresh.
    Updates.enqueue(() => { queued = false; reconcile() })
  }
  function watch(source, properties) {
    if (!source) return
    const notifier = Observable.getNotifier(source)
    for (const property of properties) if (!subscriptions.some(entry => entry[0] === notifier && entry[1] === property)) {
      notifier.subscribe(observer, property); subscriptions.push([notifier, property])
    }
  }
  function watchSlots(root) {
    if (!root || slots.has(root)) return
    slots.add(root); root.addEventListener('slotchange', enqueue)
  }
  function userChanged() {
    if (syncingValues.has(dropdown)) return
    // While a list unlocks, Fluent can still mark its previous, disabled
    // option selected alongside the user's new, enabled choice.
    const options = authoredOptions(dropdown)
    const selected = options.find(option => option.selected && !option.disabled)
    if (!selected) return
    const value = String(selected.value ?? selected.getAttribute?.('value') ?? '')
    if (value !== desired) dispose()
    if (options.some(option => option !== selected && option.selected && option.disabled)) {
      selectAuthoredOptions(dropdown, value)
    }
  }
  function reconcile() {
    if (pendingValues.get(dropdown) !== record) return
    if (connected && dropdown.isConnected === false) { dispose(); return }
    connected ||= dropdown.isConnected === true
    watch(dropdown, ['listbox', 'control', 'isConnected', 'disabled'])
    watch(dropdown.listbox, ['options'])
    watchSlots(dropdown.shadowRoot)
    watchSlots(dropdown.listbox?.shadowRoot ?? dropdown.querySelector?.('fluent-listbox')?.shadowRoot)
    if (controller !== dropdown.$fastController && dropdown.$fastController) {
      controller?.removeBehavior?.(behavior)
      controller = dropdown.$fastController
      controller.addBehavior(behavior)
    }
    if (!ready(dropdown)) return
    if (waitingForEnable(dropdown, desired)) {
      if (!dropdown.disabled) watch(authoredOptions(dropdown).find(option => String(option.value) === desired), ['disabled'])
      return
    }
    dispose()
    applyValue(dropdown, desired)
  }
  dropdown.addEventListener?.('change', userChanged)
  reconcile()
  const registry = dropdown.ownerDocument?.defaultView?.customElements ?? globalThis.customElements
  if (registry?.whenDefined) {
    Promise.all(['fluent-dropdown', 'fluent-listbox', 'fluent-option'].map(name => registry.whenDefined(name)))
      .then(reconcile, dispose)
  }
}

// Fluent owns a light-DOM control and its slotted listbox. Reconcile only
// authored options; replacing dropdown.innerHTML detaches that live control.
export function syncFluentDropdownOptions(dropdown, next) {
  if (!dropdown) return false
  return syncSelection(dropdown, () => reconcileOptions(dropdown, next))
}

function reconcileOptions(dropdown, next) {
  const list=dropdown?.querySelector?.('fluent-listbox'),desired=next?.querySelector?.('fluent-listbox')
  if(!list||!desired)return false
  const remaining=[...(list.querySelectorAll?.('fluent-option')||[])]
  let cursor=remaining[0]||null
  for(const option of desired.querySelectorAll?.('fluent-option')||[]){
    const value=option.getAttribute('value')||''
    const index=remaining.findIndex(candidate=>(candidate.getAttribute('value')||'')===value)
    const current=index>=0?remaining.splice(index,1)[0]:option.cloneNode(true)
    if(current.textContent!==option.textContent)current.textContent=option.textContent
    for(const attribute of ['selected','disabled']){
      const value = option.getAttribute(attribute)
      if (value !== current.getAttribute(attribute)) {
        if (value === null) current.removeAttribute(attribute)
        else current.setAttribute(attribute, value)
      }
    }
    if(current!==cursor)list.insertBefore(current,cursor)
    cursor=current.nextElementSibling
  }
  remaining.forEach(option=>option.remove())
  return true
}
