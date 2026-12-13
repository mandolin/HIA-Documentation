# @hia-doc/theme-default

## 1.0.0 source candidate

This source tree targets a coordinated 1.0.0 package candidate. It does not
announce npm availability. See the [package migration guide](../../docs/package-v1-migration.md)
for matching dependencies, artifact versions and source compatibility.

中文：当前为1.0.0源码候选，实际发布及工件版本请分别核对迁移说明。


Default static theme assets for HIA HTML output.

This package owns the default CSS and minimal browser-side script. It does not parse HIA IR and does not depend on renderer or CLI packages.

## Current Scope

- `assets/hia-default.css`
- `assets/hia-default.js`
- asset metadata for renderer output
- minimal runtime locale switching for `[data-hia-locale]` blocks
- project view segmented controls for unified project pages
- native nested `<details>/<summary>` Portal IA disclosure, visible `:focus-visible` treatment, active-ancestor styling, and semantic topic slots
- versioned `documentation-portal-theme@0.1.0-draft` metadata, semantic light/dark color tokens, forced-colors adaptation, and print fallback
- `portal.classic`, `portal.graphite`, and `portal.lumen` built-in skins, each supporting `system`, `light`, and `dark`
- visible skin/scheme controls with local reading-preference persistence and build-time no-script defaults
- native topic, member, and source-card disclosure without authored `aria-expanded`
- narrow-viewport stacking and safe wrapping for long documentation field keys

The theme intentionally does not emit or style a WAI-ARIA `tree` contract. Arrow-key navigation and typeahead are not claimed by this first slice; native Tab and Enter/Space disclosure behavior remains authoritative.

## Theme Contract

See the [complete API guide](../../docs/default-theme-api.md) for public exports,
copy ownership, safe color inputs, fixed errors and typed label boundaries.

`documentation-portal-theme@0.1.0-draft` is owned by this package. The contract exposes a metadata-only reference for renderers and a complete light/dark semantic color-token set. Portal pages now provide three owner-local skins and a visible selector. A browser may persist the reader's local skin/scheme preference, but the preference never enters the contract, renderer manifest, presentation profile, or search index.

Existing `--hia-bg`, `--hia-surface`, `--hia-border`, `--hia-text`, `--hia-muted`, `--hia-accent`, `--hia-accent-soft`, `--hia-code-bg`, and `--hia-code-text` variables remain additive aliases. Removing, renaming, or changing the semantics of a token requires a new contract version.

Native `<details>/<summary>` keeps the `open` attribute as the sole disclosure state. Browsers map that state into the accessibility tree, so the theme does not duplicate an authored `aria-expanded` value that could drift. Disclosure remains usable without JavaScript, and print media reveals collapsed content.

中文摘要：本包拥有中性 `documentation-portal-theme@0.1.0-draft` contract，并提供 Classic、Graphite、Lumen
三套 Portal-owned skin、system/light/dark 配色、可见选择器和本地阅读偏好。偏好不进入 profile/manifest/search；第三方
主题市场与完整 Portal P6/P7 仍不在当前范围。

## Brand colors

`getDefaultThemeAssets({ colors: { accent: "#0f4f82" } })` returns new asset records with validated semantic hex-color overrides.
默认常量不变；只接受既有token与安全十六进制颜色，不接受CSS代码。配色需按所选scheme复核对比度。
See [shared assets and branding](../../docs/shared-theme-assets.md).

## Deep navigation trees

The Portal directory uses a 12px chevron column, 10px depth steps and 1px branch guides with 2px elbows at the default root font size. A separate chevron expands a branch, and selecting its title opens the article when the branch also has one. Tab and Enter or Space operate the native controls. The static page index remains available with JavaScript disabled.

Set the base indentation on the shell in your stylesheet. The theme uses the same depth step across the tree and keeps the disclosure control separate from the article action. Very deep trees scroll within the directory.

```css
.hia-shell { --hia-tree-indent: .625rem; }
```

中文说明：通用 Portal 目录使用紧凑图标和 1px 分支线，折角半径为 2px。箭头负责收展，有正文的分支可通过标题直接打开正文。默认字号下箭头列宽 12px，每级缩进 10px，带正文的分支保留 24px 收展区。同层的图标和文字对齐，极深层级可在目录内滚动。禁用 JavaScript 后可继续使用静态页面索引。

## Font Policy

The default theme does not bundle, download or redistribute font files. Its CSS only references local open-source font families and generic browser fallbacks.

- UI text prefers `Inter`, `Noto Sans SC`, `Source Han Sans SC` and `Sarasa Gothic SC`.
- Code and source locations prefer `Sarasa Mono SC`, `Sarasa Fixed SC`, `Noto Sans Mono CJK SC`, `Source Han Mono SC`, `Cascadia Code`, `JetBrains Mono` and `Fira Code`.

## Release Notes

### 0.1.4

- Fixes deep navigation label collapse, excessive indentation and competing open actions. Adds `--hia-tree-indent` and keeps extremely deep overflow within the sidebar.
- 修复深层标签逐字换行、缩进过大和打开按钮挤压；极深层级保持局部滚动。

### 0.1.1

- Rehearses the post-bootstrap npm Trusted Publisher path with a metadata-only patch release.
