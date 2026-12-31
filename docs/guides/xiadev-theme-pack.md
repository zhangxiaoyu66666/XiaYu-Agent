# Theme Package (`.xiadev-theme`) Guide

## Host styles and recovery

Use class, ID, `data-*`, `aria-*` or `:scope` selectors. Keep each selector within 12 parts and each rule within eight selectors. The host accepts up to 256 rules, 1,024 declarations and 12,000 syntax nodes. Supported properties cover colors, border radii, font family, weight and style, fill and stroke. Layout, hit testing, opacity, filters, motion, custom property declarations, universal selectors, nested rules, at-rules and `!important` are rejected. Put richer visuals inside a scene.

Import, marketplace validation and runtime loading check host styles. Use opaque `text` with at least 4.5∶1 contrast against the composited `appBg` and `panel` stops. Keep the foreground on the same side of every gradient. The host chooses ink for solid title bars. Settings navigation and confirmations use host colors. Author rules cannot reach settings or dialogs. Confirm imported themes within 20 seconds or the previous selection returns.

Foreground variables may reference only host ink roles. The settings button keeps its built-in glyph. For custom ink use an opaque literal, such as #242424.
Use solid text. Text, fill, stroke, caret and accent paints need at least 4.5∶1 contrast. Pair local inversions on the same selector, for example `.badge { color: #111; background-color: #f5c542 }`. A background without its own text color must remain legible with inherited text, including colors from opaque parent rules. Specify both colors together when changing a local palette. The installer signs the palette and the loader rechecks the sheet. Review overlapping selectors in the actual interface.


The desktop stores approvals, summaries, details and retirement keys together in `theme-assets/scene-approvals.sqlite3`. Temporary leases protect unpublished imports. Windows fetch the selected detail on demand. Clearing browser data cannot remove registrations. Reimport source archives from pre-release installations.

Scenes and the slideshow may declare up to 32 distinct images or videos. PNG, JPEG, WebP, GIF, WebM and MP4 count. Still images may reach 4096 × 4096. Video and animation frames allow up to 4096 pixels per side and 4096 × 2160 pixels in area. Count each scene use separately and add the largest slideshow item. All surfaces share 64 × 1024² pixels (256 MiB for one RGBA8 copy), including up to 16 × 1024² pixels of moving media. Still and animated images also share 128 × 1024² full-frame pixels with up to 512 frames per file. Use one decoder element per declared movie per scene. Release the previous source before reusing it. Hidden windows unload scenes. Respect reduced motion.

Original assets, generated renditions, scene files and indexes share the 64 MiB installation ceiling. Import charges every distinct slide. Animated files share 2,048 frames with at most 512 per file. FFprobe checks movie dimensions, duration, packet count, frame rates and bit rates. Keep each movie within 300 seconds, about 60 fps and 50 Mbit/s. Video timing uses packet timestamps and the average stream rate. The home slideshow contributes its most demanding slide to the playback budget. Other simultaneous scenes add their own costs. Use each moving asset once per scene, including CSS backgrounds and SVG images. Workers and nested frames, including blank frames, are prohibited.

Settings → Extensions → Performance offers Auto, Low, Medium and High for themes, pets and plugins together. The table gives automatic thresholds. Desktop scenes receive `xiaTheme.quality` at mount. Its values are `low`, `medium` and `high`. Draw against the actual image dimensions. Authors can use this tier to select particle counts or video assets.

| Tier | Physical memory and dedicated memory on one hardware adapter | Longest still edge | Animation callbacks |
| --- | --- | --- | --- |
| High | RAM > 16 GiB and VRAM ≥ 4 GiB | Original, up to 4096 | Display rate |
| Medium | Below high, RAM > 8 GiB and VRAM ≥ 2 GiB | 2048 | About 30 fps |
| Low | Other or unknown hardware | 1024 | About 15 fps |

Import preserves originals and generates proportional smaller renditions of large stills. Integrity checks and disk quotas cover them. Animated images and movies retain their timing and resolution. At 80% RAM use or below 4 GiB available, the ceiling is medium. At 90% or below 2 GiB available, it is low. Showing a hidden window reevaluates the tier. Shared GPU pressure can temporarily reduce callbacks further. Pacing applies to `requestAnimationFrame`.

**English** | [简体中文](xiadev-theme-pack.zh-CN.md)

For packaging, installation, and same-ID updates, see the [custom components and SDK guide](CUSTOMIZATION_SDK.md).

The v1 root `manifest.json` declares `schema: "xia-agent.theme-pack.v1"` and a `theme` with its stable ID, version, and required color tokens. From the repository run `powershell -NoProfile -File ./scripts/build/pack-component.ps1 -Source ./my-theme -Output ./my-theme.xiadev-theme`, then import it in Settings → Appearance → External Themes.

A `.xiadev-theme` changes XiaYu Agent colors, backgrounds, title-bar decorations, and selected Fluent icons. A theme can also render its own HTML, CSS, and JavaScript in declared scene slots.

Scenes run in an isolated sandbox. Use [XIAPACK](XIAPACK_PLUGIN_SYSTEM.md) for project access, editor commands, and Agent capabilities.

## Quick Start

1. Create a folder with `manifest.json` at its root.
2. Start with a theme ID, version, and the five required color tokens, then verify that it imports.
3. Put optional images under `assets/`, then configure backgrounds, decorations, or icons.
4. ZIP `manifest.json` and any `assets/` or `runtime/` directories directly at the archive root.
5. Rename `.zip` to `.xiadev-theme`.
6. Import it from Settings → Appearance → External Themes.

## Minimum Theme

A minimum theme needs no image assets:

```text
my-theme.xiadev-theme
└─ manifest.json
```

```json
{
  "schema": "xia-agent.theme-pack.v1",
  "theme": {
    "id": "midnight-blue",
    "version": "1.0.0",
    "label": "Midnight Blue",
    "note": "A restrained dark-blue theme",
    "colorScheme": "dark",
    "tokens": {
      "appBg": "#10151d",
      "titlebarBg": "#151c26",
      "panel": "#1b2430",
      "text": "#e7edf5",
      "accent": "#5aa9ff"
    }
  }
}
```

The five required tokens are `appBg`, `titlebarBg`, `panel`, `text`, and `accent`.

`theme.id` is a stable identity with 2–48 characters. It accepts lowercase letters, digits, and hyphens, and starts with a letter or digit. `label` accepts up to 80 characters and `note` up to 180. `colorScheme` is `light` or `dark` and identifies the theme's overall color system.

## Version, Author, and Compatibility

- `version` is required and uses strict Semantic Versioning, for example `1.0.0` or `2.0.0-beta.1`.
- `author` is optional. After trimming whitespace and removing control characters, it must contain 1–120 Unicode characters.
- Optional `host` declares the supported application versions. Supply both `minVersion` (inclusive) and `maxVersionExclusive` (exclusive), with the minimum lower than the maximum in SemVer precedence. For example, `"host": { "minVersion": "0.2.0", "maxVersionExclusive": "1.0.0" }` allows XiaYu Agent `0.2.2`.

Settings shows the version, author when supplied, and compatibility. If an app update places an installed theme outside its declared range, Settings keeps the theme available for removal and disables selection. New imports must match the current application version.

## Full Package Layout

```text
example.xiadev-theme
├─ manifest.json
├─ assets/
│  ├─ titlebar-center.png
│  ├─ startup-background.webp
│  ├─ home-background.webp
│  ├─ project-sidebar.webp
│  ├─ agent-panel.webp
│  ├─ workspace.webp
│  ├─ app-logo.png
│  ├─ save.svg
│  ├─ home-slide-01.webp
│  └─ fonts/
│     └─ reading-sans.woff2
└─ runtime/
   └─ workspace.css
```

Every referenced image must be under `assets/`. Use forward slashes such as `assets/save.png`; backslashes, absolute paths, and `../` are rejected.

## Color Tokens

Only approved visual variables can be changed. Unknown token names are ignored.

<!-- theme-vocabulary:start -->
All tokens: `appBg`, `titlebarBg`, `shellBg`, `panel`, `panelStrong`, `controlBg`, `controlBgSoft`, `text`, `muted`, `line`, `lineStrong`, `accent`, `accentSoft`, `shadow`, `danger`, `success`, `warning`.

Decoration slots: `titlebarLeft`, `titlebarCenter`, `titlebarRight`.

Background slots: `startup`, `home`, `projectSidebar`, `agentPanel`, `workspace`.

Scene slots: `startup`, `home`, `projectSidebar`, `agentPanel`, `workspace`, `sidebarWidget`, `agentWidget`.

Stylesheet surfaces (`data-xia-theme-surface`): `titlebar`, `home`, `project-sidebar`, `agent-panel`, `workspace`, `statusbar`.

Manifest fields: `version`, `author`, `host`, `minVersion`, `maxVersionExclusive`, `fonts`, `height`.
<!-- theme-vocabulary:end -->

| Token | Purpose |
| --- | --- |
| `appBg` | Outermost application background |
| `titlebarBg` | Title-bar background |
| `shellBg` | Main workspace shell |
| `panel`, `panelStrong` | Standard and emphasized panels |
| `controlBg`, `controlBgSoft` | Inputs, buttons, and other controls |
| `text`, `muted` | Primary and secondary text |
| `line`, `lineStrong` | Standard and emphasized boundaries |
| `accent`, `accentSoft` | Primary accent and subtle accent surface |
| `shadow` | Panel shadow |
| `danger`, `success`, `warning` | Semantic status colors |

Colors support hexadecimal, `rgb()`, `rgba()`, `hsl()`, and `hsla()`. Only `appBg` and `shellBg` accept restricted `linear-gradient()` or `radial-gradient()` values. `shadow` accepts a restricted shadow value. Tokens cannot contain `url()`, semicolons, braces, or HTML fragments.

An optional `palette` contains up to six preview colors:

```json
"palette": ["#10151d", "#5aa9ff", "#e7edf5"]
```

## Background Images

The new tab page and the marketplace share the `home` background. The chat tab and the AI panes in guided and professional modes share `agentPanel`. This applies to static images and animated scenes. Only visible slots in the active tab run scenes.

A background can be a direct path:

```json
"backgrounds": {
  "home": "assets/home-background.webp"
}
```

Use an object to control presentation:

```json
"backgrounds": {
  "home": {
    "asset": "assets/home-background.webp",
    "fit": "cover",
    "position": "center",
    "overlay": 0.58
  }
}
```

- `asset` is a path below `assets/`.
- `fit` is `cover`, `contain`, `auto`, or `stretch`.
- `position` is `center`, `top`, `right`, `bottom`, `left`, or one of the four corners: `top left`, `top right`, `bottom left`, `bottom right`.
- `overlay` ranges from `0` to `0.95`. A larger value makes the foreground surface more opaque and the background less prominent, usually improving readability.

All five background slots:

```json
"backgrounds": {
  "startup": { "asset": "assets/startup-background.webp", "fit": "cover", "position": "center", "overlay": 0.58 },
  "home": { "asset": "assets/home-background.webp", "fit": "cover", "position": "center", "overlay": 0.42 },
  "projectSidebar": { "asset": "assets/project-sidebar.webp", "fit": "cover", "position": "center", "overlay": 0.70 },
  "agentPanel": { "asset": "assets/agent-panel.webp", "fit": "cover", "position": "top", "overlay": 0.72 },
  "workspace": { "asset": "assets/workspace.webp", "fit": "cover", "position": "center", "overlay": 0.78 }
}
```

## Title-Bar Decorations

The title bar exposes left, center, and right decoration slots:

```json
"decorations": {
  "titlebarCenter": "assets/titlebar-center.png"
}
```

Decoration images do not receive pointer events and cannot cover window controls. Transparent PNG or WebP is recommended. Check cropping at several window widths.

## Custom Icons

`icons` uses internal Fluent icon names as keys:

```json
"icons": {
  "appLogo": "assets/app-logo.png",
  "save": "assets/save.svg",
  "folderOpen": "assets/folder-open.png"
}
```

Common keys include `appLogo`, `save`, `folderOpen`, `settings`, `bot`, `send`, `add`, `dismiss`, and `arrowUndo`. Missing entries continue using built-in icons. An icon key starts with a lowercase letter, then accepts ASCII letters or digits, with a maximum length of 48 characters.

Use transparent PNG or WebP, or a static SVG with enough internal padding. `appLogo` replaces the startup icon the next time the startup screen is shown. The SVG profile supports shapes, paths, groups, gradients, clipping, masks, and same-file fragment references in supported attributes, such as `fill="url(#paint)"`. Use paths for lettering. Scripts, event attributes, animation, foreign elements, embedded images, inline style, and external resources are rejected.

### Title bar icon sets

Choosing **⋮ → Customize title bar → Icon set → Use theme** applies the current theme’s icons together. **Built-in** restores the title bar icons independently of other theme assets. Themes cannot change button order, visibility, shortcuts, or extension permissions. The app keeps control of Settings, More, and the window controls.

Use `titlebarSearch`, `titlebarSave`, `titlebarUndo`, `titlebarRedo`, `titlebarRibbon`, `titlebarExtensions`, `titlebarFeedback`, and `titlebarManual` in the same `icons` object. For example, `"titlebarSave": "assets/top-save.svg"` changes only the title bar Save icon. Missing entries use the general theme icon, such as `save`, then the built-in glyph. Draw the ribbon chevron pointing down. The app rotates it when the ribbon expands.

For a pinned extension, append its ID to `titlebarPin`. Keep lowercase letters and digits, replace periods, hyphens, and underscores with uppercase `D`, `H`, and `U` respectively, and prefix existing uppercase letters with `X`. For example, `dev.localisation` uses `titlebarPindevDlocalisation`. Missing artwork and keys longer than 48 characters fall back to initials.

## Local Fonts

Declare up to four WOFF2 files in `theme.fonts`. Each file must be at most 2 MiB and live directly under `assets/fonts/`. A family name starts with an ASCII letter and is up to 48 characters long. Use only ASCII letters, digits, spaces, or hyphens, omit trailing spaces, and choose names that are distinct when case is ignored.

```json
"fonts": { "Reading Sans": "assets/fonts/reading-sans.woff2" },
"stylesheet": "runtime/workspace.css"
```

The app registers the declared font and releases it when the theme changes. Reference the family in the theme stylesheet using `font-family`. Use fonts you have permission to redistribute.

## Home Slideshow

The home page can play up to eight images in manifest order:

```json
"homeSlideshow": {
  "intervalMs": 5000,
  "slides": [
    {
      "image": "assets/home-slide-01.webp",
      "name": "Character name",
      "tip": "One short description"
    }
  ]
}
```

`intervalMs` is clamped to 2000–30000 milliseconds. A slide `name` accepts 80 characters and `tip` accepts 180.

Use `media` for a bundled GIF, MP4, or WebM. An optional `image` supplies a static poster while loading or when reduced motion is enabled. Static slides use `image` alone.

```json
"homeSlideshow": {
  "slides": [
    { "media": "assets/portrait.webm", "image": "assets/poster.webp", "name": "Portrait" }
  ]
}
```

Slides may mix still images, GIFs, and videos. Only the active slide plays. Videos loop muted, and the app releases playback when the slide changes or the home view closes. Animated media uses the advanced package limits of 32 MiB per file and 64 MiB for the archive. Bundle the media in the theme ZIP.

## Complete Manifest Example

```json
{
  "schema": "xia-agent.theme-pack.v1",
  "theme": {
    "id": "example-red",
    "version": "1.0.0",
    "author": "Example Studio",
    "host": { "minVersion": "0.2.0", "maxVersionExclusive": "1.0.0" },
    "label": "Example Red",
    "note": "A dark-red example theme",
    "colorScheme": "dark",
    "palette": ["#18090c", "#c52b36", "#f2d8b0"],
    "tokens": {
      "appBg": "linear-gradient(135deg, #18090c, #2b1015)",
      "titlebarBg": "rgba(53, 9, 15, 0.88)",
      "shellBg": "#1c0c0f",
      "panel": "#241014",
      "panelStrong": "#30161b",
      "controlBg": "#35191f",
      "controlBgSoft": "#2a1418",
      "text": "#f2d8b0",
      "muted": "#bd9f91",
      "line": "#6f343b",
      "lineStrong": "#98505a",
      "accent": "#c52b36",
      "accentSoft": "rgba(197, 43, 54, 0.20)",
      "shadow": "0 18px 48px rgba(0, 0, 0, 0.45)",
      "danger": "#ff6b72",
      "success": "#5ec98b",
      "warning": "#e8b65b"
    },
    "decorations": {
      "titlebarCenter": "assets/titlebar-center.png"
    },
    "backgrounds": {
      "startup": { "asset": "assets/startup-background.webp", "fit": "cover", "position": "center", "overlay": 0.58 },
      "home": { "asset": "assets/home-background.webp", "fit": "cover", "position": "center", "overlay": 0.42 },
      "projectSidebar": { "asset": "assets/project-sidebar.webp", "fit": "cover", "position": "center", "overlay": 0.70 },
      "agentPanel": { "asset": "assets/agent-panel.webp", "fit": "cover", "position": "top", "overlay": 0.72 },
      "workspace": { "asset": "assets/workspace.webp", "fit": "cover", "position": "center", "overlay": 0.78 }
    },
    "icons": {
      "appLogo": "assets/app-logo.png",
      "save": "assets/save.svg"
    },
    "fonts": { "Reading Sans": "assets/fonts/reading-sans.woff2" },
    "stylesheet": "runtime/workspace.css",
    "homeSlideshow": {
      "intervalMs": 5000,
      "slides": [
        { "image": "assets/home-slide-01.webp", "name": "Character name", "tip": "Character description" }
      ]
    }
  }
}
```

## Package, Import, and Remove

Select `manifest.json` and any `assets/` or `runtime/` directories, create a ZIP, and rename it.

```text
example-red.zip → example-red.xiadev-theme
```

Import it through Settings → Appearance → External Themes. Colors and most slots follow the current theme switching flow. The startup background and `appLogo` are used the next time the startup screen appears. External themes can be removed from the same settings area.

The importer validates the manifest and referenced resources. The app stores static assets and scene files in a private directory. Scene files load while their theme is selected and the slot is visible.

## Custom Scenes

Set `theme.stylesheet` to a CSS file under `runtime/`, up to 128 KiB, such as `"stylesheet": "runtime/workspace.css"`. Native browser CSS parsing and `@scope` confine it to the application root while that theme is selected. It can style panels, typography, borders, and interaction states. Theme changes unload it automatically, and settings windows apply it independently. `:scope` selects the application root. Declare media through backgrounds, icons, home media, or scene assets. Stylesheets do not support CSS escapes, `@import`, `@font-face`, `url()`, or `image-set()`.

Use `data-xia-theme-surface` for the stable application regions listed above. For example, `[data-xia-theme-surface="workspace"] { font-family: "Reading Sans", sans-serif; }` in `runtime/workspace.css` applies a bundled font to the workspace. Internal application class names may change between releases.

Add `"interactive": true` to `scenes.startup` to keep an interactive startup presentation visible while the workspace loads. Signal completion with `parent.postMessage({ type: "xia-theme:startup-complete" }, "*")`. The host accepts completion only from the active startup frame, provides a skip button, and closes the presentation after 120 seconds. Hiding the window releases it. Reduced motion skips it. Interactive startup runs once during application startup.

Add the optional `scenes` object under `theme`. Bundle the files in the same ZIP and distribute the package independently. A minimal scene requires one HTML fragment:

```json
"scenes": {
  "startup": { "html": "runtime/startup.html" }
}
```

- `html` is required and supplies the sandbox document body. Optional `css` and `script` point to `.css` and `.js` files under `runtime/`. Bundle JavaScript as one classic script.
- The optional `assets` array references PNG, JPEG, WebP, GIF, MP4, WebM, MP3, WAV, OGG, or FLAC files under `assets/`. Set media element URLs in JavaScript with `xiaTheme.assets["assets/name.webm"]`. Codec availability depends on the WebView.
- `xiaTheme` also exposes `slot`, `locale`, `colorScheme`, and `reducedMotion`. Scene CSS applies inside its frame. Host controls use theme tokens. The sandbox has no host DOM, project access, Tauri IPC, or network request API.
- `home`, `projectSidebar`, `agentPanel`, and `workspace` paint behind content and leave input to the host. `startup` defaults to this decorative mode and ends with the startup screen. Setting `interactive: true` selects the interactive startup flow described above. Reduced motion uses the static appearance.
- Interactive slots `sidebarWidget` and `agentWidget` accept an optional integer `height` from 72 to 240 CSS pixels and default to 112. Include keyboard support, a visible focus indicator, and accessible names. Start audible media on user activation. Scenes are destroyed on theme changes or when the window is hidden and recreated when visible.
- A scene package supports up to 64 MiB and 192 ZIP entries. Installed scene files total up to 64 MiB with 32 MiB per file and 256 KiB per HTML, CSS, or JS file. Static themes and their images retain the limits below.

Start with the [minimal template](../../examples/xiadev-theme/minimal/), or see the startup scene, dynamic wallpaper, and local audio player in [Xia Cyber Red](../../examples/xiadev-theme/cyber-red/). Include only media you created or have permission to redistribute.

## Limits and Common Errors

| Limit | Current value |
| --- | --- |
| Standard theme archive | Up to 8 MiB, plus up to 2 MiB for each declared font |
| ZIP entries | 192 maximum |
| `manifest.json` | 64 KiB maximum |
| Title-bar decoration | 512 KiB each |
| Background or slideshow image | 1.5 MB each |
| Icon | 128 KiB each |
| Total referenced image bytes | 3 MiB maximum |
| Backgrounds | 5 maximum |
| Icons | 128 maximum |
| Fonts | Up to 4, each up to 2 MiB |
| Home slides | 8 maximum |

Image slots support PNG, JPEG, and WebP. Icons also accept SVG in the static profile above. The importer verifies the referenced file formats.

Common errors:

- an extra ZIP wrapper directory hides `manifest.json` from the archive root;
- `schema` is not `xia-agent.theme-pack.v1`;
- the version is missing or invalid, author information is invalid, or the declared host range excludes the installed application version;
- `id` contains uppercase letters, underscores, or spaces;
- one of the five required color tokens is missing;
- an image is outside `assets/`, uses backslashes, or contains `../`;
- a gradient is assigned to a token that accepts solid colors only;
- a `.webp` path points to data that is not actually WebP;
- a bright background uses an overlay too low for readable text.

Start with the minimum theme, confirm one successful import, and then add backgrounds, decorations, and icons one group at a time. This keeps configuration failures easy to isolate.
