const TEXT_INPUT_NATIVE_ATTRIBUTES = Object.freeze([
  "autocapitalize",
  "enterkeyhint",
  "inputmode",
  "max",
  "min",
  "step",
])

const TEXTAREA_NATIVE_ATTRIBUTES = Object.freeze([
  "autocapitalize",
  "cols",
  "enterkeyhint",
  "inputmode",
  "rows",
  "wrap",
])

const DELEGATED_PROPERTIES = Object.freeze([
  "selectionStart",
  "selectionEnd",
  "selectionDirection",
  "scrollTop",
  "scrollLeft",
  "scrollHeight",
  "scrollWidth",
  "valueAsNumber",
])

const DELEGATED_METHODS = Object.freeze([
  "select",
  "setRangeText",
  "setSelectionRange",
])

const NATIVE_CONTROL_BRIDGE_VERSION = 5
export const FLUENT_TEXT_CONTROL_SELECTOR = "fluent-text-input, fluent-textarea"

// Custom-element registries capture lifecycle callbacks at definition time.
// Install the shared bridge before Fluent registers either text control.
export function defineFluentTextControls({ TextInput, textInputDefinition, TextArea, textAreaDefinition }) {
  bridge(TextInput, fluentNativeControl, TEXT_INPUT_NATIVE_ATTRIBUTES, "fluent-text-input")
  bridge(TextArea, fluentNativeControl, TEXTAREA_NATIVE_ATTRIBUTES, "fluent-textarea")
  TextInput.define(textInputDefinition)
  TextArea.define(textAreaDefinition)
}

export function installFluentNativeControlBridge(registry = globalThis.customElements) {
  return Promise.all([
    bridgeWhenDefined(registry, "fluent-text-input", TEXT_INPUT_NATIVE_ATTRIBUTES),
    bridgeWhenDefined(registry, "fluent-textarea", TEXTAREA_NATIVE_ATTRIBUTES),
  ])
}

export function fluentNativeControl(element) {
  const host = fluentTextControlHost(element)
  return host?.control
    ?? host?.controlEl
    ?? host?.shadowRoot?.querySelector?.('[part="control"]')
    ?? host
    ?? null
}

export function fluentTextControlHost(element) {
  const shadowHost = element?.getRootNode?.()?.host
  if (shadowHost?.matches?.(FLUENT_TEXT_CONTROL_SELECTOR)) return shadowHost
  return element
}

export function readFluentTextControlValue(element) {
  return String(fluentNativeControl(element)?.value ?? element?.value ?? "")
}

export function writeFluentTextControlValue(element, value) {
  if (!element) return null
  const nextValue = String(value ?? "")
  const host = fluentTextControlHost(element)
  const native = fluentNativeControl(host)
  host.value = nextValue
  if (native && native !== host) native.value = nextValue
  return native
}

export function setFluentControlValidity(element, message = "") {
  if (!element) return false
  const nextMessage = String(message ?? "")
  if (typeof element.setValidity === "function") {
    const native = fluentNativeControl(element)
    const anchor = native && native !== element ? native : undefined
    if (anchor && typeof anchor.setCustomValidity === "function") {
      anchor.setCustomValidity(nextMessage)
      element.setValidity(anchor.validity, anchor.validationMessage || undefined, anchor)
      return true
    }
    element.setValidity(nextMessage ? { customError: true } : {}, nextMessage || undefined, anchor)
    return true
  }
  if (!nextMessage && typeof element.elementInternals?.setValidity === "function") {
    element.elementInternals.setValidity({})
    return true
  }
  element.setCustomValidity?.(nextMessage)
  return true
}

async function bridgeWhenDefined(registry, name, reflectedAttributes) {
  let Control = registry?.get?.(name)
  if (!Control && registry?.whenDefined) {
    try {
      await registry.whenDefined(name)
      Control = registry.get?.(name)
    } catch {
      return false
    }
  }
  try {
    return bridge(Control, fluentNativeControl, reflectedAttributes, name)
  } catch {
    return false
  }
}

function bridge(Control, nativeControlFor, reflectedAttributes, name) {
  if (!Control || Control.prototype.__xiaNativeControlBridgeVersion === NATIVE_CONTROL_BRIDGE_VERSION) return false
  if (!Control.prototype.__xiaNativeControlBridge) {
    Object.defineProperty(Control.prototype, "__xiaNativeControlBridge", { configurable: true, value: true })
  }
  Object.defineProperty(Control.prototype, "__xiaNativeControlBridgeVersion", { configurable: true, value: NATIVE_CONTROL_BRIDGE_VERSION })

  if (name === "fluent-textarea") {
    const slotsChanged=Control.prototype.defaultSlottedNodesChanged
    if(typeof slotsChanged==='function')Control.prototype.defaultSlottedNodesChanged=function(){
      // Match native textarea dirty-value semantics: authored slot changes may
      // update the reset baseline, but cannot overwrite an edited draft.
      if(this.userInteracted){queueMicrotask(()=>{this.defaultValue=this.getContent()});return}
      return slotsChanged.call(this)
    }
    // Fluent calls getContent both from its queued slot update and first-frame
    // connection callback. Preserve textarea whitespace at that shared boundary;
    // assigning value before mount alone is overwritten by either callback.
    Object.defineProperty(Control.prototype, "getContent", {
      configurable: true,
      value() {
        const assigned=this.defaultSlottedNodes
        const nodes=assigned?.length?assigned:[...(this.childNodes??[])].filter(node=>node.nodeType!==1||!node.getAttribute?.('slot'))
        return nodes.map(node => {
          if (node.nodeType === 3) return node.textContent ?? ""
          if (node.nodeType === 1) return node.outerHTML ?? ""
          return ""
        }).join("")
      },
    })
  }

  for (const property of DELEGATED_PROPERTIES) {
    const inherited = inheritedDescriptor(Control.prototype, property)
    Object.defineProperty(Control.prototype, property, {
      configurable: true,
      get() {
        const native = nativeControlFor(this)
        return native && native !== this
          ? native[property]
          : inherited?.get?.call(this)
      },
      set(value) {
        const native = nativeControlFor(this)
        if (native && native !== this) native[property] = value
        else inherited?.set?.call(this, value)
      },
    })
  }
  for (const method of DELEGATED_METHODS) {
    const inherited = inheritedDescriptor(Control.prototype, method)?.value
    Object.defineProperty(Control.prototype, method, {
      configurable: true,
      value(...args) {
        const native = nativeControlFor(this)
        return native && native !== this
          ? native[method]?.(...args)
          : inherited?.apply?.(this, args)
      },
    })
  }

  const connected = Control.prototype.connectedCallback
  Control.prototype.connectedCallback = function connectedCallback() {
    const connection=this.__xiaNativeTextConnection=(this.__xiaNativeTextConnection||0)+1
    let retained
    const capture=()=>{const native=nativeControlFor(this);retained={value:readFluentTextControlValue(this),start:native?.selectionStart,end:native?.selectionEnd,direction:native?.selectionDirection}}
    if(name==='fluent-textarea'){
      if(this.userInteracted)capture()
      this.addEventListener?.('input',capture)
    }
    connected?.call(this)
    if(name==='fluent-textarea'){
      const restore=()=>{
        this.removeEventListener?.('input',capture)
        if(!retained||this.__xiaNativeTextConnection!==connection||this.isConnected===false)return
        const native=writeFluentTextControlValue(this,retained.value)
        if(Number.isInteger(retained.start)&&Number.isInteger(retained.end))native?.setSelectionRange?.(retained.start,retained.end,retained.direction)
      }
      const frame=this.ownerDocument?.defaultView?.requestAnimationFrame||globalThis.requestAnimationFrame
      if(frame)frame.call(this.ownerDocument?.defaultView||globalThis,restore)
      else queueMicrotask(restore)
    }
    // Deferred forms can read another field on focusout in this same task,
    // before Fluent's slot queue/first frame. Publish authored text immediately
    // through the shared control authority rather than exposing a transient ''.
    if(name==='fluent-textarea'&&!this.value&&!this.userInteracted){
      const content=this.getContent()
      if(content){this.defaultValue=content;writeFluentTextControlValue(this,content)}
    }
    syncAttributes(this, nativeControlFor(this), reflectedAttributes)
    globalThis.queueMicrotask?.(() => syncAttributes(this, nativeControlFor(this), reflectedAttributes))
    if (this.__xiaNativeAttributeObserver || typeof MutationObserver !== "function") return
    this.__xiaNativeAttributeObserver = new MutationObserver(() => {
      syncAttributes(this, nativeControlFor(this), reflectedAttributes)
    })
    this.__xiaNativeAttributeObserver.observe(this, { attributes: true, attributeFilter: reflectedAttributes })
  }

  const disconnected = Control.prototype.disconnectedCallback
  Control.prototype.disconnectedCallback = function disconnectedCallback() {
    this.__xiaNativeTextConnection=(this.__xiaNativeTextConnection||0)+1
    this.__xiaNativeAttributeObserver?.disconnect?.()
    this.__xiaNativeAttributeObserver = null
    disconnected?.call(this)
  }
  return true
}

function inheritedDescriptor(prototype, property) {
  let current = Object.getPrototypeOf(prototype)
  while (current) {
    const descriptor = Object.getOwnPropertyDescriptor(current, property)
    if (descriptor) return descriptor
    current = Object.getPrototypeOf(current)
  }
  return null
}

function syncAttributes(host, native, attributes) {
  if (!native) return
  // A business validator can run after connection but before this microtask.
  // Carry its error into the same native validity that Fluent republishes.
  if (native !== host && host.validity?.customError) native.setCustomValidity?.(host.validationMessage)
  for (const attribute of attributes) {
    if (host.hasAttribute(attribute)) native.setAttribute(attribute, host.getAttribute(attribute) ?? "")
    else native.removeAttribute(attribute)
  }
  // Fluent's connected callback validates before these native constraints exist.
  // Publish the native control's updated validity to the form-associated host.
  if (native !== host) host.setValidity?.(native.validity, native.validationMessage || undefined, native)
}
