// Fluent's checkbox shadow tree exposes indicator slots only. Associate plain
// inline captions with a real label, leaving authored external labels alone.
export function defineCaptionedCheckbox(Checkbox, definition) {
  class CaptionedCheckbox extends Checkbox {
    #caption
    #observer

    connectedCallback() {
      super.connectedCallback()
      this.#observer ??= new MutationObserver(() => this.#syncCaption())
      this.#observer.observe(this, { childList: true, characterData: true, subtree: true,
        attributes: true, attributeFilter: ['hidden', 'id', 'disabled'] })
      this.#syncCaption()
    }

    disconnectedCallback() {
      this.#observer?.disconnect()
      this.#caption?.remove()
      super.disconnectedCallback()
    }

    #syncCaption() {
      const text = Array.from(this.childNodes).filter(node => node.nodeType === 3)
        .map(node => node.textContent).join('').trim()
      if (!text || !this.isConnected) {
        this.#caption?.remove()
        return
      }
      const nested = Boolean(this.closest('label'))
      const tag = nested ? 'span' : 'label'
      if (this.#caption?.localName !== tag) {
        this.#caption?.remove()
        this.#caption = this.ownerDocument.createElement(tag)
        this.#caption.style.marginInlineStart = 'var(--spacingHorizontalS, 8px)'
        this.#caption.style.overflowWrap = 'anywhere'
      }
      const caption = this.#caption
      if (!nested) {
        if (!this.id) this.id = 'fluent-check-' + crypto.randomUUID()
        caption.htmlFor = this.id
      }
      if (caption.textContent !== text) caption.textContent = text
      caption.hidden = this.hidden
      caption.style.color = this.disabled ? 'var(--colorNeutralForegroundDisabled)' : ''
      caption.style.cursor = this.disabled ? 'default' : 'pointer'
      if (this.nextSibling !== caption) this.after(caption)
    }
  }
  CaptionedCheckbox.define(definition)
}
