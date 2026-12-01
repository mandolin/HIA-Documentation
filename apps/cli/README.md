# @hia-doc/cli

## Command help and documentation

中文。`hia docs --help`、`hia browser --help`提供分组帮助，十一条叶命令的`--help/-h`提供各自参数、默认条件、路径、效果、退出码和例子。帮助优先于配置/输入读取，未知路径带help回根帮助。终端使用80/120列纯文本，重定向缺省80列。

English. Group and leaf help share bilingual command descriptions. Each leaf documents its options, default conditions, paths, effects, exit codes and examples. Help precedes configuration/input reads, and unknown help paths fall back to root. Terminals use 80/120-column plain text, with redirected output defaulting to 80 columns.

Normal source builds include `dist/command-documentation/description.json`, `declaration-observations.json` and `document.hia.json`. The build observes actual TypeScript routes and parameter declarations and verifies source-byte digests before projecting a standard HiaDocument. See the [bundled command reference](USAGE.md#command-reference).

中文。正常构建绑定真实解析声明与来源原字节，三份工件随包分发。观察核名称、原生值类型及短名，命令运行行为由既有执行器和回归测试核验。

## 1.0.0 source candidate

This source tree targets a coordinated 1.0.0 package candidate. It does not
announce npm availability. See the [package migration guide](USAGE.md#candidate-versions)
for matching dependencies, artifact versions and source compatibility.

中文：当前为1.0.0源码候选，实际发布及工件版本请分别核对迁移说明。


项目构建使用有背压的逐文件输出和有界源码片段读取，避免同文件并发读取及整站HTML积压。
See [large project builds](USAGE.md#large-project-builds) for source authority, line/byte limits, diagnostics and memory boundaries.

项目构建支持独立 `--site-navigation <json>`，用于生成品牌顶部、真实版本菜单和文档栏目，见[导航输入](USAGE.md#optional-website-navigation)。
Project builds accept independent `--site-navigation <json>` for branded headers, actual version menus, and documentation tabs. See [navigation input](USAGE.md#optional-website-navigation).

中文。`docs build` 当前可能忽略未知选项并继续写出产物，自动化调用须核对参数与实际输出目录。
Review [unknown build options](USAGE.md#unknown-build-options) before scripting builds, since an unrecognized option may leave the configured or default output active.

授权的fetch/link同时生成带行号与#L锚点的同源源码HTML页；fetch仍读取独立纯文本并验证摘要，不把HTML当源码执行。
Authorized fetch/link modes also emit script-free source-view pages with line anchors; fetch retains its separate integrity-checked plain-text endpoint.


Command line entry for the HIA documentation system.

Current scope:

中文。随包参考按命令列出输入、路径、输出与退出码，包含静态浏览器面板。
See the bundled [command reference](USAGE.md#command-reference) and [installation routes](USAGE.md#installation-routes).

- `hia --help`
- `hia browser panel --project-manifest <file> [--config <file>] [--project-index <file>] [--out <dir>]`
- `hia docs theme-assets --out <site-root> [--config <file>]` — see [shared assets and brand colors](USAGE.md#shared-theme-assets).
- `hia docs build [--config <file>] [--input <file>] [--jsdoc-integration <file>] [--project-manifest <file>] [--adoption-kit <file>] [--business-flow-handoff <file>] [--out <dir>] [--locale <locale>] [--manifest <file>]`
- `hia docs evidence [--docs-dir <dir>] [--out <file>]`
- `hia docs acceptance --evidence <file> --target-id <id> --target-family <family> [--out <file>]`
- `hia docs continuity --baseline <file> --current <file> --target-id <id> --target-family enterprise-business [--out <file>]`
- `hia docs adoption-kit --request <file> [--out <file>]`
- `hia docs business-flow-handoff --projection <file> [--out <file>]`
- `hia docs enterprise-workflow --adoption-request <file> [--baseline <file> --current <file>] [--out <file>]`
- `hia docs html-authoring-verify --request <file> [--out <file>]`
- `hia docs coordinate-verify --coordinate-profile <file> --ordinary-map <file> --doc-source-map <file> [--source <file>] --source-id <id> --source-index <n> [--section-index <n>] --entry-id <id> --line <n> --column <n> --column-unit utf16-code-unit`

The build command reads config through `@hia-doc/config`, then renders one of three input modes:

- a normalized HIA document JSON file
- a JSDoc HIA Integration JSON file produced by `@mandolin/jsdoc-plugin-hia-sys`
- a project docs manifest that aggregates JS, CSS, HTML and doc-source-map artifacts into one project page

Single-document modes validate the converted core document through `@hia-doc/core`. Project mode keeps each source artifact explicit in the output manifest and renders a unified page with all/JS/CSS/HTML views. All modes report diagnostics, render through `@hia-doc/renderer-html`, write HTML/theme assets, and emit an output manifest. The default manifest path is `hia-manifest.json`.

Project mode defaults to split-site pages and build-generated same-origin `fetch` source assets. A producer-provided preview is an
explicit body input. Reading a safe relative locator from disk additionally requires
`docs.source.publicAssetPolicy: "explicit-public"` and remains bounded by `localRoot`, range, and `maxLines`. `link` uses the same
generated public asset through a normal anchor; `embed` writes the excerpt into entry HTML; `none` emits no source body or endpoint.
Legacy external `fetchBaseUrl`/`linkBaseUrl` endpoints are rejected by config validation and never become a silent fallback.
Split-site output also includes `pages/index.html` and one script-free topic page per entry. The application shell links to that
fallback through `<noscript>`; a default `fetch` source becomes only a link to the same generated public asset on those pages.

每次项目构建还会写出 exact-valid `documentation-presentation-profile.json`。默认主题提供 Classic、Graphite、Lumen 三套
Portal skin 及 system/light/dark scheme；构建默认来自 `docs.theme.skin` / `docs.theme.scheme`，浏览器本地偏好不会回写
profile、manifest 或 search index。

For explicit Portal IA, the CLI projects `docs.renderer.informationArchitecture`, `docs.renderer.uiLocale`, `project.productVersion`, and each input's reviewed `semanticPath` into the renderer. It does not discover semantic containers from source paths. Producer-result artifacts inherit the parent manifest input's semantic path. See `docs/documentation-portal-information-architecture-contract.md`.

For DotNetDoc producer results, the CLI projects allowlisted source-relation metadata onto the canonical project entry as `sourceUsability`. The projection keeps project-relative identity, resolution, confidence, and provenance separate, forces `sourcesContentPolicy: none`, and never copies source bodies or creates source-reader authority.

For HIA documents, a symbol may provide a prebuilt `documentation-source-comment-projection@0.1.0-draft` in
`metadata.sourceCommentProjection`. The CLI validates the exact contract and containing document/symbol identities before
passing it to the renderer. It does not discover a sidecar, open a source path, parse a comment, or execute source code.
Portal comment rendering still requires explicit IA and an independent `docs.renderer.sourceCommentProjection` locale/policy.

The evidence command reads an already generated project documentation directory and writes a public-safe `hia-generated-docs-evidence-summary` JSON file. It summarizes required output files, entry counts, views, producer inputs, coverage counters and privacy checks without reading source bodies. It is intended for repeatable project adoption checks such as validating that DotNetDoc and JSDoc entries both appear in a unified site while `sourcesContent` remains absent.

The acceptance command reads only that generated evidence summary. It produces a versioned `target-documentation-acceptance` report for one public target id and one of four portfolio families: `unicode-compatible`, `html-authoring`, `enterprise-business`, or `workspace-container`. The report checks required outputs, stable entry identities, successful producer summaries, and the no-embedded/no-fetched-source privacy boundary. It does not inspect source code, HTML, project manifests, credentials, or target working-tree state. Without `--out`, it writes the report to stdout; an explicit `--out` must be a safe relative path in the caller's workspace.

The continuity command compares two exact `hia-generated-docs-evidence-summary@0.1.0-draft` inputs and emits `target-documentation-continuity@0.1.0-draft`. The first contract slice supports the `enterprise-business` family. Stable entry and producer identifiers are used only for in-memory set comparison; the report serializes counts, compatibility facts, fixed diagnostics, and explicit deny-all privacy/permission fields. It never discovers a target repository, reads source or artifact bodies, executes a target command, or claims adoption. The two input files and an optional output file must be distinct, safe relative paths under the caller's workspace.

中文说明：`docs continuity` 用两份已经存在的公开安全 evidence summary 判断文档输出是否连续。它检查 required outputs、稳定 entry 覆盖、producer 成功状态与 artifact count、以及 `none`/`link` privacy boundary；报告不会写出 entry/producer identity、路径、正文或工作区状态，也不会把“证据可比较”提升为目标项目已采用。

`docs adoption-kit` 从 caller cwd 下显式指定的 safe-relative JSON request 生成 `target-owner-adoption-kit@0.1.0-draft`。它为 `enterprise-business` 组合既有 continuity/acceptance/owner-evidence refs，为 `workspace-container` 组合既有 handoff/acceptance/Portal IA refs；没有 owner input 时诚实输出 `deferred-owner-input-missing`。`ready-for-owner-review` 只表示 metadata contract、owner attestation 与 privacy boundary 可进入 review，永远不表示目标项目已采用。

The adoption-kit command composes existing owner-mediated contracts into a reusable review artifact. It accepts no source, artifact, evidence, or command-output body and grants no target read/write/command, network, publish, or adoption authority. Its embedded `portalSummary` omits target, trial, and owner identities. Project builds may consume an exact non-refused report through `--adoption-kit`, but only when the project config explicitly enables the existing Portal IA contract.

`docs business-flow-handoff` packages one exact public `business-flow-documentation-projection@0.1.0-draft` as a deterministic
`business-flow-documentation-handoff@0.1.0-draft`. The packet embeds the projection and records stable-JSON SHA-256/UTF-8 byte
facts, while owner input, consent, and adoption remain explicitly unrecorded or unasserted. Invalid projection input produces a
refused report without a partial payload, digest, or counts.

An explicit-IA project build may consume an exact ready packet through `--business-flow-handoff`. The CLI verifies the packet and
passes only the public projection to the renderer. The Portal data plane stores it in `project-index.json`; its manifest keeps only
contract/version/path/count metadata. No visible flow page, graph layout, target discovery, source read, expression execution,
network access, or adoption claim is implied.

`docs enterprise-workflow` 把一个显式 enterprise adoption request 与成对可选的 baseline/current public-safe evidence summaries 组合为 `enterprise-baseline-current-owner-workflow@0.1.0-draft`。未收到 owner input 且未提供 pair 时输出可审计 deferred；owner 已提交时必须提供完整 pair，且 adoption kit 与 continuity 都通过才 ready。报告只保留 component status、counts、booleans 与独立 semantics，不嵌入 evidence、path、entry/producer identity 或正文。

The enterprise workflow is an owner-local composition surface, not a target runner. All input/output paths are explicit, distinct, and safe-relative under caller cwd. It never discovers a target, contacts an owner, runs a target command, writes a target repository, accesses a network, publishes a package, or asserts adoption.

`docs html-authoring-verify` exact-validates one W-P80 HTML-authoring handoff, one W-P96 locale-aware source-comment
projection, and one caller-explicit logical binding. The handoff entry and doc-source-map entry are verified independently;
the command never guesses their relation from string form. Its report contains logical identity, locale metadata, counts,
independent resolution/confidence/provenance, and fixed privacy/permission facts, but copies no projected text, source/raw
comment, map/sidecar body, or path.

中文说明：该命令只读取 caller cwd 下一个显式 safe-relative request，且只在 `--out` 明示时写入同一边界内的报告。
它不发现或执行 HugeRTE/Obsidian 项目，不接入 Tauri IPC 或 Obsidian Vault，也不声明目标采用。

`docs coordinate-verify` 对一次明确的源码点查询联合检查普通 source map、`doc-source-map@1.1.0`、
`ordinary-source-map-coordinate-profile@0.1.0-draft` 与可选的获准源码原始字节。提供的文件路径都必须
相对于调用目录，且读取前解析的实际路径仍在该目录内；路径检查与打开文件之间若发生并发替换，跨平台文件 API 无法原子排除；省略 `--source` 会得到安全未核结果，明示但无法读取
的源码路径会固定拒绝。命令不会自动扫描项目、读取远端 URL、写出报告或修改旧的
`docs build` / `browser panel` 查询。`--source-index` 是普通地图的原始 `sources` 槽位；非嵌套内嵌
section 还须给出 `--section-index`，平面地图省略该参数。行列从 1 开始，`--column-unit` 必须明确为
`utf16-code-unit`、`unicode-code-point` 或 `byte`。命令在 stdout 输出一条 JSON 机器结果，不含
源码、路径或摘要；`exact-anchor` 退出码为 0，安全未核或最近锚点为 2，无效输入/不支持版本为 1。
只有实际地图段、文档引用、坐标单位和三类实际字节证据全部吻合时，才会返回 `exact-anchor`。

The coordinate verification command reads three required caller-explicit local files and an optional authorized source,
checks an original source slot, and emits a single body-free machine JSON result. It never promotes the legacy numeric
source-map lookup to verified.

Diagnostics use the shared `HiaDiagnostic` shape. The CLI still prints compact `[severity:code]` lines, while the in-process API keeps machine-readable `data` for callers.

`--input`, `--jsdoc-integration` and `--project-manifest` are mutually exclusive. Use `--input` for already-normalized core documents, `--jsdoc-integration` for JSON produced by `@mandolin/jsdoc-plugin-hia-sys`, and `--project-manifest` for a multi-artifact project aggregation manifest. Project manifests can list existing `documentation-producer-result` files when a producer such as DotNetDoc has already emitted artifacts and the CLI only needs to render a unified project page.

在项目清单中直接使用 `htmdoc-extraction` 或 `cssdoc-extraction` 输入时，条目及检索会读取工件中已解析的语言字段。使用 `--locale` 选择初始正文语言。没有可用语言字段时，条目仍显示工件的原摘要。

Project manifests with direct `htmdoc-extraction` or `cssdoc-extraction` inputs use the artifact's resolved locale fields for entries and search. Use `--locale` to select the initial prose language. Entries with no usable locale model still display the artifact's original summary.

In the local workspace, run it through the root script after building:

```bash
pnpm run build
pnpm run hia -- --help
pnpm run hia -- docs build --input fixtures/basic.hia.json --out dist/docs
pnpm run hia -- docs build --input fixtures/basic.hia.json --out dist/docs-en --locale en
pnpm run hia -- docs build --input fixtures/basic.hia.json --out dist/docs-custom --manifest manifest.json
pnpm run hia -- docs build --jsdoc-integration fixtures/jsdoc-integration.real-basic.json --out dist/jsdoc-docs --locale zh-CN
pnpm run hia -- docs build --project-manifest fixtures/project-mixed.hia-project.json --out dist/project-docs
pnpm run hia -- docs evidence --docs-dir dist/project-docs --out dist/project-docs/documentation-evidence.json
pnpm run hia -- docs acceptance --evidence dist/project-docs/documentation-evidence.json --target-id sample-project --target-family unicode-compatible --out dist/project-docs/target-acceptance.json
pnpm run hia -- docs continuity --baseline dist/project-docs/baseline-evidence.json --current dist/project-docs/current-evidence.json --target-id sample-enterprise-project --target-family enterprise-business --out dist/project-docs/target-continuity.json
pnpm run hia -- docs adoption-kit --request adoption-request.json --out owner-adoption-kit.json
pnpm run hia -- docs business-flow-handoff --projection business-flow-projection.json --out business-flow-handoff.json
pnpm run hia -- docs enterprise-workflow --adoption-request adoption-request.json --baseline baseline-evidence.json --current current-evidence.json --out enterprise-owner-workflow.json
pnpm run hia -- docs html-authoring-verify --request html-authoring-integration-request.json --out html-authoring-integration-report.json
pnpm run hia -- docs build --config hia.config.example.json --project-manifest fixtures/project-mixed.hia-project.json --adoption-kit owner-adoption-kit.json --out dist/project-docs
pnpm run hia -- docs build --config hia.config.example.json --project-manifest fixtures/project-mixed.hia-project.json --business-flow-handoff business-flow-handoff.json --out dist/project-docs
pnpm run hia -- docs build --config hia.config.example.json
```

CLI options override values from `hia.config.json`. Paths in config files are resolved relative to the config file directory.

## Contract

The CLI consumes core documents and project config, then writes renderer output to disk. It may add build-output files such as `hia-manifest.json`, but it does not change the renderer manifest contract.

The package exports the pure `createTargetDocumentationContinuityReport()` evaluator, the `isTargetDocumentationContinuityReport()` runtime guard, contract/version constants, a fixed diagnostic catalogue, and the owner-local Draft 2020-12 `TARGET_DOCUMENTATION_CONTINUITY_JSON_SCHEMA`. The schema `$id` is an identity only; it is not a promise that the schema is already distributed at that URL.

The package also exports `createTargetOwnerAdoptionKit()`, `isTargetOwnerAdoptionKitReport()`, the contract/version/family/decision/diagnostic constants, the `TargetOwnerAdoptionPortalSummary` type, and the owner-local Draft 2020-12 `TARGET_OWNER_ADOPTION_KIT_JSON_SCHEMA`. The kit is a composition and review contract with CLI and renderer consumers, not a target execution protocol.

The package exports `createBusinessFlowDocumentationHandoff()`, `validateBusinessFlowDocumentationHandoff()`,
`isBusinessFlowDocumentationHandoffReport()`, public packet types, exact identity/diagnostic constants, and the owner-local Draft
2020-12 `BUSINESS_FLOW_DOCUMENTATION_HANDOFF_JSON_SCHEMA`. The schema references the distributed business-flow projection schema;
its own `$id` remains owner-local identity in this draft.

The package exports `createEnterpriseBaselineCurrentOwnerWorkflow()`, `isEnterpriseBaselineCurrentOwnerWorkflowReport()`, its contract/version/diagnostic constants and the owner-local Draft 2020-12 `ENTERPRISE_BASELINE_CURRENT_OWNER_WORKFLOW_JSON_SCHEMA`. The report projects existing component outcomes and has no independent target authority.

The package also exports `createHtmlAuthoringSourceCommentIntegrationReport()`,
`isHtmlAuthoringSourceCommentIntegrationReport()`, exact request/report constants, fixed diagnostics, public types, and the
owner-local Draft 2020-12 `HTML_AUTHORING_SOURCE_COMMENT_INTEGRATION_JSON_SCHEMA`. This is an HIA-side verification surface,
not a target-host integration or execution protocol.

See `docs/business-flow-documentation-handoff-contract.md`, `docs/documentation-source-comment-projection-contract.md`, `docs/html-authoring-source-comment-integration-verification-contract.md`, `docs/target-documentation-continuity-contract.md`, `docs/target-owner-adoption-kit-contract.md`, `docs/enterprise-baseline-current-owner-workflow-contract.md`, and `docs/contract-index.md` for the wire contracts and current CLI/config/renderer layering rule.

Legacy .NET member artifacts pointing to XML documentation are not imported as code sources. Rebuild them with DotNetDoc runner0.1.11 or later and configured project/source inputs. Actual declaration end lines are preserved. 中文：旧.NET XML文档出处不再生成代码预览；真实声明范围优先，不影响其他领域XML源码或显式公开授权。

## Persistent project routes

Use an explicit publication-history file with a split-site project build.

```sh
hia docs build --project-manifest project.hia-project.json --config hia.config.json --route-history route-history.json --out docs/site
```

`--route-history` reads one regular UTF-8 JSON file within 16 MiB using `documentation-project-route-history@0.1.0-draft`. The renderer validates current native bindings, persistent public IDs, historical paths and actual section anchors before rendering. Historical source metadata grants no additional source-file or network-read authority. Existing redirected output paths and manifest collisions are rejected with `HIA_CLI_ROUTE_HISTORY_INPUT_INVALID`.

The output includes the validated history and compatibility files in the normal inventory. Their bytes participate in the publication capacity gate. The CLI uses the same input contract as `@hia-doc/renderer-html` and includes this option in `hia docs build --help` and generated command documentation.

中文说明。项目多页构建可显式指定发布历史，保持公开条目身份并恢复旧地址。输入有界、严格UTF-8，绑定与旧小节须对应本次实际项目。兼容文件进入正常清单与容量检查，历史记录不扩大源码读取权限。
