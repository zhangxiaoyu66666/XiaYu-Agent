import './FluentBasicControls.js'
import { installSplitLayout } from './FluentSplitLayout.js'
import { webDarkTheme, webLightTheme } from '@fluentui/tokens'
import { setTheme } from '@fluentui/web-components/theme/set-theme.js'

export {
  renderProgressRing,
  createProgressRingElement,
  syncProgressRing,
  renderProgressLabel,
  syncProgressLabel,
} from './ProgressRing.js'
export { isFluentDropdownSyncing, fluentDropdownValue, setFluentDropdownValue, updateFluentDropdownOptions } from './FluentDropdownValue.js'
export { fluentNativeControl, readFluentTextControlValue, setFluentControlValidity, writeFluentTextControlValue } from './FluentNativeControlBridge.js'

// Base Fluent tokens live in a stylesheet. The iframe host supplies the
// active application token overrides as inline properties on <html>.
export function installXiapackFluentTheme() {
  installSplitLayout(document)
  const root = document.documentElement
  const update = () => setTheme(root.dataset.colorScheme === 'dark' ? webDarkTheme : webLightTheme)
  update()
  root.addEventListener('xiapack-theme-change', update)
  return () => root.removeEventListener('xiapack-theme-change', update)
}
