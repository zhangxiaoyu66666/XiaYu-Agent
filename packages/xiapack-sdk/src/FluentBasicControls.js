import '@fluentui/web-components/button/define.js'
import { Checkbox } from '@fluentui/web-components/checkbox/class.js'
import { definition as checkboxDefinition } from '@fluentui/web-components/checkbox/definition.js'
import { defineCaptionedCheckbox } from './FluentCheckboxCaption.js'
import '@fluentui/web-components/dropdown/define.js'
import '@fluentui/web-components/listbox/define.js'
import '@fluentui/web-components/option/define.js'
import { TextInput } from '@fluentui/web-components/text-input/class.js'
import { definition as textInputDefinition } from '@fluentui/web-components/text-input/definition.js'
import { TextArea } from '@fluentui/web-components/textarea/class.js'
import { definition as textAreaDefinition } from '@fluentui/web-components/textarea/definition.js'
import { defineFluentTextControls } from './FluentNativeControlBridge.js'

defineCaptionedCheckbox(Checkbox, checkboxDefinition)
defineFluentTextControls({ TextInput, textInputDefinition, TextArea, textAreaDefinition })
