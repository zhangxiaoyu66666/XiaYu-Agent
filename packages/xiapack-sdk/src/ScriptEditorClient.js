const RUNTIME_GLOBAL = "__XIAPACK_SCRIPT_EDITOR_RUNTIME_V1__"

export function createXiapackScriptEditorClient({ windowRef, call, on, editScript }) {
  const mounts = new Map()
  let runtime
  let disposed = false

  function prepare() {
    if (typeof windowRef[RUNTIME_GLOBAL]?.mount === "function") return Promise.resolve(windowRef[RUNTIME_GLOBAL].mount)
    runtime ??= call("host.scriptEditor", { action: "runtime" }).then(({ source, locale }) => {
      const script = windowRef.document.createElement("script")
      script.textContent = source
      windowRef.document.head.append(script)
      script.remove()
      const component = windowRef[RUNTIME_GLOBAL]
      if (typeof component?.mount !== "function") throw Error("XIAPACK_SCRIPT_EDITOR_RUNTIME_INVALID")
      component.setLanguage(locale)
      return component.mount
    }).catch(error => {
      runtime = undefined
      throw error
    })
    return runtime
  }

  async function mount(container, options = {}) {
    if (disposed || container?.ownerDocument !== windowRef?.document || !container.isConnected || mounts.has(container)) {
      throw Error("XIAPACK_SCRIPT_EDITOR_CONTAINER_INVALID")
    }
    const record = { control: null }
    mounts.set(container, record)
    try {
      const factory = await prepare()
      if (disposed || options.signal?.aborted || !container.isConnected) throw Error("XIAPACK_SCRIPT_EDITOR_MOUNT_CANCELLED")
      const control = factory(container, options, { call, on, editScript })
      const release = () => {
        if (mounts.get(container) !== record) return
        mounts.delete(container)
        options.signal?.removeEventListener("abort", release)
        control.dispose()
      }
      record.control = { ...control, dispose: release }
      options.signal?.addEventListener("abort", release, { once: true })
      return record.control
    } catch (error) {
      mounts.delete(container)
      throw error
    }
  }

  return { mount, dispose() {
    disposed = true
    for (const record of mounts.values()) record.control?.dispose()
    mounts.clear()
  } }
}
