# HIA-Documentation-Sys

HIA-Documentation-Sys 面向开发者与人工智能，将源码注释、领域语义、双语字段和来源关系组织为可阅读、可追溯的文档。JavaScript、HTML、CSS与.NET的领域工具链由各维护仓库提供，本仓库承载共享核心体系。

核心 monorepo 包含语言无关文档模型、文档化配置规范运行时、共享配置、HTML渲染器、命令行工具、语言服务器协议、VS Code接入和JSDoc适配桥接。安装、构建与持续集成命令均在本仓库根目录执行，依赖及锁文件由本仓库管理。

## 快速命令

```bash
mise install
corepack prepare pnpm@10.34.4 --activate
pnpm install
pnpm run build
pnpm run test:unit
pnpm run test:e2e
pnpm run check
pnpm run release:gate
pnpm run license:audit
pnpm run smoke:published-jsdoc
pnpm run hia -- --help
pnpm run hia -- docs build --input fixtures/basic.hia.json --out dist/docs
pnpm run hia -- docs build --input fixtures/basic.hia.json --out dist/docs-en --locale en
pnpm run hia -- docs build --jsdoc-integration fixtures/jsdoc-integration.real-basic.json --out dist/jsdoc-docs --locale zh-CN
pnpm run hia -- docs build --project-manifest fixtures/project-mixed.hia-project.json --out dist/project-docs
pnpm run hia -- docs build --config hia.config.example.json
```

## 官网源码与本地预览

HIA-Documentation-Sys 的中英产品页面与初始文档入口使用独立静态构建。运行 `pnpm site:build`、`pnpm site:check` 和 `pnpm site:preview`；使用方式、路由与能力范围见 [官网源码说明](site/README.md)。产物位于 `dist/official-web-preview/`，该命令不替换现有参考站或执行部署。

## Contract Baseline

当前 core document schema 为 `1.0.0`，text i18n、source 子模型与 protocol envelope 均为 `1.0.0`；精确保留文档/子模型 `0.2.0` 与 envelope `0.1.0` 的旧版读取。config、renderer manifest 和 JSDoc adapter bridge 仍为 `0.1.0`。包版本、工件契约版本和系统正式发行分别管理。

系统 1.0.0 已发布，七仓共 45 个 npm 包，含 13个必要主仓包。独立语言服务器及私有 VS Code 开发壳单独版本化。见[正式发行清单](release/stable-publication.json)和[版本及归档指南](docs/package-candidates.md)。

开发者入口：

- `docs/contract-index.md`: 主仓实现侧 contract 索引。
- `docs/generated-documentation-binding-contract.md`: 生成式文档绑定 sidecar contract、隐私与 doc-source-map linkage 边界。
- `docs/target-owner-adoption-kit-contract.md`: owner-operated adoption kit、Portal metadata projection 与权限边界。
- `docs/enterprise-baseline-current-owner-workflow-contract.md`: 企业 owner baseline/current 组合、deferred 语义与零目标权限边界。
- `docs/versioning.md`: package 与 contract 版本策略。
- `docs/compatibility-matrix.md`: 当前 runtime、package、contract 和 fixture 兼容矩阵。
- `docs/core-fixture-contract.md`: core schema、fixture 和 validator contract。
- `docs/configuration.md`: `hia.config.json` 配置契约。
- `docs/profile-authoring-guide.md`: documentation profile 编写入口。
- `docs/profile-distribution.md`: official profile 分发、版本和扩展策略。
- `docs/schema-distribution.md`: schema catalog、owner boundary、JSON exports 与发布门禁。
- `docs/migration-guide.md`: JSDoc、CSSDOC、SassDoc、TSDoc/API Extractor/TypeDoc 和 Pug/HTMDoc 迁移入口。
- `docs/project-manifest-guide.md`: project docs manifest 编写入口。
- `docs/unified-html-demo.md`: JSDoc/CSSDoc/HTMDoc 统一 HTML demo。
- `docs/user-acceptance-checklist.md`: CLI、renderer、IDE shell 用户验收清单。
- `docs/ide-usage.md`: VS Code/LSP 使用入口。
- `docs/dependency-license-audit.md`: 直接依赖许可证审计和新增依赖策略。
- `docs/dependency-review-template.md`: 新增第三方依赖前的审查模板。
- `docs/release-governance.md`: release class、checklist、satellite gate 和 npm 发布治理。
- `docs/security-policy.md`: 安全报告、依赖安全、secret、source content 和 CI 安全基线。
- `docs/ide-integration-boundary.md`: IDE shell 与 LSP/CLI/renderer 的分层接入边界。
- `docs/adapter-authoring-notes.md`: adapter 作者指南。
- `docs/ci.md`: GitHub Actions baseline 和失败排查入口。
- `docs/example-fixture-governance.md`: examples、fixtures 与 generated output 治理规则。
- `docs/published-jsdoc-usage.md`: 已发布 JSDoc plugin/theme 的 npm 使用路径。
- [卫星包 API 生成](docs/satellite-package-api-generation.md)说明原生 JSDoc 公开声明、聚合作用域与授权源码的参考站接入。
- `docs/release-gate.md`: 发布前检查和 JSDoc 卫星包发布流程。

## 子目录

- `packages/`: 核心模型、profile runtime、插件 SDK、解析器、渲染器、主题和 LSP。
- `plugins/`: 官方内置插件或示例插件。
- `apps/`: VS Code 插件、桌面端等应用壳。
- `web/`: 官网、文档站、在线演示等 Web 入口。
- `examples/`: 使用样例和插件作者示例。
- `fixtures/`: 解析器、渲染器和兼容性测试用例。
- `tests/`: 跨包集成测试。
- `tools/`: 维护、构建、发布、代码生成等脚本。
- `docs/`: 主仓库公开或内部工程文档。

## 包与应用

- `packages/core`: 语言无关、IDE 无关、渲染器无关的 HIA 文档模型和协议。
- `packages/config`: HIA 项目配置契约和加载器。
- `packages/profile`: documentation profile runtime，负责加载、归一化、查询和诊断 profile registry。
- `packages/profiles`: official profile JSON、catalog 与分发 API。
- `packages/plugin-sdk`: documentation producer descriptor/request/result contract、schema 和 runtime helper。
- `packages/schemas`: core/config/profile/doc-source-map schema 快照与 catalog。
- `packages/parser-jsdoc`: JSDoc Integration JSON 到 HIA core IR 的底层适配。
- `packages/jsondoc`: 通用JSON资源的完整值树文档、原始数值词法、逐值来源与SDK生产器。
- `packages/source-linkage`: doc-source-map schema、索引、路径/隐私校验与查询模型。
- `packages/lsp`: 面向多 IDE 的 LSP diagnostics 与服务入口。
- `packages/renderer-html`: HIA HTML 渲染协议。
- `packages/theme-default`: HIA 默认主题。
- `apps/cli`: HIA 命令行入口。
- `apps/vscode-extension`: VS Code 插件壳，连接 `@hia-doc/lsp`。

JSDoc 用户侧集成包放在 `../HIA/jsdoc-plugin-hia-sys/`，JSDoc 主题放在 `../HIA/jsdoc-theme-hia/`，它们作为官方卫星项目独立发布和联调。

## 当前能力

- `@hia-doc/core`: HIA document/node/symbol model、field-level i18n、source metadata、locale-aware source-comment projection、diagnostic registry、protocol envelope、schema draft、fixture helper 和轻量 validator。
- `@hia-doc/config`: 加载并验证 `hia.config.json`，为 CLI、LSP 和 IDE 集成提供共享配置契约。
- `@hia-doc/profile`: 加载并归一化 documentation profile draft，提供 tag/rule/mapping/diagnostic registry 查询、alias resolution 和 profile diagnostics。
- `@hia-doc/profiles`: 分发 7 个 official stable/bridge profiles，提供 JSON subpath、catalog 和 defensive-copy API。
- `@hia-doc/plugin-sdk`: 定义 `documentation-producer@1.0.0` 与结果契约，精确读取旧 `0.1.0-draft`，校验并执行显式加载的单次 producer module；不负责自动发现、进程调度或 watch graph。
- `@hia-doc/schemas`: 分发 owner-preserving JSON Schema snapshots；不替代各 owner runtime validator。
- `@hia-doc/source-linkage`: 源码实现 `doc-source-map@1.1.0` 的逐引用范围约定、类别/具体来源与显式迁移，精确兼容 `1.0.0` 和旧 `0.1.0-draft`，导出 Draft 2020-12 schema。普通源码地图的严格坐标核验使用独立的[证据契约](docs/ordinary-source-map-coordinate-profile.md)，需要获准源码与同批地图。见[范围约定](docs/doc-source-map-range-conventions.md)与[来源和迁移](docs/doc-source-map-provenance.md)。
- `@hia-doc/parser-jsdoc`: 将 `jsdoc-plugin-hia-sys` 的 HIA Integration JSON 转换为 core document，并清理 metadata、diagnostic data 和本机路径。
- `@hia-doc/lsp`: LSP 服务、diagnostics、resource index、profile-derived completion/hover/capability、authoring location、resource action/preflight、definition 和 folding，只消费 core document 与 normalized profile runtime。
- `@hia-doc/theme-default`: 默认 CSS/JS 静态主题资产。
- `@hia-doc/renderer-html`: 从 core document 生成 `index.html`、默认主题资产和 renderer manifest，支持字段级 i18n、source preview、source references 和语言切换。
- `@hia-doc/cli`: 提供 `hia --help` 和 `hia docs build [--config <file>] [--input <file>] [--jsdoc-integration <file>] [--project-manifest <file>] [--out <dir>] [--locale <locale>] [--manifest <file>]`，可从 core document、JSDoc Integration JSON 或 project docs manifest 生成文档；project manifest 模式会聚合 JS/CSS/HTML/doc-source-map artifact 并生成统一项目页面，默认输出 `hia-manifest.json`。
- `@hia-doc/vscode-extension`: VS Code 开发版插件壳，激活 `.hia.json` 文件，通过 `vscode-languageclient` 启动 LSP，并提供 Build Docs、Open Preview、Validate Workspace、profile/capability report、related-location quick fix 和 resource action quick fix。

CLI 单文档生成物包含 `index.html`、`assets/hia-default.css`、`assets/hia-default.js` 和 `hia-manifest.json`；project 模式额外输出 `project-index.json`，供静态 portal 与搜索消费。端到端测试会检查这些文件以及生成物中不泄露本机绝对路径。

配置文件第一版见 `docs/configuration.md`，可运行示例见 `hia.config.example.json`。当前只支持 JSON 配置；`hia.config.ts`、多层合并和动态配置后移。

VS Code 插件手工验收步骤见 `docs/vscode-extension-manual-validation.md`。

## 本地工具版本

`main-repo/.mise.toml` 固定 Node.js 和 pnpm 版本。外层工作区不设置 mise 配置，避免影响 `HIA/*` 卫星仓库。

## Contributing

核心工具、官网和文档可通过 [主仓 Issues](https://github.com/mandolin/HIA-Documentation/issues) 讨论普通问题。提交流程、工具和测试以[持续集成说明](docs/ci.md)为准。组件问题请到实际维护该组件的仓库。提交公开反馈前请阅读[安全报告说明](SECURITY.md)。

Use [main repository issues](https://github.com/mandolin/HIA-Documentation/issues) for ordinary questions about the core tools, website, and manuals. See the [continuous integration guide](docs/ci.md) for tooling and validation. Report component issues to the repository that maintains the component. Read the [security reporting policy](SECURITY.md) before sharing a report publicly.

## License

MIT. See `LICENSE`.

公共 schema 使用 `https://mandolin.github.io/HIA-Documentation/schemas/` 作为 canonical `$id` 根地址，由 GitHub Pages workflow 发布并执行部署后校验。
