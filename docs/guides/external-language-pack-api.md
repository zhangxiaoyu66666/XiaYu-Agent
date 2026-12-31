# XiaDev Language Pack

语言包与插件、Skill、桌宠及主题的完整使用边界见总说明 `CUSTOMIZATION_SDK.zh-CN.md`。

安全模式只提供内置语言。启动恢复、跨窗口同步和手动挂载都会遵守这一限制。手动安全模式正常退出后保留原选择。选择「全部停用外部扩展并重启」后，应用切换到独立的偏好记录，外挂语言挂载列表为空。要再次使用，请重新选择语言包源文件。

用户安装文件扩展名为 `.xiadev-language-pack`，文件内容是 ZIP。设置页只接受该格式。

ZIP 根目录必须包含：

- `manifest.json`：语言类型、回退规则和 HOI4 YML 映射。
- `translations.json`：与 `src/i18n` 资源键结构相同的翻译对象。

## manifest.json

```json
{
  "schema": "xia-agent.language-pack.v1",
  "language": {
    "id": "ja-JP",
    "label": "日本語",
    "note": "日本語 UI",
    "direction": "ltr",
    "fallback": "en-US"
  },
  "hoi4": {
    "localisation": {
      "locale": "l_english",
      "folder": "english"
    }
  }
}
```

`language.id` 使用 BCP 47 风格语言代码。`direction` 支持 `ltr` 和 `rtl`。

`hoi4.localisation` 必填，它决定该界面语言默认读取、创建和优先显示哪一种 HOI4 YML：

- 英语：`l_english` / `english`
- 简体中文：`l_simp_chinese` / `simp_chinese`
- 法语：`l_french` / `french`
- 德语：`l_german` / `german`
- 西班牙语：`l_spanish` / `spanish`

若界面语言没有对应的 HOI4 本地化，语言包开发者必须自行选择一个回退目标。例如日语包可以明确选择英语 YML；程序不会自动回退到中文。

## translations.json

```json
{
  "settings": {
    "title": "Settings"
  }
}
```

允许只翻译部分资源键，缺失项按 `language.fallback` 回退。禁止 `__proto__`、`prototype`、`constructor` 等不安全键。

## 开发接口

设置页挂载 ZIP 时由 Rust `zip` 库解析。以下 `window.xiaI18n` 接口属于宿主页面的测试与集成入口，接受已经解包并合并翻译内容的对象。XIAPACK 沙箱不能读取宿主的 `window`，这些方法不是插件 Host RPC：

```js
window.xiaI18n.registerLanguagePack(unpackedLanguagePack)
window.xiaI18n.mountLanguagePack(unpackedLanguagePack)
window.xiaI18n.unmountLanguagePack("ja-JP")
window.xiaI18n.listLanguagePacks()
```

需要替换已有自定义语言时，注册或挂载调用显式传入第二个参数 `{ replace: true }`；设置页的同语言重新导入已使用该替换选项。

挂载内容会持久化并同步到其他窗口。卸载当前语言包时自动切回默认语言；内置 `zh-CN` 与 `en-US` 不允许覆盖或卸载。
