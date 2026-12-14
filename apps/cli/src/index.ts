#!/usr/bin/env node
/**
 * @file
 * @lang zh-CN 主HIA命令行分发、文档构建及显式元数据操作，帮助使用共享双语命令事实。
 * @lang en Main HIA command dispatch, documentation builds and explicit metadata operations, with help using shared bilingual command facts.
 */
import { renderCliHelp } from "./command-help.js";
import { loadProjectRouteHistory } from "./route-history-input.js";
import { prepareProjectSourcePresentation, resolveProjectSourcePresentation } from "./project-source.js";

import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { realpathSync } from "node:fs";
import { mkdir, open, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  createBrowserPanelPayload,
  renderBrowserPanel,
  type BrowserPanelDocSourceMapInput,
  type BrowserPanelOrdinarySourceMapInput,
  type BrowserPanelProjectInfo,
  type BrowserPanelRelationGraphInput
} from "@hia-doc/browser-panel";
import {
  HIA_CONFIG_PORTAL_SKINS,
  hasConfigErrors,
  loadHiaProjectConfig,
  validateHiaProjectManifest,
  type HiaDocsConfig,
  type HiaProjectDocsManifest as ProjectDocsManifest,
  type HiaProjectManifestInput as ProjectManifestInput,
  type HiaProjectManifestProducerInput as ProjectManifestProducerInput
} from "@hia-doc/config";
import {
  createBasicFixtureDocument,
  createHiaDiagnostic,
  HIA_TEXT_I18N_MODEL,
  HIA_TEXT_I18N_MODEL_VERSION,
  validateDocumentationSourceCommentProjection,
  validateHiaDocumentDetailed,
  type DocumentationSourceCommentProjection,
  type HiaDiagnostic,
  type HiaDiagnosticData,
  type HiaDiagnosticSeverity,
  type HiaDocument,
  type HiaSymbol
} from "@hia-doc/core";
import { convertJSDocIntegrationToHiaDocumentDetailed } from "@hia-doc/parser-jsdoc";
import {
  runDocumentationProducer,
  validateDocumentationProducerResult,
  type DocumentationProducer,
  type DocumentationProducerArtifact,
  type DocumentationProducerInput,
  type DocumentationProducerResult
} from "@hia-doc/plugin-sdk";
import {
  createHiaProfileSet,
  hasProfileErrors,
  loadHiaProfileFromFile,
  type HiaDocumentationProfile
} from "@hia-doc/profile";
import {
  assertDocumentationSiteNavigation,
  renderHtmlDocument,
  renderProjectHtmlDocumentToWriter,
  renderThemeAssets,
  type RenderHtmlOptions,
  type DocumentationSiteNavigation,
  type DocumentationProjectRouteHistory,
  type RenderProjectDocSourceMapRef,
  type RenderProjectEntry,
  type RenderProjectHtmlInput,
  type RenderProjectOwnerAdoptionSummary,
  type RenderProjectProfileRef,
  type RenderProjectSourcePresentation,
  type RenderProjectSourceUsabilityRef,
  type RenderProjectView
} from "@hia-doc/renderer-html";
import {
  createDocSourceMapIndex,
  createOrdinarySourceMapIndex,
  type DocSourceMapIndex,
  type DocSourceMapIndexedEntry,
  type DocSourceMapSourceMapLink
} from "@hia-doc/source-linkage";
import {
  runTargetDocumentationAcceptanceCommand
} from "./target-acceptance.js";
import {
  runTargetDocumentationContinuityCommand
} from "./target-continuity.js";
import {
  isTargetOwnerAdoptionKitReport,
  runTargetOwnerAdoptionKitCommand
} from "./owner-adoption-kit.js";
import {
  isBusinessFlowDocumentationHandoffReport,
  runBusinessFlowDocumentationHandoffCommand
} from "./business-flow-documentation-handoff.js";
import {
  runEnterpriseBaselineCurrentOwnerWorkflowCommand
} from "./enterprise-owner-workflow.js";
import {
  runHtmlAuthoringSourceCommentIntegrationCommand
} from "./html-authoring-source-comment-integration.js";
import { runCoordinateVerificationCommand } from "./coordinate-verify.js";

/**
 * Target-portfolio acceptance foundation exported by the CLI package.
 *
 * 中文：由 CLI package 导出的 target-portfolio acceptance foundation。
 * English: Target-portfolio acceptance foundation exported by the CLI package.
 * @lang zh-CN API 只消费 generated-docs evidence summary；它不读取 target source/working state，也不执行 target action。
 */
export {
  createTargetDocumentationAcceptanceReport,
  TARGET_DOCUMENTATION_ACCEPTANCE_CONTRACT,
  TARGET_DOCUMENTATION_ACCEPTANCE_CONTRACT_VERSION,
  TARGET_DOCUMENTATION_PORTFOLIO_FAMILIES,
  type TargetDocumentationAcceptanceReport,
  type TargetDocumentationPortfolioFamily
} from "./target-acceptance.js";

/**
 * Target-project documentation continuity contract exported by the CLI package.
 *
 * 中文：由 CLI package 导出的目标项目文档连续性 contract；只比较两份 public-safe evidence summary。
 * English: Target-project documentation continuity contract exported by the CLI package; it compares only two public-safe evidence summaries.
 * @lang zh-CN pure API 不读取 target repository、source body 或 working state，也不授予 target action。
 */
export {
  createTargetDocumentationContinuityReport,
  isTargetDocumentationContinuityReport,
  TARGET_DOCUMENTATION_CONTINUITY_CONTRACT,
  TARGET_DOCUMENTATION_CONTINUITY_CONTRACT_VERSION,
  TARGET_DOCUMENTATION_CONTINUITY_DIAGNOSTIC_CODES,
  TARGET_DOCUMENTATION_CONTINUITY_FAMILIES,
  TARGET_DOCUMENTATION_CONTINUITY_JSON_SCHEMA,
  TARGET_DOCUMENTATION_CONTINUITY_SCHEMA_ID,
  type TargetDocumentationContinuityDiagnostic,
  type TargetDocumentationContinuityDiagnosticCode,
  type TargetDocumentationContinuityFamily,
  type TargetDocumentationContinuityInputRef,
  type TargetDocumentationContinuityProducerSummary,
  type TargetDocumentationContinuityReport,
  type TargetDocumentationContinuityRequest,
  type TargetDocumentationContinuityRequiredOutput
} from "./target-continuity.js";

/**
 * Target-owner adoption kit exported by the CLI package.
 *
 * 中文：由 CLI package 导出的 owner-operated adoption kit；只组合既有 contract ref 与 public-safe metadata。
 * English: CLI-exported owner-operated adoption kit that composes only existing contract references and public-safe metadata.
 * @lang zh-CN ready 状态仅表示可进入 owner review，绝不表示目标项目已采用或 HIA 获得目标执行权。
 */
export {
  createTargetOwnerAdoptionKit,
  isTargetOwnerAdoptionKitReport,
  TARGET_OWNER_ADOPTION_KIT_CONTRACT,
  TARGET_OWNER_ADOPTION_KIT_CONTRACT_VERSION,
  TARGET_OWNER_ADOPTION_KIT_DECISIONS,
  TARGET_OWNER_ADOPTION_KIT_DIAGNOSTIC_CODES,
  TARGET_OWNER_ADOPTION_KIT_FAMILIES,
  TARGET_OWNER_ADOPTION_KIT_JSON_SCHEMA,
  TARGET_OWNER_ADOPTION_KIT_SCHEMA_ID,
  type TargetOwnerAdoptionKitDecision,
  type TargetOwnerAdoptionKitDiagnostic,
  type TargetOwnerAdoptionKitDiagnosticCode,
  type TargetOwnerAdoptionKitFamily,
  type TargetOwnerAdoptionKitReport,
  type TargetOwnerAdoptionKitRequest,
  type TargetOwnerAdoptionPortalSummary
} from "./owner-adoption-kit.js";

/**
 * Business-flow documentation handoff exported by the CLI package.
 *
 * 中文：由 CLI package 导出的中性业务流程 handoff；只包装 exact public projection，不授予 target action 或 adoption。
 * English: Neutral business-flow handoff exported by the CLI package; it wraps only an exact public projection and grants no target action or adoption.
 */
export {
  BUSINESS_FLOW_DOCUMENTATION_HANDOFF_CONTRACT,
  BUSINESS_FLOW_DOCUMENTATION_HANDOFF_CONTRACT_VERSION,
  BUSINESS_FLOW_DOCUMENTATION_HANDOFF_DIAGNOSTIC_CODES,
  BUSINESS_FLOW_DOCUMENTATION_HANDOFF_JSON_SCHEMA,
  BUSINESS_FLOW_DOCUMENTATION_HANDOFF_SCHEMA_ID,
  createBusinessFlowDocumentationHandoff,
  isBusinessFlowDocumentationHandoffReport,
  validateBusinessFlowDocumentationHandoff,
  type BusinessFlowDocumentationHandoffArtifact,
  type BusinessFlowDocumentationHandoffDiagnostic,
  type BusinessFlowDocumentationHandoffDiagnosticCode,
  type BusinessFlowDocumentationHandoffReport
} from "./business-flow-documentation-handoff.js";

/**
 * Enterprise baseline/current owner workflow exported by the CLI package.
 *
 * 中文：由 CLI package 导出的企业 owner workflow；只组合显式 adoption metadata 与 public-safe evidence summary pair。
 * English: CLI-exported enterprise owner workflow that composes only explicit adoption metadata and a public-safe evidence-summary pair.
 * @lang zh-CN deferred/ready 都不声明 adoption，pure API 不读取目标仓库或执行目标命令。
 */
export {
  createEnterpriseBaselineCurrentOwnerWorkflow,
  isEnterpriseBaselineCurrentOwnerWorkflowReport,
  ENTERPRISE_BASELINE_CURRENT_OWNER_WORKFLOW_CONTRACT,
  ENTERPRISE_BASELINE_CURRENT_OWNER_WORKFLOW_CONTRACT_VERSION,
  ENTERPRISE_BASELINE_CURRENT_OWNER_WORKFLOW_DIAGNOSTIC_CODES,
  ENTERPRISE_BASELINE_CURRENT_OWNER_WORKFLOW_JSON_SCHEMA,
  ENTERPRISE_BASELINE_CURRENT_OWNER_WORKFLOW_SCHEMA_ID,
  type EnterpriseBaselineCurrentOwnerWorkflowDiagnostic,
  type EnterpriseBaselineCurrentOwnerWorkflowDiagnosticCode,
  type EnterpriseBaselineCurrentOwnerWorkflowReport,
  type EnterpriseBaselineCurrentOwnerWorkflowRequest,
  type EnterpriseOwnerWorkflowAdoptionProjection,
  type EnterpriseOwnerWorkflowContinuityProjection
} from "./enterprise-owner-workflow.js";

/**
 * HTML-authoring source-comment integration verification exported by the CLI package.
 *
 * 中文：由 CLI package 导出的 HTML-authoring 源码注释集成验证；只组合 exact handoff、projection 与显式 logical binding。
 * English: CLI-exported HTML-authoring source-comment integration verification that combines only an exact handoff, projection, and explicit logical binding.
 * @lang zh-CN pure API 与 CLI 都不读取 target/source/map body、不接入 host API，也不声明 adoption。
 */
export {
  createHtmlAuthoringSourceCommentIntegrationReport,
  isHtmlAuthoringSourceCommentIntegrationReport,
  HTML_AUTHORING_SOURCE_COMMENT_INTEGRATION_CONTRACT,
  HTML_AUTHORING_SOURCE_COMMENT_INTEGRATION_CONTRACT_VERSION,
  HTML_AUTHORING_SOURCE_COMMENT_INTEGRATION_DIAGNOSTIC_CODES,
  HTML_AUTHORING_SOURCE_COMMENT_INTEGRATION_JSON_SCHEMA,
  HTML_AUTHORING_SOURCE_COMMENT_INTEGRATION_REQUEST_CONTRACT,
  HTML_AUTHORING_SOURCE_COMMENT_INTEGRATION_SCHEMA_ID,
  type HtmlAuthoringSourceCommentIntegrationBinding,
  type HtmlAuthoringSourceCommentIntegrationDiagnostic,
  type HtmlAuthoringSourceCommentIntegrationDiagnosticCode,
  type HtmlAuthoringSourceCommentIntegrationReport,
  type HtmlAuthoringSourceCommentIntegrationRequest
} from "./html-authoring-source-comment-integration.js";

const OUTPUT_MANIFEST_PATH = "hia-manifest.json";



/**
 * @lang zh-CN 命令行宿主注入的工作目录与输出回调；调用方负责回调副作用和最终消息去向。
 * @lang en CLI-host working directory and output callbacks; callers own callback effects and final message destinations.
 */
export interface CliIo {
  /**
   * @lang zh-CN 宿主解析相对输入/输出路径的工作目录，不自动授权读取任意仓库。
   * @lang en Host working directory for relative input/output paths, without automatic authority over arbitrary repositories.
   */
  cwd: string;
  /**
   * @lang zh-CN 可选终端显示列，缺省80列，帮助使用已确认80/120画布。
   * @lang en Optional terminal display columns, defaulting to 80 for the confirmed 80/120 help canvases.
   */
  columns?: number;
  /**
   * @lang zh-CN 普通输出消息回调，最终流/文件去向及副作用由宿主负责。
   * @lang en Normal-output callback; the host owns stream/file destinations and side effects.
   */
  stdout: (message: string) => void;
  /**
   * @lang zh-CN 诊断/错误消息回调，不把回调本身当作隐私过滤器。
   * @lang en Diagnostic/error callback, which is not itself a privacy filter.
   */
  stderr: (message: string) => void;
}

interface ProjectAggregationResult {
  projectInput?: RenderProjectHtmlInput;
  inputRefs: Array<{
    kind: string;
    path: string;
    profile?: RenderProjectProfileRef;
    producerId?: string;
    source?: RuntimeProjectInputSource;
    artifactPolicy?: ProjectManifestInput["artifactPolicy"];
    semanticPath?: ProjectManifestInput["semanticPath"];
  }>;
  producerResults?: ProducerRunSummary["results"];
}

interface IndexedProjectDocSourceMap {
  index: DocSourceMapIndex;
  input: RuntimeProjectInput;
}

interface DotNetSourceRelationArtifact {
  /**
   * @lang zh-CN 宿主输入作用域，不从关系正文推断。
   * @lang en Host input scope, never inferred from relation prose.
   */
  identityScope?: string;
  contract?: unknown;
  contractVersion?: unknown;
  producer?: unknown;
  privacy?: unknown;
  relations?: unknown[];
}

interface IndexedDotNetSourceRelation {
  artifact: DotNetSourceRelationArtifact;
  relation: Record<string, unknown>;
}

type RuntimeProjectInputSource = "manifest" | "producer" | "producer-result";

interface RuntimeProjectInput {
  baseDir: string;
  input: ProjectManifestInput;
  producerId?: string;
  source: RuntimeProjectInputSource;
}

interface ProducerRunSummary {
  diagnostics: HiaDiagnostic[];
  inputRefs: ProjectAggregationResult["inputRefs"];
  runtimeInputs: RuntimeProjectInput[];
  results: Array<{
    id: string;
    status: DocumentationProducerResult["status"];
    artifactCount: number;
  }>;
}

/**
 * @lang zh-CN 分发主CLI并优先处理根/组/叶帮助，帮助在任何配置或输入读取前stdout/0返回。非帮助路径由原处理器裁决；分发本身不授予来源或目标操作权限。
 * @lang en Dispatch the main CLI with root/group/leaf help handled first, returning help through stdout/0 before configuration or input reads. Original handlers govern non-help paths, and dispatch grants no source or target-operation authority.
 * @param argv <lang><zh-CN>原始命令参数，缺省取process argv，保留首个--兼容。</zh-CN><en>Raw command arguments, defaulting to process argv and retaining leading -- compatibility.</en></lang>
 * @param io <lang><zh-CN>工作目录、输出及可选显示列，由宿主负责读取授权与消息去向。</zh-CN><en>Working directory, output and optional display columns, with host-owned read authority and message destinations.</en></lang>
 * @returns <lang><zh-CN>处理器退出码，帮助0、未知执行路径1。</zh-CN><en>Handler exit code, 0 for help and 1 for unknown executable paths.</en></lang>
 */
export async function runCli(argv: string[] = process.argv.slice(2), io: CliIo = createDefaultIo()): Promise<number> {
  // <lang><zh-CN>只剥离已有首个参数分隔符，原命令与选项解析继续由原处理器决定。</zh-CN><en>Strip only the existing leading argument separator, leaving executable and option parsing to original handlers.</en></lang>
  const normalizedArgv = argv[0] === "--" ? argv.slice(1) : argv;

  if (normalizedArgv.length === 0 || normalizedArgv.includes("--help") || normalizedArgv.includes("-h")) {
    // <lang><zh-CN>帮助先于配置/文件/执行；首个开关之前的完整命令路径用于精确选择，未知路径回根。</zh-CN><en>Help precedes configuration, files and execution; select the exact command path before the first switch, falling back to root for unknown paths.</en></lang>
    const optionIndex = normalizedArgv.findIndex((argument) => argument.startsWith("-"));
    const route = optionIndex < 0 ? normalizedArgv : normalizedArgv.slice(0, optionIndex);
    io.stdout(renderCliHelp(route, io.columns));
    return 0;
  }

  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "build") {
    return runDocsBuild(normalizedArgv.slice(2), io);
  }

  // <lang><zh-CN>共享资源具有显式唯一输出根；此命令不构建业务文档或向半边目录隐式写入。</zh-CN><en>Shared resources have an explicit sole output root; this command neither builds business documents nor implicitly writes half-site directories.</en></lang>
  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "theme-assets") {
    return runThemeAssets(normalizedArgv.slice(2), io);
  }

  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "evidence") {
    return runDocsEvidence(normalizedArgv.slice(2), io);
  }

  // <lang><zh-CN>acceptance command 只读取 explicit evidence summary；wrapper 不传入 target path、manifest 或 source locator。</zh-CN><en>The acceptance command reads only an explicit evidence summary; the wrapper passes no target path, manifest, or source locator.</en></lang>
  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "acceptance") {
    return runTargetDocumentationAcceptanceCommand(normalizedArgv.slice(2), io);
  }

  // <lang><zh-CN>continuity command 仅比较 caller 明确指定的两份 safe-relative evidence summary；不会发现或读取 target repository。</zh-CN><en>The continuity command compares only two caller-specified safe-relative evidence summaries; it never discovers or reads a target repository.</en></lang>
  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "continuity") {
    return runTargetDocumentationContinuityCommand(normalizedArgv.slice(2), io);
  }

  // <lang><zh-CN>adoption-kit 只读取 caller 显式指定的 safe-relative metadata request；不发现 target、不联系 owner，也不声明 adoption。</zh-CN><en>The adoption-kit command reads only a caller-explicit safe-relative metadata request; it discovers no target, contacts no owner, and claims no adoption.</en></lang>
  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "adoption-kit") {
    return runTargetOwnerAdoptionKitCommand(normalizedArgv.slice(2), io);
  }

  // <lang><zh-CN>business-flow-handoff 只读取 caller 明示 public projection；不发现 target、不读取 source，也不声明 adoption。</zh-CN><en>The business-flow-handoff command reads only a caller-explicit public projection; it discovers no target, reads no source, and claims no adoption.</en></lang>
  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "business-flow-handoff") {
    return runBusinessFlowDocumentationHandoffCommand(normalizedArgv.slice(2), io);
  }

  // <lang><zh-CN>enterprise-workflow 只读取 caller 明示的 adoption request 与可选 summary pair；不发现 target、不联系 owner、不声明 adoption。</zh-CN><en>The enterprise-workflow command reads only a caller-explicit adoption request and optional summary pair; it discovers no target, contacts no owner, and claims no adoption.</en></lang>
  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "enterprise-workflow") {
    return runEnterpriseBaselineCurrentOwnerWorkflowCommand(normalizedArgv.slice(2), io);
  }

  // <lang><zh-CN>HTML-authoring verification 只读取 caller 明示的 safe-relative request；不读取 target/source/map body，也不接入 Tauri/Obsidian。</zh-CN><en>HTML-authoring verification reads only a caller-explicit safe-relative request; it reads no target/source/map body and integrates neither Tauri nor Obsidian.</en></lang>
  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "html-authoring-verify") {
    return runHtmlAuthoringSourceCommentIntegrationCommand(normalizedArgv.slice(2), io);
  }

  // <lang><zh-CN>严格锚点命令只读取三份必选及一份可选的 caller 明示本地字节；旧构建与浏览器路径不自动提升为已核。</zh-CN><en>The strict anchor command reads three required and one optional caller-explicit local byte inputs; legacy build and browser paths are never promoted to verified.</en></lang>
  if (normalizedArgv[0] === "docs" && normalizedArgv[1] === "coordinate-verify") {
    return runCoordinateVerificationCommand(normalizedArgv.slice(2), io);
  }

  if (normalizedArgv[0] === "browser" && normalizedArgv[1] === "panel") {
    return runBrowserPanel(normalizedArgv.slice(2), io);
  }

  io.stderr(`Unknown command: ${normalizedArgv.join(" ")}`);
  io.stderr("Run `hia --help` for available commands.");
  return 1;
}

/**
 * @lang zh-CN 将共享主题文件写入显式--out根，配置无效时不创建目录；不读取文档工件。
 * @lang en Writes shared theme files under explicit --out, creating no directory on invalid config and reading no documentation artifacts.
 */
async function runThemeAssets(argv: string[], io: CliIo): Promise<number> {
  const optionDiagnostics = validateOptionValues(argv, ["--config", "--out"]);
  const supported = argv.every((value, index) => index % 2 === 1 || value === "--config" || value === "--out");
  if (!supported || !readOption(argv, "--out")) optionDiagnostics.push(createCliDiagnostic("HIA_CLI_THEME_ASSETS_OPTIONS_INVALID", "docs theme-assets requires --out and accepts only --config/--out.", "error"));
  reportDiagnostics(optionDiagnostics, io);
  if (optionDiagnostics.some((item) => item.severity === "error")) return 1;
  const configPath = readOption(argv, "--config");
  const config = await loadHiaProjectConfig(configPath ? { cwd: io.cwd, configPath } : { cwd: io.cwd });
  reportDiagnostics(config.diagnostics, io);
  if (hasConfigErrors(config.diagnostics)) return 1;
  const output = resolveConfiguredPath(readOption(argv, "--out"), undefined, "dist/docs", io.cwd, config.baseDir);
  // <lang><zh-CN>缺省颜色保持默认资产，不把undefined作为显式配置传入。</zh-CN><en>Absent colors preserve default assets instead of passing undefined as an explicit option.</en></lang>
  const colors = config.config.docs?.theme?.colors;
  const files = renderThemeAssets(colors ? { colors } : {});
  // <lang><zh-CN>固定相对资源路径先全部验证，再创建目录；URL配置从不进入文件路径计算。</zh-CN><en>Validate every fixed relative asset path before creating directories; URL configuration never enters filesystem path calculations.</en></lang>
  const targets = files.map((file) => ({ file, relative: normalizeOutputRelativePath(file.path) }));
  if (targets.some((target) => !target.relative)) return 1;
  for (const { file, relative } of targets) {
    const target = path.join(output, relative!);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, file.contents, "utf8");
  }
  io.stdout(`Generated ${files.length} shared theme assets at ${output}`);
  return 0;
}

async function runDocsBuild(argv: string[], io: CliIo): Promise<number> {
  const optionDiagnostics = validateOptionValues(argv, ["--config", "--input", "--jsdoc-integration", "--project-manifest", "--site-navigation", "--route-history", "--adoption-kit", "--business-flow-handoff", "--out", "--locale", "--manifest"]);
  reportDiagnostics(optionDiagnostics, io);

  if (optionDiagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return 1;
  }

  const configPath = readOption(argv, "--config");
  const configResult = await loadHiaProjectConfig(configPath
    ? { cwd: io.cwd, configPath }
    : { cwd: io.cwd });
  reportDiagnostics(configResult.diagnostics, io);

  if (hasConfigErrors(configResult.diagnostics)) {
    return 1;
  }

  const docsConfig = configResult.config.docs ?? {};
  const outputDir = resolveConfiguredPath(
    readOption(argv, "--out"),
    docsConfig.output,
    "dist/docs",
    io.cwd,
    configResult.baseDir
  );
  const inputPath = resolveOptionalConfiguredPath(
    readOption(argv, "--input"),
    docsConfig.input,
    io.cwd,
    configResult.baseDir
  );
  const projectManifestPath = resolveOptionalConfiguredPath(
    readOption(argv, "--project-manifest"),
    docsConfig.projectManifest,
    io.cwd,
    configResult.baseDir
  );
  const jsdocIntegrationPath = resolveOptionalConfiguredPath(
    readOption(argv, "--jsdoc-integration"),
    undefined,
    io.cwd,
    configResult.baseDir
  );
  const adoptionKitRelativePath = readOption(argv, "--adoption-kit");
  const businessFlowHandoffRelativePath = readOption(argv, "--business-flow-handoff");
  const locale = readOption(argv, "--locale") ?? docsConfig.locale;
  const manifestPath = normalizeOutputRelativePath(readOption(argv, "--manifest") ?? docsConfig.manifest ?? OUTPUT_MANIFEST_PATH);
  const buildOptionDiagnostics = validateBuildOptions(manifestPath, inputPath, jsdocIntegrationPath, projectManifestPath);
  // <lang><zh-CN>独立导航只用于项目生成，必须在读取聚合来源和创建输出前完整校验。</zh-CN><en>Independent navigation applies only to project generation and is fully validated before aggregate-source reads or output creation.</en></lang>
  const navigationPath = readOption(argv, "--site-navigation");
  const historyPath = readOption(argv, "--route-history");
  if (historyPath && (!projectManifestPath || docsConfig.renderer?.projectLayout === "single-page")) {
    buildOptionDiagnostics.push(createCliDiagnostic("HIA_CLI_ROUTE_HISTORY_INPUT_INVALID", "Publication history requires a split-site project build.", "error", "routeHistory"));
  }
  if (navigationPath && (!projectManifestPath || !docsConfig.renderer?.uiLocale)) {
    buildOptionDiagnostics.push(createCliDiagnostic("HIA_CLI_SITE_NAVIGATION_INPUT_INVALID", "Site navigation requires a project manifest and an explicit docs.renderer.uiLocale.", "error", "siteNavigation"));
  }
  if (navigationPath && ["assets/hia-site-navigation.css", "assets/hia-site-reading.js", "documentation-ui-locale-completeness.json"].includes(manifestPath ?? "")) {
    buildOptionDiagnostics.push(createCliDiagnostic("HIA_CLI_SITE_NAVIGATION_INPUT_INVALID", "The output manifest cannot replace navigation assets or the UI locale report.", "error", "siteNavigation"));
  }
  if (adoptionKitRelativePath && (!isSafeCallerRelativePath(adoptionKitRelativePath) || !projectManifestPath)) {
    buildOptionDiagnostics.push(createCliDiagnostic(
      "HIA_CLI_OWNER_ADOPTION_KIT_INPUT_INVALID",
      "docs build accepts --adoption-kit only as a safe relative path together with a project manifest.",
      "error",
      "docs.adoptionKit"
    ));
  }
  if (businessFlowHandoffRelativePath && (!isSafeCallerRelativePath(businessFlowHandoffRelativePath) || !projectManifestPath)) {
    buildOptionDiagnostics.push(createCliDiagnostic(
      "HIA_CLI_BUSINESS_FLOW_HANDOFF_INPUT_INVALID",
      "docs build accepts --business-flow-handoff only as a safe relative path together with a project manifest.",
      "error",
      "docs.businessFlowHandoff"
    ));
  }
  reportDiagnostics(buildOptionDiagnostics, io);

  if (buildOptionDiagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return 1;
  }

  if (projectManifestPath) {
    const siteNavigation = navigationPath ? await loadSiteNavigation(path.resolve(io.cwd, navigationPath), io) : undefined;
    if (navigationPath && !siteNavigation) return 1;
    const routeHistory = historyPath ? await loadProjectRouteHistory(path.resolve(io.cwd, historyPath), outputDir, io) : undefined;
    if (historyPath && !routeHistory) return 1;
    // <lang><zh-CN>保留文件名按大小写不敏感比较，避免Windows把显式清单写到历史原件上。</zh-CN><en>Compare reserved names case-insensitively so Windows cannot write an explicit manifest over history originals.</en></lang>
    if (routeHistory && ["route-history.json", ...(routeHistory.pathAliases.some(route => route.kind === "page") ? ["assets/hia-route-history.js"] : []), ...routeHistory.pathAliases.map(route => route.path)].some(file => file.toLowerCase() === (manifestPath ?? "").toLowerCase())) {
      reportDiagnostics([createCliDiagnostic("HIA_CLI_ROUTE_HISTORY_INPUT_INVALID", "The output manifest cannot replace publication history or compatibility files.", "error", "routeHistory")], io);
      return 1;
    }
    try {
      return await runProjectDocsBuild(
      projectManifestPath,
      outputDir,
      manifestPath,
      docsConfig,
      configResult.baseDir,
      locale,
      adoptionKitRelativePath,
      businessFlowHandoffRelativePath,
      siteNavigation,
      routeHistory,
      io
      );
    } catch (error) {
      if (!routeHistory || !(error instanceof TypeError) || !error.message.startsWith("HIA_PROJECT_ROUTE_HISTORY_INVALID")) throw error;
      reportDiagnostics([createCliDiagnostic("HIA_CLI_ROUTE_HISTORY_INPUT_INVALID", "Publication history does not match current project entries, paths, or sections.", "error", "routeHistory")], io);
      return 1;
    }
  }

  const documentResult = await loadDocument(inputPath ?? "", jsdocIntegrationPath ?? "", io);

  if (!documentResult.document) {
    return 1;
  }

  const validation = validateHiaDocumentDetailed(documentResult.document);
  reportDiagnostics(validation.diagnostics, io);

  if (!validation.valid) {
    return 1;
  }

  const documentDiagnostics = collectBuildDiagnostics(documentResult.document, locale, docsConfig);
  reportDiagnostics(documentDiagnostics, io);

  const rendered = renderHtmlDocument(documentResult.document, createRenderOptions(locale, docsConfig));
  reportDiagnostics(rendered.diagnostics, io);

  if (rendered.diagnostics.some((item) => item.severity === "error")) {
    return 1;
  }

  for (const file of rendered.files) {
    const targetPath = path.join(outputDir, file.path);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, file.contents, "utf8");
  }

  const manifestFile = createOutputManifest(rendered, manifestPath);
  const manifestTargetPath = path.join(outputDir, manifestPath);
  await mkdir(path.dirname(manifestTargetPath), { recursive: true });
  await writeFile(manifestTargetPath, JSON.stringify(manifestFile, null, 2), "utf8");

  io.stdout(`Generated ${rendered.files.length + 1} file(s) at ${outputDir}`);
  return 0;
}

/**
 * 为已生成的统一文档目录生成 public-safe evidence summary。
 * Creates a public-safe evidence summary for an already generated unified documentation directory.
 *
 * @param argv - CLI 参数。CLI arguments.
 * @param io - 命令行输入输出适配。CLI IO adapter.
 * @returns CLI 退出码。CLI exit code.
 */
async function runDocsEvidence(argv: string[], io: CliIo): Promise<number> {
  const optionDiagnostics = validateOptionValues(argv, ["--docs-dir", "--out"]);
  reportDiagnostics(optionDiagnostics, io);

  if (optionDiagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return 1;
  }

  const docsDir = path.resolve(io.cwd, readOption(argv, "--docs-dir") ?? "dist/docs");
  const outputPath = path.resolve(io.cwd, readOption(argv, "--out") ?? path.join(docsDir, "documentation-evidence.json"));
  const summaryResult = await createGeneratedDocsEvidenceSummary(docsDir);
  reportDiagnostics(summaryResult.diagnostics, io);

  if (summaryResult.diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return 1;
  }

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(summaryResult.summary, null, 2), "utf8");
  io.stdout(`Generated documentation evidence summary at ${outputPath}`);
  return 0;
}

async function runBrowserPanel(argv: string[], io: CliIo): Promise<number> {
  const optionDiagnostics = validateOptionValues(argv, ["--config", "--project-manifest", "--project-index", "--out"]);
  reportDiagnostics(optionDiagnostics, io);

  if (optionDiagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return 1;
  }

  const configPath = readOption(argv, "--config");
  const configResult = await loadHiaProjectConfig(configPath
    ? { cwd: io.cwd, configPath }
    : { cwd: io.cwd });
  reportDiagnostics(configResult.diagnostics, io);

  if (hasConfigErrors(configResult.diagnostics)) {
    return 1;
  }

  const docsConfig = configResult.config.docs ?? {};
  const outputDir = resolveConfiguredPath(
    readOption(argv, "--out"),
    undefined,
    "dist/browser-panel",
    io.cwd,
    configResult.baseDir
  );
  const projectManifestPath = resolveOptionalConfiguredPath(
    readOption(argv, "--project-manifest"),
    docsConfig.projectManifest,
    io.cwd,
    configResult.baseDir
  );
  const projectIndexPath = resolveOptionalConfiguredPath(
    readOption(argv, "--project-index"),
    undefined,
    io.cwd,
    configResult.baseDir
  );

  if (!projectManifestPath) {
    reportDiagnostics([
      createCliDiagnostic(
        "HIA_CLI_BROWSER_PROJECT_MANIFEST_REQUIRED",
        "browser panel requires --project-manifest or docs.projectManifest.",
        "error",
        "browser.projectManifest"
      )
    ], io);
    return 1;
  }

  const manifestResult = await loadProjectManifest(projectManifestPath, io);

  if (!manifestResult.manifest) {
    return 1;
  }

  const panelDocSourceMaps = await loadBrowserPanelDocSourceMaps(manifestResult.manifest, projectManifestPath, io);
  const relationGraphResult = projectIndexPath
    ? await loadBrowserPanelProjectRelationGraph(projectIndexPath, io)
    : {};

  if (panelDocSourceMaps.length === 0) {
    reportDiagnostics([
      createCliDiagnostic(
        "HIA_CLI_BROWSER_DOC_SOURCE_MAP_MISSING",
        "browser panel requires at least one doc-source-map project input.",
        "error",
        projectManifestPath
      )
    ], io);
    return 1;
  }

  if (relationGraphResult.failed) {
    return 1;
  }

  const payload = createBrowserPanelPayload({
    project: createBrowserPanelProjectInfo(manifestResult.manifest),
    docSourceMaps: panelDocSourceMaps,
    ...(relationGraphResult.relationGraph ? { relationGraph: relationGraphResult.relationGraph } : {})
  });
  const rendered = renderBrowserPanel(payload);

  for (const file of rendered.files) {
    const targetPath = path.join(outputDir, file.path);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, file.contents, "utf8");
  }

  io.stdout(`Generated ${rendered.files.length} browser panel file(s) at ${outputDir}`);
  return 0;
}

/**
 * @lang zh-CN 有界读取显式导航文件，固定错误不回显路径/正文；严格校验后才允许项目来源读取和输出。
 * @lang en Reads an explicit navigation file within a fixed bound, reporting fixed errors without paths or bodies; project-source reads and output follow strict validation.
 * @param filePath <lang><zh-CN>调用者明确指定的文件绝对路径。</zh-CN><en>Caller-explicit absolute file path.</en></lang>
 * @param io <lang><zh-CN>只接收公开诊断的命令行接口。</zh-CN><en>CLI interface receiving only public diagnostics.</en></lang>
 * @returns <lang><zh-CN>已验证数据，失败时undefined且已报告。</zh-CN><en>Validated data, or undefined after reporting failure.</en></lang>
 */
async function loadSiteNavigation(filePath: string, io: CliIo): Promise<DocumentationSiteNavigation | undefined> {
  try {
    // <lang><zh-CN>读取上限加一字节可识别超限，避免先stat再read的增长竞态和无界分配。</zh-CN><en>Reading one byte beyond the limit detects overflow without stat/read growth races or unbounded allocation.</en></lang>
    const handle = await open(filePath, "r");
    try {
      const buffer = Buffer.alloc(524_289);
      // <lang><zh-CN>文件读取可以短读，连续读至EOF或上限，不把截断输入误判为完整JSON。</zh-CN><en>File reads can be short; continue to EOF or the bound instead of mistaking a truncated prefix for complete JSON.</en></lang>
      let bytesRead = 0;
      while (bytesRead < buffer.length) {
        const chunk = await handle.read(buffer, bytesRead, buffer.length - bytesRead, bytesRead);
        if (chunk.bytesRead === 0) break;
        bytesRead += chunk.bytesRead;
      }
      if (bytesRead > 524_288) throw new TypeError("navigation size");
      const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, bytesRead)));
      assertDocumentationSiteNavigation(value);
      return value;
    } finally { await handle.close(); }
  } catch {
    reportDiagnostics([createCliDiagnostic("HIA_CLI_SITE_NAVIGATION_INPUT_INVALID", "Site navigation must be valid UTF-8 JSON within 512 KiB and satisfy documentation-site-navigation@0.1.0-draft.", "error", "siteNavigation")], io);
    return undefined;
  }
}

async function runProjectDocsBuild(
  projectManifestPath: string,
  outputDir: string,
  manifestPath: string,
  docsConfig: HiaDocsConfig,
  configBaseDir: string,
  locale: string | undefined,
  adoptionKitRelativePath: string | undefined,
  businessFlowHandoffRelativePath: string | undefined,
  siteNavigation: DocumentationSiteNavigation | undefined,
  routeHistory: DocumentationProjectRouteHistory | undefined,
  io: CliIo
): Promise<number> {
  const manifestResult = await loadProjectManifest(projectManifestPath, io);

  if (!manifestResult.manifest) {
    return 1;
  }

  const baseDir = path.dirname(projectManifestPath);
  const profileResult = await loadProjectProfiles(manifestResult.manifest, baseDir);
  reportDiagnostics(profileResult.diagnostics, io);

  if (hasProfileErrors(profileResult.diagnostics)) {
    return 1;
  }

  const aggregation = await aggregateProjectDocs(manifestResult.manifest, projectManifestPath, outputDir, profileResult.profiles, io);

  if (!aggregation.projectInput) {
    return 1;
  }

  const preparedProjectInput = await prepareProjectSourcePresentation(
    aggregation.projectInput,
    docsConfig,
    configBaseDir
  );
  const ownerAdoption = adoptionKitRelativePath
    ? await loadOwnerAdoptionPortalSummary(adoptionKitRelativePath, docsConfig, io)
    : undefined;
  if (adoptionKitRelativePath && !ownerAdoption) {
    return 1;
  }
  const businessFlowDocumentationProjection = businessFlowHandoffRelativePath
    ? await loadBusinessFlowDocumentationHandoffProjection(businessFlowHandoffRelativePath, docsConfig, io)
    : undefined;
  if (businessFlowHandoffRelativePath && !businessFlowDocumentationProjection) {
    return 1;
  }
  // <lang><zh-CN>只把 validated portalSummary 加入 renderer input；完整 kit 的 target/trial identity 与 diagnostics 不进入 Portal。</zh-CN><en>Add only the validated portalSummary to renderer input; the full kit's target/trial identities and diagnostics never enter the Portal.</en></lang>
  // <lang><zh-CN>新导航独立于旧配置身份，复用同一正常渲染选项工厂后显式追加。</zh-CN><en>New navigation is independent of existing configuration identities and is explicitly added after the normal render-option factory.</en></lang>
  const renderOptions = createRenderOptions(locale, docsConfig);
  if (siteNavigation) renderOptions.projectSite = { ...renderOptions.projectSite, siteNavigation };
  if (routeHistory) renderOptions.projectSite = { ...renderOptions.projectSite, routeHistory };
  const rendered = await renderProjectHtmlDocumentToWriter({
    ...preparedProjectInput,
    ...(ownerAdoption ? { ownerAdoption } : {}),
    // <lang><zh-CN>handoff envelope、review 与 digest 留在 CLI trust boundary；Portal 只收到已二次验证的 W-P122 projection。</zh-CN><en>The handoff envelope, review facts, and digest stay at the CLI trust boundary; the Portal receives only the revalidated W-P122 projection.</en></lang>
    ...(businessFlowDocumentationProjection ? { businessFlowDocumentationProjection } : {})
  }, async (file) => {
    // <lang><zh-CN>等待磁盘写入形成背压；不把整站文件正文保存到CLI数组。</zh-CN><en>Await disk writes for backpressure without retaining site file bodies in a CLI array.</en></lang>
    const targetPath = path.join(outputDir, file.path);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, file.contents, "utf8");
  }, renderOptions);
  reportDiagnostics(rendered.diagnostics, io);

  if (rendered.diagnostics.some((item) => item.severity === "error")) {
    return 1;
  }



  const manifestFile = createProjectOutputManifest(rendered, manifestPath, aggregation);
  const manifestTargetPath = path.join(outputDir, manifestPath);
  await mkdir(path.dirname(manifestTargetPath), { recursive: true });
  await writeFile(manifestTargetPath, JSON.stringify(manifestFile, null, 2), "utf8");

  io.stdout(`Generated ${rendered.fileCount + 1} file(s) at ${outputDir}`);
  return 0;
}

/**
 * @lang zh-CN 从 caller 显式 safe-relative report 中提取 exact、non-refused Portal summary。
 * @lang en Extracts an exact, non-refused Portal summary from a caller-explicit safe-relative report.
 *
 * @param relativePath caller cwd 下的 report path。 / Report path under the caller cwd.
 * @param docsConfig resolved HIA docs config。 / Resolved HIA docs config.
 * @param io controlled CLI IO。 / Controlled CLI IO.
 * @returns validated metadata-only summary，失败时返回 undefined。 / Validated metadata-only summary, or undefined on failure.
 */
async function loadOwnerAdoptionPortalSummary(
  relativePath: string,
  docsConfig: HiaDocsConfig,
  io: CliIo
): Promise<RenderProjectOwnerAdoptionSummary | undefined> {
  if (!docsConfig.renderer?.informationArchitecture) {
    io.stderr("[error:HIA_CLI_OWNER_ADOPTION_KIT_IA_REQUIRED] docs build requires explicit Portal information architecture for owner-adoption linkage.");
    return undefined;
  }
  try {
    // <lang><zh-CN>该 read 仅针对 caller 显式文件；不会扫描 manifest、target root 或相邻路径。</zh-CN><en>This read targets only the caller-explicit file; it scans no manifest, target root, or adjacent paths.</en></lang>
    const candidate: unknown = JSON.parse(await readFile(path.resolve(io.cwd, relativePath), "utf8"));
    if (!isTargetOwnerAdoptionKitReport(candidate) || candidate.status === "refused") {
      io.stderr("[error:HIA_CLI_OWNER_ADOPTION_KIT_REPORT_INVALID] docs build requires an exact non-refused target-owner-adoption-kit report.");
      return undefined;
    }
    return candidate.portalSummary;
  } catch {
    io.stderr("[error:HIA_CLI_OWNER_ADOPTION_KIT_REPORT_READ_FAILED] docs build could not read a valid target-owner adoption kit report.");
    return undefined;
  }
}

/**
 * @lang zh-CN 从 caller 显式 safe-relative handoff 中提取 exact、ready、digest-valid public projection。
 * @lang en Extracts an exact, ready, digest-valid public projection from a caller-explicit safe-relative handoff.
 * @param relativePath caller cwd 下的 handoff path。 / Handoff path under the caller cwd.
 * @param docsConfig resolved HIA docs config。 / Resolved HIA docs config.
 * @param io controlled CLI IO。 / Controlled CLI IO.
 * @returns validated W-P122 projection，失败时返回 undefined。 / Validated W-P122 projection, or undefined on failure.
 */
async function loadBusinessFlowDocumentationHandoffProjection(
  relativePath: string,
  docsConfig: HiaDocsConfig,
  io: CliIo
): Promise<RenderProjectHtmlInput["businessFlowDocumentationProjection"] | undefined> {
  if (!docsConfig.renderer?.informationArchitecture) {
    io.stderr("[error:HIA_CLI_BUSINESS_FLOW_HANDOFF_IA_REQUIRED] docs build requires explicit Portal information architecture for business-flow linkage.");
    return undefined;
  }
  try {
    // <lang><zh-CN>该 read 只打开 caller 明示 handoff；不扫描 target、project input、source 或相邻目录。</zh-CN><en>This read opens only the caller-explicit handoff; it scans no target, project input, source, or adjacent directory.</en></lang>
    const candidate: unknown = JSON.parse(await readFile(path.resolve(io.cwd, relativePath), "utf8"));
    if (!isBusinessFlowDocumentationHandoffReport(candidate)
      || candidate.status !== "ready-for-owner-review" || !candidate.projection) {
      io.stderr("[error:HIA_CLI_BUSINESS_FLOW_HANDOFF_REPORT_INVALID] docs build requires an exact ready business-flow documentation handoff.");
      return undefined;
    }
    return candidate.projection;
  } catch {
    io.stderr("[error:HIA_CLI_BUSINESS_FLOW_HANDOFF_REPORT_READ_FAILED] docs build could not read a valid business-flow documentation handoff.");
    return undefined;
  }
}

function createOutputManifest(rendered: ReturnType<typeof renderHtmlDocument>, manifestPath: string) {
  return {
    ...rendered.manifest,
    files: [
      ...rendered.manifest.files,
      {
        path: manifestPath,
        role: "manifest",
        contentType: "application/json; charset=utf-8"
      }
    ]
  };
}

function createProjectOutputManifest(
  rendered: Awaited<ReturnType<typeof renderProjectHtmlDocumentToWriter>>,
  manifestPath: string,
  aggregation: ProjectAggregationResult
) {
  return {
    ...rendered.manifest,
    build: {
      mode: "project",
      inputs: aggregation.inputRefs,
      ...(aggregation.producerResults && aggregation.producerResults.length > 0 ? { producers: aggregation.producerResults } : {}),
      profiles: rendered.manifest.project?.profiles ?? [],
      docSourceMaps: rendered.manifest.project?.docSourceMaps ?? []
    },
    docSourceMaps: rendered.manifest.project?.docSourceMaps ?? [],
    files: [
      ...rendered.manifest.files,
      {
        path: manifestPath,
        role: "manifest",
        contentType: "application/json; charset=utf-8"
      }
    ]
  };
}

interface GeneratedDocsEvidenceSummary {
  contract: "hia-generated-docs-evidence-summary";
  contractVersion: "0.1.0-draft";
  status: "ready" | "incomplete";
  requiredOutputs: {
    indexHtml: boolean;
    manifest: boolean;
    projectIndex: boolean;
  };
  project: {
    name?: string;
    version?: string;
  };
  entries: {
    total: number;
    stableIds: string[];
    byView: Record<string, number>;
    byKind: Record<string, number>;
    byProfile: Record<string, number>;
  };
  producers: Array<{
    id: string;
    status: string;
    artifactCount: number;
  }>;
  inputs: Array<{
    kind: string;
    source?: string;
    producerId?: string;
    artifactPolicy?: ProjectManifestInput["artifactPolicy"];
  }>;
  coverage: {
    dotnetEntries: number;
    jsEntries: number;
    htmlEntries: number;
    cssEntries: number;
    markupEntries: number;
    powershellEntries: number;
    surfaceEntries: number;
  };
  privacy: {
    sourcePresentation: "none" | "link" | "embed" | "fetch";
    sourcesContentPolicy: "none" | "explicit-embed";
    sourcesContentPresent: boolean;
    sourceBodyPresent: boolean;
    absolutePathLikeStringCount: number;
  };
  warnings: {
    classificationArtifactPresent: boolean;
    buildWarningGateReady: boolean;
  };
}

async function createGeneratedDocsEvidenceSummary(docsDir: string): Promise<{
  diagnostics: HiaDiagnostic[];
  summary: GeneratedDocsEvidenceSummary;
}> {
  const diagnostics: HiaDiagnostic[] = [];
  const projectIndexPath = path.join(docsDir, "project-index.json");
  const manifestPath = path.join(docsDir, OUTPUT_MANIFEST_PATH);
  const indexHtmlPath = path.join(docsDir, "index.html");
  const projectIndex = await readOptionalJson(projectIndexPath, "HIA_CLI_DOCS_EVIDENCE_PROJECT_INDEX_READ_FAILED", diagnostics);
  const manifest = await readOptionalJson(manifestPath, "HIA_CLI_DOCS_EVIDENCE_MANIFEST_READ_FAILED", diagnostics);
  const indexHtmlText = await readOptionalText(indexHtmlPath);
  const entries = isRecord(projectIndex) && Array.isArray(projectIndex.entries) ? projectIndex.entries.filter(isRecord) : [];
  // <lang><zh-CN>stable ids 仅从 generated project-index 的 entry.id 复制；保留 duplicate 以供 target acceptance 拒绝，而不复制 title/source/range。</zh-CN><en>Copy stable ids only from generated project-index entry.id; preserve duplicates for target-acceptance refusal and copy no title/source/range.</en></lang>
  const stableEntryIds = entries
    .map((entry) => stringValue(entry.id))
    .filter((entryId): entryId is string => Boolean(entryId))
    .slice()
    .sort((left, right) => left.localeCompare(right, "en"));
  const project = isRecord(projectIndex) && isRecord(projectIndex.project) ? projectIndex.project : {};
  const manifestBuild = isRecord(manifest) && isRecord(manifest.build) ? manifest.build : {};
  const manifestFiles = isRecord(manifest) && Array.isArray(manifest.files) ? manifest.files.filter(isRecord) : [];
  const projectSite = isRecord(projectIndex) && isRecord(projectIndex.site) ? projectIndex.site : {};
  const sourcePresentation = normalizeEvidenceSourcePresentation(projectSite.sourcePresentation);
  const htmlOutputPaths = (sourcePresentation === "embed" ? manifestFiles : [])
    .filter((file) => stringValue(file.contentType)?.startsWith("text/html"))
    .map((file) => stringValue(file.path))
    .filter((filePath): filePath is string => Boolean(filePath))
    .concat("index.html")
    .filter((filePath, index, paths) => paths.indexOf(filePath) === index);
  const htmlOutputs = await Promise.all(htmlOutputPaths.map(async (filePath) => ({
    path: filePath,
    contents: filePath === "index.html" ? indexHtmlText : await readOptionalText(path.join(docsDir, filePath))
  })));
  const projectSummary: GeneratedDocsEvidenceSummary["project"] = {};
  const projectName = stringValue(project.name);
  const projectVersion = stringValue(project.version);
  const requiredOutputs = {
    indexHtml: Boolean(indexHtmlText) || manifestFiles.some((file) => stringValue(file.path) === "index.html"),
    manifest: Boolean(manifest),
    projectIndex: Boolean(projectIndex)
  };
  const serializedPublicOutputs = JSON.stringify({
    projectIndex,
    manifest,
    htmlOutputs
  });
  const sourcesContentPresent = hasNestedKey(projectIndex, "sourcesContent") || hasNestedKey(manifest, "sourcesContent");
  const sourceBodyPresent = hasNestedKey(projectIndex, "sourceBody")
    || hasNestedKey(projectIndex, "sourceBodies")
    || hasNestedKey(manifest, "sourceBody")
    || hasNestedKey(manifest, "sourceBodies")
    || htmlOutputs.some((output) => hasProjectHtmlEmbeddedSourceBody(output.contents));

  if (!requiredOutputs.projectIndex) {
    diagnostics.push(createCliDiagnostic(
      "HIA_CLI_DOCS_EVIDENCE_PROJECT_INDEX_MISSING",
      "docs evidence requires project-index.json in the generated docs directory.",
      "error",
      "project-index.json"
    ));
  }

  if (!requiredOutputs.manifest) {
    diagnostics.push(createCliDiagnostic(
      "HIA_CLI_DOCS_EVIDENCE_MANIFEST_MISSING",
      "docs evidence requires hia-manifest.json in the generated docs directory.",
      "error",
      OUTPUT_MANIFEST_PATH
    ));
  }

  if (projectName) {
    projectSummary.name = projectName;
  }

  if (projectVersion) {
    projectSummary.version = projectVersion;
  }

  return {
    diagnostics,
    summary: {
      contract: "hia-generated-docs-evidence-summary",
      contractVersion: "0.1.0-draft",
      status: Object.values(requiredOutputs).every(Boolean) ? "ready" : "incomplete",
      requiredOutputs,
      project: projectSummary,
      entries: {
        total: entries.length,
        stableIds: stableEntryIds,
        byView: countBy(entries, (entry) => stringValue(entry.view) ?? "all"),
        byKind: countBy(entries, (entry) => stringValue(entry.kind) ?? "unknown"),
        byProfile: countBy(entries, (entry) => profileIdFromProjectEntry(entry) ?? "unprofiled")
      },
      producers: normalizeEvidenceProducers(manifestBuild),
      inputs: normalizeEvidenceInputs(manifestBuild),
      coverage: {
        dotnetEntries: entries.filter((entry) => stringValue(entry.view) === "dotnet").length,
        jsEntries: entries.filter((entry) => stringValue(entry.view) === "js").length,
        htmlEntries: entries.filter((entry) => stringValue(entry.view) === "html").length,
        cssEntries: entries.filter((entry) => stringValue(entry.view) === "css").length,
        markupEntries: entries.filter((entry) => (stringValue(entry.kind) ?? "").includes("markup")).length,
        powershellEntries: entries.filter((entry) => stringValue(entry.view) === "powershell").length,
        surfaceEntries: entries.filter((entry) => {
          const kind = stringValue(entry.kind) ?? "";
          return kind.includes("surface") || kind.includes("endpoint");
        }).length
      },
      privacy: {
        sourcePresentation,
        sourcesContentPolicy: sourcePresentation === "embed" ? "explicit-embed" : "none",
        sourcesContentPresent,
        sourceBodyPresent,
        absolutePathLikeStringCount: countAbsolutePathLikeStrings(serializedPublicOutputs)
      },
      warnings: {
        classificationArtifactPresent: serializedPublicOutputs.includes("dotnetdoc-build-warning-classification"),
        buildWarningGateReady: true
      }
    }
  };
}

function normalizeEvidenceSourcePresentation(
  value: unknown
): GeneratedDocsEvidenceSummary["privacy"]["sourcePresentation"] {
  return value === "none" || value === "embed" || value === "fetch" || value === "link" ? value : "fetch";
}

function hasProjectHtmlEmbeddedSourceBody(value: string | undefined): boolean {
  return typeof value === "string" && /<pre class="hia-source-code"[^>]*><code>[\s\S]+?<\/code><\/pre>/u.test(value);
}

async function readOptionalJson(inputPath: string, code: string, diagnostics: HiaDiagnostic[]): Promise<unknown | undefined> {
  try {
    return JSON.parse(await readFile(inputPath, "utf8")) as unknown;
  } catch (error) {
    if (isFileNotFoundError(error)) {
      return undefined;
    }

    diagnostics.push(createCliDiagnostic(
      code,
      `${inputPath} - ${errorMessage(error)}`,
      "error",
      inputPath
    ));
    return undefined;
  }
}

async function readOptionalText(inputPath: string): Promise<string | undefined> {
  try {
    return await readFile(inputPath, "utf8");
  } catch (error) {
    return isFileNotFoundError(error) ? undefined : "";
  }
}

function normalizeEvidenceProducers(build: Record<string, unknown>): GeneratedDocsEvidenceSummary["producers"] {
  if (!Array.isArray(build.producers)) {
    return [];
  }

  return build.producers.filter(isRecord).map((producer) => ({
    id: stringValue(producer.id) ?? "unknown-producer",
    status: stringValue(producer.status) ?? "unknown",
    artifactCount: numberValue(producer.artifactCount) ?? 0
  }));
}

function normalizeEvidenceInputs(build: Record<string, unknown>): GeneratedDocsEvidenceSummary["inputs"] {
  if (!Array.isArray(build.inputs)) {
    return [];
  }

  return build.inputs.filter(isRecord).map((input) => {
    const item: GeneratedDocsEvidenceSummary["inputs"][number] = {
      kind: stringValue(input.kind) ?? "unknown"
    };
    const source = stringValue(input.source);
    const producerId = stringValue(input.producerId);
    const artifactPolicy = stringValue(input.artifactPolicy);

    if (source) {
      item.source = source;
    }

    if (producerId) {
      item.producerId = producerId;
    }

    if (artifactPolicy === "all" || artifactPolicy === "relations-only") {
      item.artifactPolicy = artifactPolicy;
    }

    return item;
  });
}

function profileIdFromProjectEntry(entry: Record<string, unknown>): string | undefined {
  return isRecord(entry.profile) ? stringValue(entry.profile.profileId) : undefined;
}

function countBy(items: Record<string, unknown>[], getKey: (item: Record<string, unknown>) => string): Record<string, number> {
  return items.reduce<Record<string, number>>((counts, item) => {
    const key = getKey(item);
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
}

function hasNestedKey(value: unknown, key: string): boolean {
  if (Array.isArray(value)) {
    return value.some((item) => hasNestedKey(item, key));
  }

  if (!isRecord(value)) {
    return false;
  }

  return Object.entries(value).some(([entryKey, entryValue]) => entryKey === key || hasNestedKey(entryValue, key));
}

function countAbsolutePathLikeStrings(value: string): number {
  const windowsPathMatches = value.match(/[A-Za-z]:\\\\/g) ?? [];
  const posixPathMatches = value.match(/"\/(?:Users|home|workspace|mnt|var|tmp|Project)\//g) ?? [];
  return windowsPathMatches.length + posixPathMatches.length;
}

async function loadDocument(inputPath: string, jsdocIntegrationPath: string, io: CliIo): Promise<{ document?: HiaDocument }> {
  if (jsdocIntegrationPath) {
    return loadJSDocIntegrationDocument(jsdocIntegrationPath, io);
  }

  if (!inputPath) {
    return { document: createBasicFixtureDocument() };
  }

  try {
    const content = await readFile(inputPath, "utf8");
    return { document: JSON.parse(content) as HiaDocument };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    reportDiagnostics([
      createCliDiagnostic(
        "HIA_CLI_INPUT_READ_FAILED",
        `${inputPath} - ${message}`,
        "error",
        undefined,
        {
          inputPath
        }
      )
    ], io);
    return {};
  }
}

async function loadJSDocIntegrationDocument(inputPath: string, io: CliIo): Promise<{ document?: HiaDocument }> {
  try {
    const content = await readFile(inputPath, "utf8");
    const integration = JSON.parse(content) as unknown;
    const result = convertJSDocIntegrationToHiaDocumentDetailed(integration, {
      documentId: "jsdoc.integration",
      title: "JSDoc Integration"
    });

    reportDiagnostics(result.diagnostics, io);

    if (result.diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
      return {};
    }

    return { document: result.document };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    reportDiagnostics([
      createCliDiagnostic(
        "HIA_CLI_JSDOC_INTEGRATION_READ_FAILED",
        `${inputPath} - ${message}`,
        "error",
        undefined,
        {
          inputPath
        }
      )
    ], io);
    return {};
  }
}

async function loadProjectManifest(inputPath: string, io: CliIo): Promise<{ manifest?: ProjectDocsManifest }> {
  try {
    const content = await readFile(inputPath, "utf8");
    const manifest = JSON.parse(content) as unknown;
    const diagnostics = validateHiaProjectManifest(manifest, { targetPath: inputPath });
    reportDiagnostics(diagnostics, io);

    if (diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
      return {};
    }

    return { manifest: manifest as ProjectDocsManifest };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    reportDiagnostics([
      createCliDiagnostic(
        "HIA_CLI_PROJECT_MANIFEST_READ_FAILED",
        `${inputPath} - ${message}`,
        "error",
        undefined,
        {
          projectManifestPath: inputPath
        }
      )
    ], io);
    return {};
  }
}

async function loadProjectProfiles(manifest: ProjectDocsManifest, baseDir: string): Promise<{
  profiles: RenderProjectProfileRef[];
  diagnostics: HiaDiagnostic[];
}> {
  const diagnostics: HiaDiagnostic[] = [];
  const loadedProfiles: HiaDocumentationProfile[] = [];
  const profileRefs: RenderProjectProfileRef[] = [];

  for (const profileRef of manifest.profiles ?? []) {
    if (!profileRef.profileId) {
      continue;
    }

    if (profileRef.path) {
      const loaded = await loadHiaProfileFromFile(path.resolve(baseDir, profileRef.path));
      diagnostics.push(...loaded.diagnostics);

      if (!hasProfileErrors(loaded.diagnostics)) {
        loadedProfiles.push(loaded.profile);
        profileRefs.push({
          profileId: loaded.profile.profileId,
          profileVersion: loaded.profile.profileVersion,
          layer: loaded.profile.layer,
          path: profileRef.path
        });
      }
      continue;
    }

    profileRefs.push({
      profileId: profileRef.profileId,
      ...(profileRef.profileVersion ? { profileVersion: profileRef.profileVersion } : {}),
      ...(profileRef.layer ? { layer: profileRef.layer } : {})
    });
  }

  if (loadedProfiles.length > 0) {
    const profileSet = createHiaProfileSet({ profiles: loadedProfiles });
    diagnostics.push(...profileSet.diagnostics);
  }

  return {
    profiles: dedupeProfileRefs(profileRefs),
    diagnostics
  };
}

async function loadBrowserPanelDocSourceMaps(
  manifest: ProjectDocsManifest,
  projectManifestPath: string,
  io: CliIo
): Promise<BrowserPanelDocSourceMapInput[]> {
  const baseDir = path.dirname(projectManifestPath);
  const docSourceMaps: BrowserPanelDocSourceMapInput[] = [];

  for (const input of manifest.inputs ?? []) {
    if (input.kind !== "doc-source-map" || !input.path) {
      continue;
    }

    const inputPath = path.resolve(baseDir, input.path);
    const readResult = await readProjectJson(inputPath, input, io);

    if (!readResult) {
      continue;
    }

    const index = createDocSourceMapIndex(readResult, { path: input.path });
    reportDiagnostics(index.diagnostics, io);
    const ordinarySourceMaps = await loadBrowserPanelOrdinarySourceMaps(index, input.path, inputPath, baseDir, io);
    const item: BrowserPanelDocSourceMapInput = {
      path: input.path,
      index,
      ...(ordinarySourceMaps.length > 0 ? { ordinarySourceMaps } : {})
    };
    docSourceMaps.push(item);
  }

  return docSourceMaps;
}

async function loadBrowserPanelProjectRelationGraph(
  projectIndexPath: string,
  io: CliIo
): Promise<{ failed?: boolean; relationGraph?: BrowserPanelRelationGraphInput }> {
  try {
    const projectIndex = JSON.parse(await readFile(projectIndexPath, "utf8")) as unknown;

    if (!isRecord(projectIndex) || !isRecord(projectIndex.relationGraph)) {
      reportDiagnostics([
        createCliDiagnostic(
          "HIA_CLI_BROWSER_PROJECT_RELATION_GRAPH_MISSING",
          `project-index.json does not contain relationGraph: ${projectIndexPath}.`,
          "warning",
          projectIndexPath,
          {
            projectIndexPath
          }
        )
      ], io);
      return {};
    }

    return {
      relationGraph: projectIndex.relationGraph as BrowserPanelRelationGraphInput
    };
  } catch (error) {
    reportDiagnostics([
      createCliDiagnostic(
        error instanceof SyntaxError ? "HIA_CLI_BROWSER_PROJECT_INDEX_PARSE_FAILED" : "HIA_CLI_BROWSER_PROJECT_INDEX_READ_FAILED",
        `${projectIndexPath} - ${errorMessage(error)}`,
        "error",
        projectIndexPath,
        {
          projectIndexPath
        }
      )
    ], io);

    return {
      failed: true
    };
  }
}

async function loadBrowserPanelOrdinarySourceMaps(
  docSourceMapIndex: DocSourceMapIndex,
  docSourceMapInputPath: string,
  docSourceMapAbsolutePath: string,
  projectBaseDir: string,
  io: CliIo
): Promise<BrowserPanelOrdinarySourceMapInput[]> {
  const ordinarySourceMaps: BrowserPanelOrdinarySourceMapInput[] = [];

  for (const sourceMapRef of docSourceMapIndex.sourceMaps) {
    if (!sourceMapRef.path) {
      continue;
    }

    if (isUnsafeOutputRelativePath(sourceMapRef.path)) {
      reportDiagnostics([
        createCliDiagnostic(
          "HIA_CLI_BROWSER_SOURCE_MAP_PATH_UNSAFE",
          `Skipped unsafe source map path: ${sourceMapRef.path}.`,
          "warning",
          sourceMapRef.path,
          {
            docSourceMapPath: docSourceMapInputPath,
            sourceMapPath: sourceMapRef.path
          }
        )
      ], io);
      continue;
    }

    const readResult = await readBrowserPanelSourceMapJson(sourceMapRef, docSourceMapInputPath, docSourceMapAbsolutePath, projectBaseDir, io);

    if (!readResult) {
      continue;
    }

    const artifactPath = inferSourceMapArtifactPath(docSourceMapIndex, sourceMapRef);
    const sourceMapIndex = createOrdinarySourceMapIndex(readResult.value, {
      path: sourceMapRef.path,
      ...(artifactPath ? { artifactPath } : {})
    });
    reportDiagnostics(sourceMapIndex.diagnostics, io);
    ordinarySourceMaps.push({
      path: sourceMapRef.path,
      index: sourceMapIndex
    });
  }

  return ordinarySourceMaps;
}

async function readBrowserPanelSourceMapJson(
  sourceMapRef: DocSourceMapSourceMapLink,
  docSourceMapInputPath: string,
  docSourceMapAbsolutePath: string,
  projectBaseDir: string,
  io: CliIo
): Promise<{ path: string; value: unknown } | undefined> {
  const sourceMapPath = sourceMapRef.path ?? "";
  const producerOutputDirectory = inferDocSourceMapOutputDirectory(docSourceMapAbsolutePath);
  const candidates = dedupePaths([
    path.resolve(projectBaseDir, sourceMapPath),
    path.resolve(path.dirname(docSourceMapAbsolutePath), sourceMapPath),
    ...(producerOutputDirectory ? [path.resolve(producerOutputDirectory, sourceMapPath)] : [])
  ]);

  for (const candidate of candidates) {
    try {
      return {
        path: candidate,
        value: JSON.parse(await readFile(candidate, "utf8")) as unknown
      };
    } catch (error) {
      if (isFileNotFoundError(error)) {
        continue;
      }

      reportDiagnostics([
        createCliDiagnostic(
          error instanceof SyntaxError ? "HIA_CLI_BROWSER_SOURCE_MAP_PARSE_FAILED" : "HIA_CLI_BROWSER_SOURCE_MAP_READ_FAILED",
          `${sourceMapPath} - ${errorMessage(error)}`,
          "warning",
          sourceMapPath,
          {
            docSourceMapPath: docSourceMapInputPath,
            sourceMapPath,
            resolvedPath: candidate
          }
        )
      ], io);
      return undefined;
    }
  }

  reportDiagnostics([
    createCliDiagnostic(
      "HIA_CLI_BROWSER_SOURCE_MAP_NOT_FOUND",
      `Source map declared by ${docSourceMapInputPath} was not found: ${sourceMapPath}.`,
      "warning",
      sourceMapPath,
      {
        docSourceMapPath: docSourceMapInputPath,
        sourceMapPath
      }
    )
  ], io);
  return undefined;
}

/**
 * Producer artifact maps use `pathBases.artifacts=outputDirectory`, while the doc-source-map itself commonly lives below `artifacts/`.
 *
 * 生产器 artifact map 使用 `pathBases.artifacts=outputDirectory`，而 doc-source-map 本身通常位于 `artifacts/` 子目录中。
 */
function inferDocSourceMapOutputDirectory(docSourceMapAbsolutePath: string): string | undefined {
  let current = path.dirname(docSourceMapAbsolutePath);

  while (true) {
    if (path.basename(current) === "artifacts") {
      return path.dirname(current);
    }

    const parent = path.dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}

function createBrowserPanelProjectInfo(manifest: ProjectDocsManifest): BrowserPanelProjectInfo {
  return {
    name: manifest.project?.name ?? "HIA Project",
    ...(manifest.project?.id ? { id: manifest.project.id } : {}),
    ...(manifest.project?.title ? { title: manifest.project.title } : {})
  };
}

function inferSourceMapArtifactPath(index: DocSourceMapIndex, sourceMapRef: DocSourceMapSourceMapLink): string | undefined {
  const sourceMapPath = sourceMapRef.path ? toPosix(sourceMapRef.path) : "";
  const artifactPaths = index.entries
    .flatMap((entry) => entry.artifactLinks.map((link) => link.path))
    .filter((value): value is string => Boolean(value));

  return artifactPaths.find((artifactPath) => {
    const normalizedArtifactPath = toPosix(artifactPath);
    return sourceMapPath === `${normalizedArtifactPath}.map` || sourceMapPath.endsWith(`/${basename(normalizedArtifactPath)}.map`);
  }) ?? artifactPaths[0];
}

async function aggregateProjectDocs(
  manifest: ProjectDocsManifest,
  projectManifestPath: string,
  outputDir: string,
  profileRefs: RenderProjectProfileRef[],
  io: CliIo
): Promise<ProjectAggregationResult> {
  const baseDir = path.dirname(projectManifestPath);
  const entries: RenderProjectEntry[] = [];
  const diagnostics: HiaDiagnostic[] = [];
  const docSourceMaps: RenderProjectDocSourceMapRef[] = [];
  const indexedDocSourceMaps: IndexedProjectDocSourceMap[] = [];
  const dotnetSourceRelations: DotNetSourceRelationArtifact[] = [];
  const inputRefs: ProjectAggregationResult["inputRefs"] = [];
  const knownProfileIds = new Set(profileRefs.map((profile) => profile.profileId));
  const producerSummary = await runProjectProducers(manifest, baseDir, outputDir, profileRefs);
  diagnostics.push(...producerSummary.diagnostics);
  inputRefs.push(...producerSummary.inputRefs);
  const runtimeInputs: RuntimeProjectInput[] = [
    ...(manifest.inputs ?? []).map((input) => {
      // <lang><zh-CN>新作用域只由1.1.0激活，旧开放扩展继续按旧语义读取。</zh-CN><en>Only 1.1.0 activates scopes; legacy open extensions retain their original interpretation.</en></lang>
      const {identityScope, ...legacyInput} = input;
      return {
        baseDir,
        input: manifest.schemaVersion === "1.1.0" && identityScope !== undefined ? {...legacyInput, identityScope} : legacyInput,
        source: "manifest" as const
      };
    }),
    ...producerSummary.runtimeInputs
  ];

  for (const runtimeInput of runtimeInputs) {
    const { input } = runtimeInput;
    if (!input.kind || !input.path) {
      continue;
    }

    if (runtimeInput.source === "manifest") {
      inputRefs.push({
        kind: input.kind,
        path: input.path,
        ...(input.profile ? { profile: input.profile } : {}),
        ...(input.artifactPolicy ? { artifactPolicy: input.artifactPolicy } : {}),
        ...(input.semanticPath ? { semanticPath: input.semanticPath } : {}),
        source: runtimeInput.source
      });
    }

    if (input.profile?.profileId && knownProfileIds.size > 0 && !knownProfileIds.has(input.profile.profileId)) {
      diagnostics.push(createCliDiagnostic(
        "HIA_CLI_PROJECT_PROFILE_UNKNOWN",
        `Project input references unknown profile "${input.profile.profileId}".`,
        "warning",
        input.path,
        {
          profileId: input.profile.profileId,
          inputPath: input.path
        }
      ));
    }

    const inputPath = path.resolve(runtimeInput.baseDir, input.path);
    const readResult = await readProjectJson(inputPath, input, io);

    if (!readResult) {
      return {
        inputRefs,
        producerResults: producerSummary.results
      };
    }

    if (input.kind === "hia-document") {
      const document = readResult as HiaDocument;
      const validation = validateHiaDocumentDetailed(document);
      diagnostics.push(...validation.diagnostics);

      if (!validation.valid) {
        continue;
      }

      const documentKey = pythonDocumentKey(inputPath);
      entries.push(...document.symbols.map((symbol, index) => hiaSymbolToProjectEntry(symbol, document, input, index, diagnostics, undefined, documentKey)));
      // <lang><zh-CN>覆盖警告属于输入文档；未解析的路由没有可承载诊断的符号条目。</zh-CN><en>Coverage warnings belong to the document because an unresolved route has no symbol entry.</en></lang>
      if (input.domain === "dotnet" || document.symbols.some(symbol => symbol.kind.startsWith("aspnet-"))) {
        diagnostics.push(...readDotNetRouteCoverage(document));
      }
      continue;
    }

    if (input.kind === "jsdoc-integration") {
      const result = convertJSDocIntegrationToHiaDocumentDetailed(readResult, {
        documentId: `project:${manifest.project?.name ?? "docs"}:jsdoc`,
        title: "JSDoc Integration"
      });
      diagnostics.push(...result.diagnostics);

      if (result.diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
        continue;
      }

      entries.push(...result.document.symbols.map((symbol, index) => hiaSymbolToProjectEntry(symbol, result.document, input, index, diagnostics, "js")));
      continue;
    }

    if (input.kind === "htmdoc-extraction" || input.kind === "cssdoc-extraction") {
      entries.push(...extractionArtifactToProjectEntries(readResult, input).map((entry) => ({
        ...entry, ...(input.identityScope ? {identityScope: input.identityScope} : {})
      })));
      continue;
    }

    if (input.kind === "doc-source-map") {
      const sourceMapIndex = createDocSourceMapIndex(readResult, { path: input.path });
      diagnostics.push(...sourceMapIndex.diagnostics);
      indexedDocSourceMaps.push({
        index: sourceMapIndex,
        input: runtimeInput
      });
      docSourceMaps.push(docSourceMapToRef(sourceMapIndex, input));
      continue;
    }

    if (input.kind === "documentation-producer-result") {
      const resultDiagnostics = validateDocumentationProducerResult(readResult);
      diagnostics.push(...resultDiagnostics.map((diagnostic) => createCliDiagnostic(
        diagnostic.code,
        diagnostic.message,
        diagnostic.severity,
        producerDiagnosticTargetPath(diagnostic, input.path ?? "project.inputs"),
        producerDiagnosticData(diagnostic)
      )));

      if (resultDiagnostics.some((diagnostic) => diagnostic.severity === "error")) {
        continue;
      }

      dotnetSourceRelations.push(...await readDotNetSourceRelationArtifacts(
        readResult as DocumentationProducerResult,
        inputPath,
        diagnostics,
        input.identityScope
      ));

      const materializedInputs = producerResultToRuntimeInputs(
        readResult as DocumentationProducerResult,
        input,
        inputPath,
        profileRefs
      );
      runtimeInputs.push(...materializedInputs);
      inputRefs.push(...materializedInputs.map((materializedInput) => ({
        kind: materializedInput.input.kind ?? "unknown",
        path: materializedInput.input.path ?? "",
        ...(materializedInput.input.profile ? { profile: materializedInput.input.profile } : {}),
        ...(materializedInput.input.semanticPath ? { semanticPath: materializedInput.input.semanticPath } : {}),
        ...(materializedInput.producerId ? { producerId: materializedInput.producerId } : {}),
        source: materializedInput.source
      })));
      continue;
    }

    diagnostics.push(createCliDiagnostic(
      "HIA_CLI_PROJECT_INPUT_KIND_UNSUPPORTED",
      `Unsupported project input kind: ${input.kind}.`,
      "error",
      input.path,
      {
        inputKind: input.kind
      }
    ));
  }

  // <lang><zh-CN>在源码读取/首写前拒绝含糊身份，避免生成成功但内容已丢失。</zh-CN><en>Reject ambiguous identities before source reads or output writes rather than succeeding with discarded content.</en></lang>
  const uniqueEntries = dedupeProjectEntries(entries, diagnostics);
  if (diagnostics.some((item) => item.code === "HIA_CLI_PROJECT_SYMBOL_ID_AMBIGUOUS")) {
    reportDiagnostics(diagnostics, io);
    return { inputRefs, producerResults: producerSummary.results };
  }
  // <lang><zh-CN>地图歧义与符号歧义一样在首写前阻断，避免选取错误仓库的源码坐标。</zh-CN><en>Block ambiguous maps before the first write, just like symbol ambiguity, to avoid selecting another owner's coordinates.</en></lang>
  const linkedEntries = linkProjectEntriesWithDocSourceMaps(
    applyDotNetSourceRelations(disambiguateProjectEntryIds(uniqueEntries), dotnetSourceRelations, diagnostics),
    indexedDocSourceMaps,
    diagnostics
  );
  if (diagnostics.some((item) => item.code === "HIA_CLI_PROJECT_SOURCE_MAP_AMBIGUOUS" || item.code === "HIA_CLI_PROJECT_SOURCE_RELATION_AMBIGUOUS")) {
    reportDiagnostics(diagnostics, io);
    return { inputRefs, producerResults: producerSummary.results };
  }
  return {
    projectInput: {
      project: {
        name: manifest.project?.name ?? "HIA Project",
        ...(manifest.project?.id ? { id: manifest.project.id } : {}),
        ...(manifest.project?.title ? { title: manifest.project.title } : {}),
        ...(manifest.project?.defaultLocale ? { defaultLocale: manifest.project.defaultLocale } : {}),
        ...(manifest.project?.locales ? { locales: manifest.project.locales } : {}),
        ...(manifest.project?.productVersion ? { productVersion: manifest.project.productVersion } : {})
      },
      profiles: profileRefs,
      docSourceMaps,
      entries: linkedEntries,
      diagnostics
    },
    inputRefs,
    producerResults: producerSummary.results
  };
}

/**
 * @lang zh-CN 按作用域、领域视图和原生符号ID合并相同投影，拒绝矛盾声明，保留规范API/source-probe去重用途。
 * @lang en Merge identical scope/view/native-ID projections, reject conflicting declarations and retain canonical API/source-probe deduplication.
 */
function dedupeProjectEntries(entries: RenderProjectEntry[], diagnostics: HiaDiagnostic[]): RenderProjectEntry[] {
  const seenSymbolKeys = new Map<string, RenderProjectEntry>();
  return entries.filter((entry) => {
    if (!entry.symbolId) {
      return true;
    }
    const key = JSON.stringify([entry.identityScope ?? null, entry.view, entry.symbolId]);
    const previous = seenSymbolKeys.get(key);
    if (previous) {
      // <lang><zh-CN>来源和正文都属于规范声明证据，输入路径/导航标签不决定正文优先级。</zh-CN><en>Origins and prose are canonical declaration evidence; input paths and navigation labels do not determine content precedence.</en></lang>
      const projection = (item: RenderProjectEntry) => [item.name, item.kind, item.signature, item.summary, item.i18n, item.hierarchy, item.source, item.sourceCommentProjection, item.pythonReading?.qualifiedName, item.pythonReading?.targetSymbolId];
      // <lang><zh-CN>同一输入可重复引用；独立输入还须有相同实际来源坐标，正文相同不足以证明同一声明。</zh-CN><en>The same input can be referenced repeatedly; independent inputs additionally require identical actual source coordinates, since equal prose alone does not establish one declaration.</en></lang>
      const sameInput = previous.input?.kind === entry.input?.kind && previous.input?.path === entry.input?.path;
      const sameDeclaration = Boolean(previous.source?.path && previous.source.range?.start.line && isDeepStrictEqual(previous.source, entry.source));
      if ((!sameInput && !sameDeclaration) || !isDeepStrictEqual(projection(previous), projection(entry))) {
        diagnostics.push(createCliDiagnostic("HIA_CLI_PROJECT_SYMBOL_ID_AMBIGUOUS", "Project symbols share an unresolved identity with conflicting declaration evidence; provide distinct explicit scopes.", "error", "project.inputs"));
      }
      return false;
    }
    seenSymbolKeys.set(key, entry);
    return true;
  });
}

/**
 * @lang zh-CN 只对可读 slug 相撞的不同条目使用固定长不透明身份；未相撞 ID 原样保留，无法区分的条目拒绝构建。
 * @lang en Uses a fixed-length opaque identity only for distinct entries with colliding readable slugs; leaves other IDs unchanged and refuses indistinguishable entries.
 * @param entries - 已按视图和规范符号 ID 去重的条目。Entries already deduplicated by view and canonical symbol ID.
 * @returns 唯一且不依赖输入顺序的页面条目 ID。Unique page-entry IDs independent of input order.
 * @throws 同一投影 ID 的条目缺少可区分身份时拒绝，避免静默丢内容。Refuses entries without a distinguishing identity under one projected ID to avoid silent content loss.
 */
function disambiguateProjectEntryIds(entries: RenderProjectEntry[]): RenderProjectEntry[] {
  // <lang><zh-CN>先统计旧 ID；普通条目保留既有路由，仅碰撞组需要升级投影。</zh-CN><en>Count legacy IDs first; ordinary entries retain their routes and only collision groups need a revised projection.</en></lang>
  const counts = new Map<string, number>();
  for (const entry of entries) counts.set(entry.id, (counts.get(entry.id) ?? 0) + 1);
  // <lang><zh-CN>旧 ID 均来自 input kind + slug，且 slug 不含 ~；独立前缀不会碰撞未修改旧 ID。</zh-CN><en>Legacy IDs come from input kind plus slug, which excludes ~; the separate prefix cannot collide with an unchanged legacy ID.</en></lang>
  const projectedIds = new Map<string, string>();
  return entries.map((entry) => {
    if ((counts.get(entry.id) ?? 0) === 1) return entry;
    // <lang><zh-CN>只在内存保存原始身份；固定长 SHA-256 不向公开路由回显 Unicode、路径或长符号 ID。</zh-CN><en>Keep raw identity in memory only; fixed-length SHA-256 exposes no Unicode, path or long symbol ID in the public route.</en></lang>
    const identity = entry.symbolId
      ? [entry.id, "symbol", ...(entry.identityScope ? [entry.identityScope] : []), entry.view, entry.symbolId]
      : [entry.id, "fallback", ...(entry.identityScope ? [entry.identityScope] : []), entry.view, entry.kind, entry.name];
    const identityKey = JSON.stringify(identity);
    const projectedId = `project-entry~${createHash("sha256").update(identityKey, "utf8").digest("hex")}`;
    const existingIdentity = projectedIds.get(projectedId);
    if (existingIdentity !== undefined) {
      throw new TypeError(existingIdentity === identityKey
        ? "HIA_CLI_PROJECT_ENTRY_ID_AMBIGUOUS: Distinct entries lack a unique canonical projection."
        : "HIA_CLI_PROJECT_ENTRY_HASH_COLLISION: Distinct canonical identities share one page ID digest.");
    }
    projectedIds.set(projectedId, identityKey);
    return { ...entry, id: projectedId };
  });
}

async function readDotNetSourceRelationArtifacts(
  result: DocumentationProducerResult,
  resultPath: string,
  diagnostics: HiaDiagnostic[],
  identityScope?: string
): Promise<DotNetSourceRelationArtifact[]> {
  const resultBaseDir = path.dirname(resultPath);
  const relationArtifacts = result.artifacts.filter((artifact) => artifact.kind === "dotnetdoc-source-relation" || artifact.contract === "dotnetdoc-source-relation");
  const relations: DotNetSourceRelationArtifact[] = [];
  for (const artifact of relationArtifacts) {
    const artifactPath = normalizeOutputRelativePath(artifact.path);
    if (isUnsafeOutputRelativePath(artifactPath)) {
      diagnostics.push(createCliDiagnostic(
        "HIA_CLI_DOTNET_SOURCE_RELATION_PATH_UNSAFE",
        `Skipped unsafe DotNetDoc source relation path: ${artifact.path}.`,
        "warning",
        artifact.path
      ));
      continue;
    }
    const absolutePath = path.resolve(resultBaseDir, artifactPath);
    try {
      const parsed = JSON.parse(await readFile(absolutePath, "utf8")) as unknown;
      if (isRecord(parsed) && Array.isArray(parsed.relations)) {
        relations.push({ ...parsed, identityScope } as DotNetSourceRelationArtifact);
      }
    } catch (error) {
      diagnostics.push(createCliDiagnostic(
        "HIA_CLI_DOTNET_SOURCE_RELATION_READ_FAILED",
        `Unable to read DotNetDoc source relation artifact: ${artifact.path}.`,
        "warning",
        artifact.path,
        {
          cause: errorMessage(error)
        }
      ));
    }
  }
  return relations;
}

async function runProjectProducers(
  manifest: ProjectDocsManifest,
  baseDir: string,
  outputDir: string,
  profileRefs: RenderProjectProfileRef[]
): Promise<ProducerRunSummary> {
  const diagnostics: HiaDiagnostic[] = [];
  const inputRefs: ProjectAggregationResult["inputRefs"] = [];
  const runtimeInputs: RuntimeProjectInput[] = [];
  const results: ProducerRunSummary["results"] = [];

  for (const [index, producerRef] of (manifest.producers ?? []).entries()) {
    const producerId = producerRef.id ?? `producer-${index + 1}`;
    const failureMode = producerRef.failureMode ?? "fail";
    const modulePath = producerRef.module ?? "";
    const outputRelativePath = producerRef.outputDirectory ?? `.hia-producers/${slug(producerId)}`;
    const producerOutputDir = path.resolve(outputDir, outputRelativePath);

    if (!isPathInside(outputDir, producerOutputDir)) {
      diagnostics.push(createCliDiagnostic(
        "HIA_CLI_PRODUCER_OUTPUT_UNSAFE",
        `Producer "${producerId}" outputDirectory must stay inside the CLI output directory.`,
        failureMode === "warn" ? "warning" : "error",
        `producers.${index}.outputDirectory`,
        {
          producerId,
          outputDirectory: outputRelativePath
        }
      ));
      results.push(createProducerRunResult(producerId, "failed", 0));
      continue;
    }

    let producer: DocumentationProducer | undefined;
    try {
      producer = await loadDocumentationProducer(path.resolve(baseDir, modulePath), producerRef.exportName);
    } catch (error) {
      diagnostics.push(createCliDiagnostic(
        "HIA_CLI_PRODUCER_LOAD_FAILED",
        `Unable to load producer "${producerId}": ${errorMessage(error)}`,
        failureMode === "warn" ? "warning" : "error",
        `producers.${index}.module`,
        {
          producerId,
          module: modulePath
        }
      ));
      results.push(createProducerRunResult(producerId, "failed", 0));
      continue;
    }

    let result: DocumentationProducerResult;
    try {
      result = await runDocumentationProducer(producer, {
        workspaceRoot: path.resolve(baseDir, producerRef.workspaceRoot ?? "."),
        outputDirectory: producerOutputDir,
        inputs: (producerRef.inputs ?? []).map(normalizeProducerInputForRuntime),
        ...(producerRef.options ? { options: producerRef.options } : {}),
        ...(producerRef.profileIds ? { profileIds: producerRef.profileIds } : {})
      });
    } catch (error) {
      diagnostics.push(createCliDiagnostic(
        "HIA_CLI_PRODUCER_RUN_FAILED",
        `Producer "${producerId}" failed during execution: ${errorMessage(error)}`,
        failureMode === "warn" ? "warning" : "error",
        `producers.${index}`,
        {
          producerId
        }
      ));
      results.push(createProducerRunResult(producerId, "failed", 0));
      continue;
    }

    diagnostics.push(...normalizeProducerDiagnostics(result, producerId, index, failureMode === "warn"));
    results.push(createProducerRunResult(producerId, result.status, result.artifacts.length));

    for (const artifact of selectProducerArtifactsForAggregation(result.artifacts)) {
      const runtimeInput = producerArtifactToRuntimeInput(artifact, producerId, producerOutputDir, outputDir, profileRefs);
      if (!runtimeInput) {
        continue;
      }

      runtimeInputs.push(runtimeInput);
      inputRefs.push({
        kind: runtimeInput.input.kind ?? artifact.kind,
        path: runtimeInput.input.path ?? artifact.path,
        ...(runtimeInput.input.profile ? { profile: runtimeInput.input.profile } : {}),
        producerId,
        source: "producer"
      });
    }
  }

  return {
    diagnostics,
    inputRefs,
    runtimeInputs,
    results
  };
}

/**
 * 保留 manifest 中声明的 producer input 扩展字段，供 DotNetDoc 等 producer 消费。
 * Preserves producer input extension fields declared by the manifest for producers such as DotNetDoc.
 */
function normalizeProducerInputForRuntime(input: ProjectManifestProducerInput): DocumentationProducerInput {
  return {
    ...input,
    kind: input.kind ?? "",
    path: input.path ?? ""
  };
}

/**
 * 选择供项目页面渲染的 producer artifact；保留所有 artifact 于 producer result，但避免 extraction 与其规范化 HIA document 重复渲染。
 * Selects producer artifacts for project-page rendering; all artifacts remain in the producer result, while an extraction and its normalized HIA document are not rendered twice.
 */
function selectProducerArtifactsForAggregation(artifacts: DocumentationProducerArtifact[]): DocumentationProducerArtifact[] {
  const hasNormalizedHiaDocument = artifacts.some((artifact) => artifact.kind === "hia-document");

  if (!hasNormalizedHiaDocument) {
    return artifacts;
  }

  return artifacts.filter((artifact) => artifact.kind !== "htmdoc-extraction" && artifact.kind !== "cssdoc-extraction");
}

function createProducerRunResult(
  id: string,
  status: DocumentationProducerResult["status"],
  artifactCount: number
): ProducerRunSummary["results"][number] {
  return {
    id,
    status,
    artifactCount
  };
}

async function loadDocumentationProducer(modulePath: string, exportName?: string): Promise<DocumentationProducer> {
  const moduleExports = await import(pathToFileURL(modulePath).href) as Record<string, unknown>;
  const candidate = exportName ? moduleExports[exportName] : moduleExports.default;

  if (isDocumentationProducer(candidate)) {
    return candidate;
  }

  if (!exportName) {
    const discovered = Object.values(moduleExports).find(isDocumentationProducer);
    if (discovered) {
      return discovered;
    }
  }

  throw new Error(exportName
    ? `Export "${exportName}" is not a documentation producer.`
    : "Module does not export a documentation producer.");
}

function isDocumentationProducer(value: unknown): value is DocumentationProducer {
  return isRecord(value)
    && isRecord(value.descriptor)
    && typeof value.produce === "function";
}

function normalizeProducerDiagnostics(
  result: DocumentationProducerResult,
  producerId: string,
  producerIndex: number,
  downgradeErrors: boolean
): HiaDiagnostic[] {
  return result.diagnostics.map((diagnostic, diagnosticIndex) => createCliDiagnostic(
    diagnostic.code,
    `Producer "${producerId}": ${diagnostic.message}`,
    downgradeErrors && diagnostic.severity === "error" ? "warning" : diagnostic.severity,
    producerDiagnosticTargetPath(diagnostic, `producers.${producerIndex}.diagnostics.${diagnosticIndex}`),
    {
      ...producerDiagnosticData(diagnostic),
      producerId,
      producerStatus: result.status
    }
  ));
}

function producerDiagnosticTargetPath(diagnostic: HiaDiagnostic, fallbackPath: string): string {
  const extended = diagnostic as HiaDiagnostic & { source?: { path?: unknown } };
  return diagnostic.targetPath
    ?? diagnostic.path
    ?? (typeof extended.source?.path === "string" ? extended.source.path : undefined)
    ?? fallbackPath;
}

function producerDiagnosticData(diagnostic: HiaDiagnostic): HiaDiagnosticData | undefined {
  const extended = diagnostic as HiaDiagnostic & { metadata?: unknown; source?: unknown };
  const data = {
    ...(diagnostic.data ?? {}),
    ...(isPlainJsonObject(extended.metadata) ? { metadata: extended.metadata } : {}),
    ...(isPlainJsonObject(extended.source) ? { source: extended.source } : {})
  };
  return Object.keys(data).length > 0 ? data : undefined;
}

function isPlainJsonObject(value: unknown): value is HiaDiagnosticData {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function producerArtifactToRuntimeInput(
  artifact: DocumentationProducerArtifact,
  producerId: string,
  producerOutputDir: string,
  outputDir: string,
  profileRefs: RenderProjectProfileRef[]
): RuntimeProjectInput | undefined {
  const inputKind = projectInputKindFromArtifactKind(artifact.kind);
  if (!inputKind) {
    return undefined;
  }

  const artifactPath = path.resolve(producerOutputDir, artifact.path);
  if (!isPathInside(producerOutputDir, artifactPath)) {
    return undefined;
  }

  const projectRelativePath = toPosix(path.relative(outputDir, artifactPath));
  if (isUnsafeOutputRelativePath(projectRelativePath)) {
    return undefined;
  }

  const domain = domainFromProjectInputKind(inputKind);
  const profile = profileFromArtifactProfileIds(artifact.profileIds, profileRefs);

  return {
    baseDir: outputDir,
    input: {
      kind: inputKind,
      path: projectRelativePath,
      ...(domain ? { domain } : {}),
      ...(profile ? { profile } : {})
    },
    producerId,
    source: "producer"
  };
}

/**
 * 将既有 documentation-producer-result 展开成 project aggregation runtime inputs。
 * Expands an existing documentation-producer-result into project aggregation runtime inputs.
 */
function producerResultToRuntimeInputs(
  result: DocumentationProducerResult,
  input: ProjectManifestInput,
  resultPath: string,
  profileRefs: RenderProjectProfileRef[]
): RuntimeProjectInput[] {
  if (input.artifactPolicy === "relations-only") {
    return [];
  }

  const resultBaseDir = path.dirname(resultPath);
  return selectProducerArtifactsForAggregation(result.artifacts)
    .map((artifact) => producerResultArtifactToRuntimeInput(artifact, result, input, resultBaseDir, profileRefs))
    .filter((runtimeInput): runtimeInput is RuntimeProjectInput => Boolean(runtimeInput));
}

function producerResultArtifactToRuntimeInput(
  artifact: DocumentationProducerArtifact,
  result: DocumentationProducerResult,
  input: ProjectManifestInput,
  resultBaseDir: string,
  profileRefs: RenderProjectProfileRef[]
): RuntimeProjectInput | undefined {
  const inputKind = projectInputKindFromArtifactKind(artifact.kind);
  if (!inputKind) {
    return undefined;
  }

  const artifactPath = normalizeOutputRelativePath(artifact.path);
  if (isUnsafeOutputRelativePath(artifactPath)) {
    return undefined;
  }

  const domain = input.domain ?? domainFromProjectInputKind(inputKind);
  const profile = input.profile ?? profileFromArtifactProfileIds(artifact.profileIds, profileRefs);

  return {
    baseDir: resultBaseDir,
    input: {
      kind: inputKind,
      path: artifactPath,
      ...(domain ? { domain } : {}),
      ...(profile ? { profile } : {}),
      ...(input.identityScope ? { identityScope: input.identityScope } : {}),
      ...(input.semanticPath ? { semanticPath: input.semanticPath } : {})
    },
    producerId: result.producer.id,
    source: "producer-result"
  };
}

function projectInputKindFromArtifactKind(kind: string): ProjectManifestInput["kind"] | undefined {
  if (kind === "hia-document" || kind === "jsdoc-integration" || kind === "htmdoc-extraction" || kind === "cssdoc-extraction" || kind === "doc-source-map") {
    return kind;
  }

  return undefined;
}

function domainFromProjectInputKind(kind: string): ProjectManifestInput["domain"] | undefined {
  if (kind === "jsdoc-integration") {
    return "js";
  }

  if (kind === "cssdoc-extraction") {
    return "css";
  }

  if (kind === "htmdoc-extraction") {
    return "html";
  }

  return undefined;
}

function profileFromArtifactProfileIds(profileIds: string[] | undefined, profileRefs: RenderProjectProfileRef[]): RenderProjectProfileRef | undefined {
  const profileId = profileIds?.find((candidate) => profileRefs.some((profile) => profile.profileId === candidate));
  return profileId ? profileRefs.find((profile) => profile.profileId === profileId) : undefined;
}

function applyDotNetSourceRelations(entries: RenderProjectEntry[], artifacts: DotNetSourceRelationArtifact[], diagnostics: HiaDiagnostic[]): RenderProjectEntry[] {
  if (artifacts.length === 0) {
    return entries;
  }
  const relationsBySymbolId = new Map<string, IndexedDotNetSourceRelation>();
  for (const artifact of artifacts) {
    for (const item of artifact.relations ?? []) {
      if (!isRecord(item)) {
        continue;
      }
      const hiaSymbol = isRecord(item.hiaSymbol) ? item.hiaSymbol : {};
      const symbolId = stringValue(hiaSymbol.id) ?? stringValue(item.memberId);
      const declaration = isRecord(item.declaration) ? item.declaration : undefined;
      if (symbolId && declaration) {
        const key = JSON.stringify([artifact.identityScope ?? null, symbolId]);
        const current = relationsBySymbolId.get(key);
        // <lang><zh-CN>保留既有精度优先级；新作用域内同优先级的相异声明不得依输入顺序决定来源。</zh-CN><en>Retain existing precision preference; differing equally preferred scoped declarations must not choose origins by input order.</en></lang>
        if (artifact.identityScope && current && compareDotNetSourceRelationPreference(item, current.relation) === 0
          && !isDeepStrictEqual(item.declaration, current.relation.declaration)) {
          diagnostics.push(createCliDiagnostic("HIA_CLI_PROJECT_SOURCE_RELATION_AMBIGUOUS", "Scoped source relations disagree on equally preferred declarations.", "error", "project.inputs"));
        }
        if (!current || compareDotNetSourceRelationPreference(item, current.relation) < 0) {
          relationsBySymbolId.set(key, { artifact, relation: item });
        }
      }
    }
  }

  return entries.map((entry) => {
    // <lang><zh-CN>新作用域中的.NET语义关系只接入.NET视图，原未限定投影沿用旧兼容行为。</zh-CN><en>Scoped .NET semantic relations apply only to the .NET view; unscoped projections retain legacy compatibility.</en></lang>
    if (entry.identityScope && entry.view !== "dotnet") return entry;
    const indexedRelation = entry.symbolId ? relationsBySymbolId.get(JSON.stringify([entry.identityScope ?? null, entry.symbolId])) : undefined;
    const relation = indexedRelation?.relation;
    const declaration = isRecord(relation?.declaration) ? relation.declaration : undefined;
    const declarationPath = stringValue(declaration?.path);
    if (!declarationPath) {
      return entry;
    }

    const declarationRange = isRecord(declaration?.range) ? normalizeProjectRange(declaration.range) : undefined;
    const declarationLanguage = stringValue(declaration?.language);
    const declarationRangeSource = stringValue(declaration?.rangeSource);
    const declarationConfidence = stringValue(declaration?.confidence);
    const declarationSemantic = isRecord(declaration?.semantic) ? declaration.semantic : undefined;
    const declarationHierarchy = createProjectEntryHierarchyFromDotNetSemantic(declarationSemantic);
    const mergedHierarchy = mergeProjectEntryHierarchy(entry.hierarchy, declarationHierarchy);
    const sourceUsability = indexedRelation
      ? createProjectSourceUsabilityFromDotNetRelation(indexedRelation, entry.symbolId)
      : undefined;

    return {
      ...entry,
      source: {
        path: declarationPath,
        ...(declarationLanguage ? { language: declarationLanguage } : {}),
        ...(declarationRange ? { range: declarationRange } : {}),
        ...(declarationRangeSource ? { rangeSource: declarationRangeSource } : {}),
        ...(declarationConfidence ? { confidence: declarationConfidence } : {})
      },
      ...(sourceUsability ? { sourceUsability } : {}),
      ...(mergedHierarchy ? { hierarchy: mergedHierarchy } : {})
    };
  });
}

/**
 * @lang zh-CN 将 DotNetDoc relation 的 allowlist metadata 投影为 renderer-neutral source usability，且不复制 source body。
 * @lang en Projects allowlisted DotNetDoc relation metadata into renderer-neutral source usability without copying source bodies.
 */
function createProjectSourceUsabilityFromDotNetRelation(
  indexed: IndexedDotNetSourceRelation,
  symbolId: string | undefined
): RenderProjectSourceUsabilityRef {
  const relation = indexed.relation;
  const artifact = indexed.artifact;
  const relationProvenance = isRecord(relation.provenance) ? relation.provenance : {};
  const artifactProducer = isRecord(artifact.producer) ? artifact.producer : {};
  const projectIdentity = isRecord(relation.projectIdentity) ? relation.projectIdentity : undefined;
  const projectId = stringValue(projectIdentity?.id);
  const projectPath = stringValue(projectIdentity?.path);
  const projectPolicy = stringValue(projectIdentity?.policy);
  const relationId = stringValue(relation.id) ?? `dotnetdoc:source-relation:${symbolId ?? "entry"}`;

  return {
    relationId,
    resolution: stringValue(relation.resolution) ?? "resolved",
    confidence: stringValue(relation.confidence) ?? "low",
    provenance: {
      producer: stringValue(relationProvenance.producer) ?? stringValue(artifactProducer.name) ?? "@hia-doc/dotnetdoc-runner",
      activity: stringValue(relationProvenance.activity) ?? stringValue(relation.relation) ?? "xml-doc-to-csharp-source",
      contract: stringValue(relationProvenance.contract) ?? stringValue(artifact.contract) ?? "dotnetdoc-source-relation",
      contractVersion: stringValue(relationProvenance.contractVersion) ?? stringValue(artifact.contractVersion) ?? "0.1.0-draft"
    },
    ...(projectId && projectPath && projectPolicy
      ? { projectIdentity: { id: projectId, path: projectPath, policy: projectPolicy } }
      : {}),
    privacy: {
      sourcesContentPolicy: "none",
      sourcePreviewPolicy: "none",
      embedsSourcesContent: false
    }
  };
}

/**
 * 在 partial type 的多个合法声明中优先人工维护的声明，避免节点卡片默认跳到 designer/generated 文件。
 * Prefer a human-maintained declaration among partial-type locations so entry cards do not default to designer/generated files.
 */
function compareDotNetSourceRelationPreference(
  left: Record<string, unknown>,
  right: Record<string, unknown>
): number {
  const leftKey = dotNetSourceRelationPreferenceKey(left);
  const rightKey = dotNetSourceRelationPreferenceKey(right);
  return leftKey[0] - rightKey[0]
    || leftKey[1] - rightKey[1]
    || leftKey[2] - rightKey[2]
    || leftKey[3].localeCompare(rightKey[3])
    || leftKey[4] - rightKey[4];
}

function dotNetSourceRelationPreferenceKey(relation: Record<string, unknown>): [number, number, number, string, number] {
  const declaration = isRecord(relation.declaration) ? relation.declaration : {};
  const match = isRecord(relation.match) ? relation.match : {};
  const range = isRecord(declaration.range) ? declaration.range : {};
  const start = isRecord(range.start) ? range.start : {};
  const sourcePath = stringValue(declaration.path) ?? "";
  const normalizedPath = sourcePath.replaceAll("\\", "/").toLowerCase();
  const generatedRank = /(?:^|\/)(?:obj|generated)(?:\/|$)|\.(?:designer|generated|g|g\.i)\.cs$/u.test(normalizedPath)
    ? 1
    : 0;
  const matchMode = stringValue(match.mode);
  const matchRank = matchMode === "documentation-id"
    ? 0
    : matchMode === "normalized-signature-fallback"
      ? 1
      : 2;
  const confidence = stringValue(declaration.confidence) ?? stringValue(relation.confidence);
  const confidenceRank = confidence === "high" ? 0 : confidence === "medium" ? 1 : 2;
  const line = typeof start.line === "number" ? start.line : Number.MAX_SAFE_INTEGER;
  return [generatedRank, matchRank, confidenceRank, normalizedPath, line];
}

/**
 * 将 DotNetDoc/Roslyn 的语义结果投影为 renderer 中立层级，不让 HTML renderer 猜测 C# 语义。
 * Projects DotNetDoc/Roslyn semantic output into renderer-neutral hierarchy data so the HTML renderer does not infer C# semantics.
 */
function createProjectEntryHierarchyFromDotNetSemantic(
  semantic: Record<string, unknown> | undefined
): RenderProjectEntry["hierarchy"] | undefined {
  if (!semantic) {
    return undefined;
  }

  const hierarchy: NonNullable<RenderProjectEntry["hierarchy"]> = {};
  const assembly = stringValue(semantic.containingAssembly);
  const namespace = stringValue(semantic.containingNamespace);
  const containingType = stringValue(semantic.containingType);
  const symbolDocumentationId = stringValue(semantic.documentationCommentId);
  const displayName = stringValue(semantic.displayName);
  const parentSymbolId = stringValue(semantic.parentDocumentationCommentId);
  const baseTypeIds = stringArrayValue(semantic.baseTypeIds);
  const interfaceIds = stringArrayValue(semantic.interfaceIds);

  if (assembly) hierarchy.assembly = assembly;
  if (namespace) hierarchy.namespace = namespace;
  if (containingType) hierarchy.containingType = containingType;
  if (symbolDocumentationId) hierarchy.symbolDocumentationId = symbolDocumentationId;
  if (displayName) hierarchy.displayName = displayName;
  if (parentSymbolId) hierarchy.parentSymbolId = parentSymbolId;
  if (baseTypeIds.length > 0) hierarchy.baseTypeIds = baseTypeIds;
  if (interfaceIds.length > 0) hierarchy.interfaceIds = interfaceIds;

  return Object.keys(hierarchy).length > 0 ? hierarchy : undefined;
}

function mergeProjectEntryHierarchy(
  current: RenderProjectEntry["hierarchy"],
  incoming: RenderProjectEntry["hierarchy"]
): RenderProjectEntry["hierarchy"] {
  if (!current) {
    return incoming;
  }
  if (!incoming) {
    return current;
  }
  return {
    ...current,
    ...incoming
  };
}

/**
 * @lang zh-CN 从 DotNetDoc 的现有领域元数据选出阅读字段；来源状态不授予源码读取权限。
 * @lang en Selects reading facts from existing DotNetDoc metadata; resolution status grants no source-read permission.
 */
function readDotNetProjectReading(metadata: Record<string, unknown> | undefined): RenderProjectEntry["dotnetReading"] {
  if (!metadata) return undefined;
  // <lang><zh-CN>摘要提供方取生产器已判定的最终成员身份，不从当前注释猜测。</zh-CN><en>Use the producer's final summary provider, without guessing from current prose.</en></lang>
  const inheritance = isRecord(metadata.summaryInheritance) ? metadata.summaryInheritance : undefined;
  const assembly = stringValue(inheritance?.assemblyName);
  const documentationId = stringValue(inheritance?.memberName);
  const summaryOrigin = assembly && documentationId ? { assembly, documentationId } : undefined;
  // <lang><zh-CN>只投影静态可路由端点的展示事实，省略框架的授权和响应推断。</zh-CN><en>Project only display facts for statically routable endpoints, omitting framework authorization and response hypotheses.</en></lang>
  const endpoint = isRecord(metadata.aspnetEndpoint) ? metadata.aspnetEndpoint : undefined;
  const route = isRecord(endpoint?.route) ? stringValue(endpoint.route.template) : undefined;
  const methods = stringArrayValue(endpoint?.httpMethods).filter(method => /^[A-Z][A-Z0-9-]*$/u.test(method));
  const framework = stringValue(endpoint?.framework);
  const handlerKind = isRecord(endpoint?.handler) ? stringValue(endpoint.handler.kind) : undefined;
  const endpointReading = endpoint?.routable === true && route?.startsWith("/") && methods.length && framework && handlerKind
    ? { route, methods, framework, handlerKind }
    : undefined;
  const location = isRecord(metadata.sourceLocationResolution) ? metadata.sourceLocationResolution : undefined;
  const unlocatedSource = location?.status === "missing" || location?.status === "ambiguous";
  return summaryOrigin || endpointReading || unlocatedSource
    ? { ...(summaryOrigin ? { summaryOrigin } : {}), ...(endpointReading ? { endpoint: endpointReading } : {}), ...(unlocatedSource ? { unlocatedSource: true } : {}) }
    : undefined;
}

/**
 * @lang zh-CN 将已知端点缺口转换为固定文案与可公开相对位置；不生成来源链接。
 * @lang en Converts known endpoint coverage gaps to fixed copy and public relative locations; never creates source links.
 */
function readDotNetRouteCoverage(document: HiaDocument): HiaDiagnostic[] {
  return (document.diagnostics ?? []).flatMap(diagnostic => {
    if (diagnostic.code !== "DOTNETDOC_ASPNET_MINIMAL_ROUTE_UNRESOLVED") return [];
    // <lang><zh-CN>旧工件在原生 source/range 携带位置，通用诊断也允许 targetPath。</zh-CN><en>Native artifacts carry source/range, while generic diagnostics can carry targetPath.</en></lang>
    const raw = diagnostic as HiaDiagnostic & { source?: unknown; range?: unknown };
    const file = isRecord(raw.source) ? stringValue(raw.source.path) : raw.targetPath;
    const relative = file ? toPosix(file) : undefined;
    const sourcePath = relative && !relative.startsWith("/") && !/[:\u0000-\u001f]/u.test(relative)
      && !relative.split("/").some(segment => segment === "..") ? relative : undefined;
    const line = isRecord(raw.range) && isRecord(raw.range.start) ? raw.range.start.line : undefined;
    return [createHiaDiagnostic(diagnostic.code, "Minimal API route could not be resolved statically.", "warning", {
      ...(sourcePath ? { targetPath: sourcePath } : {}),
      ...(sourcePath && typeof line === "number" && Number.isSafeInteger(line) && line > 0 ? { data: { line } } : {})
    })];
  });
}

function stringArrayValue(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.length > 0)
    : [];
}

async function readProjectJson(inputPath: string, input: ProjectManifestInput, io: CliIo): Promise<unknown | undefined> {
  try {
    return JSON.parse(await readFile(inputPath, "utf8")) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    reportDiagnostics([
      createCliDiagnostic(
        "HIA_CLI_PROJECT_INPUT_READ_FAILED",
        `${input.path} - ${message}`,
        "error",
        input.path,
        {
          inputKind: input.kind,
          inputPath: input.path
        }
      )
    ], io);
    return undefined;
  }
}

/**
 * @lang zh-CN 将已验证core符号投影为项目条目，保留所属工件声明的裸摘要语言，不生成翻译或修改输入。
 * @lang en Projects validated core symbols into project entries, preserving artifact-declared bare-summary language without generating translations or mutating input.
 */
function hiaSymbolToProjectEntry(
  symbol: HiaSymbol,
  document: HiaDocument,
  input: ProjectManifestInput,
  index: number,
  diagnostics: HiaDiagnostic[],
  fallbackView?: RenderProjectView,
  documentKey?: string
): RenderProjectEntry {
  const sourceRef = createProjectSourceFromHiaSymbol(symbol).source;
  const python = readPythonProjectReading(symbol, documentKey);
  const java = readJavaDocProjectReading(symbol, document, index);
  // <lang><zh-CN>只有注释起点的 Java 工件最多能公开这一行。仅文件信息保存在阅读投影。</zh-CN><en>Java artifacts with only a comment start can publish at most that line. File-only facts stay in the reading projection.</en></lang>
  if (java && sourceRef?.range && !sourceRef.range.end) {
    sourceRef.range = { ...sourceRef.range, end: sourceRef.range.start };
  }
  const dotnetdoc = isRecord(symbol.metadata?.dotnetdoc) ? symbol.metadata.dotnetdoc : undefined;
  const semantic = isRecord(dotnetdoc?.semantic) ? dotnetdoc.semantic : undefined;
  const semanticHierarchy = createProjectEntryHierarchyFromDotNetSemantic(semantic);
  const hierarchy = mergeProjectEntryHierarchy(
    symbol.parentId ? { parentSymbolId: symbol.parentId } : undefined,
    semanticHierarchy
  );
  const sourceCommentProjection = readHiaSymbolSourceCommentProjection(symbol, document, diagnostics);
  const view = resolveProjectEntryView(symbol.kind, input.kind, input.domain, fallbackView);
  const dotnetReading = view === "dotnet" ? readDotNetProjectReading(dotnetdoc) : undefined;
  // <lang><zh-CN>空字段且disabled的既有模型只携带文档来源语言；显式符号模型优先并原样保留。</zh-CN><en>An existing disabled model with empty fields carries only document source language; explicit symbol models take precedence unchanged.</en></lang>
  const i18n = symbol.i18n ?? (symbol.summary ? {
    enabled: false,
    model: HIA_TEXT_I18N_MODEL,
    modelVersion: HIA_TEXT_I18N_MODEL_VERSION,
    defaultLocale: document.defaultLocale,
    locales: document.locales,
    fields: {}
  } : undefined);

  return {
    id: createProjectEntryId(input.kind ?? "hia-document", symbol.id || symbol.name, index),
    name: java?.displayName ?? (symbol.name || symbol.id),
    kind: symbol.kind,
    symbolId: symbol.id,
    ...(input.identityScope ? { identityScope: input.identityScope } : {}),
    view,
    ...(dotnetReading ? { dotnetReading } : {}),
    ...(java ? { javaReading: java.reading } : {}),
    ...(python ? { pythonReading: python } : {}),
    ...(symbol.summary ? { summary: symbol.summary } : {}),
    ...(symbol.signature ? { signature: symbol.signature } : {}),
    ...(i18n ? { i18n } : {}),
    ...(input.profile ? { profile: input.profile } : {}),
    input: {
      kind: input.kind ?? "hia-document",
      path: input.path ?? "",
      ...(document.schemaVersion ? { contract: "hia-core-document", contractVersion: document.schemaVersion } : {})
    },
    ...(sourceRef ? { source: sourceRef } : {}),
    ...(sourceCommentProjection ? { sourceCommentProjection } : {}),
    ...(hierarchy ? { hierarchy } : {}),
    ...(input.semanticPath ? { semanticPath: input.semanticPath } : {})
  };
}

/**
 * @lang zh-CN 为文档内绑定生成不含可公开路径文本的临时身份。
 * @lang en Hash the runtime document path for private same-document joins.
 */
function pythonDocumentKey(file: string): string {
  return createHash("sha256").update(path.resolve(file)).digest("hex");
}

/**
 * @lang zh-CN 从现行 PythonDoc 工件取显式名称与转导出目标。
 * @lang en Read explicit names and export targets from existing PythonDoc artifacts.
 */
function readPythonProjectReading(symbol: HiaSymbol, documentKey: string | undefined): RenderProjectEntry["pythonReading"] {
  if (symbol.metadata?.language !== "python" || !symbol.kind.startsWith("python-")) return undefined;
  const qualifiedName = stringValue(symbol.metadata.qualifiedName) ?? stringValue(symbol.longname) ?? symbol.name;
  const target = symbol.kind === "python-re-export" ? stringValue(symbol.metadata.canonicalSymbolId) : undefined;
  return { qualifiedName, ...(documentKey ? { documentKey } : {}), ...(target ? { targetSymbolId: target } : {}) };
}

/**
 * @lang zh-CN 从既有 JavaDoc 元数据选择阅读事实。该投影不推断符号归属，也不授予源码读取。
 * @lang en Selects reading facts from JavaDoc metadata without inferring ownership or authorizing source reads.
 */
function readJavaDocProjectReading(symbol: HiaSymbol, document: HiaDocument, index: number): {
  displayName?: string;
  reading: NonNullable<RenderProjectEntry["javaReading"]>;
} | undefined {
  if (!symbol.kind.startsWith("java-")) return undefined;
  const java = isRecord(symbol.metadata?.javadoc) ? symbol.metadata.javadoc : undefined;
  const declaration = isRecord(java?.reading) ? java.reading : undefined;
  const displayName = stringValue(declaration?.displayName);
  const origin = stringValue(java?.summaryInheritedFrom);
  const referenceIds = [...new Set((Array.isArray(java?.references) ? java.references : [])
    .flatMap((ref: unknown) => isRecord(ref) && ["link", "linkplain", "see"].includes(String(ref.tag))
      ? [stringValue(ref.targetSymbolId)].filter((id): id is string => Boolean(id)) : []))];
  const typeRelations = (Array.isArray(declaration?.typeRelations) ? declaration.typeRelations : []).flatMap((relation: unknown) => {
    if (!isRecord(relation) || (relation.kind !== "base" && relation.kind !== "interface")) return [];
    const label = stringValue(relation.label);
    const target = stringValue(relation.targetSymbolId);
    return label ? [{ kind: relation.kind, label, ...(target ? { targetSymbolId: target } : {}) } as const] : [];
  });
  // <lang><zh-CN>仅文件位置经过相对路径校验，且绝不传给读取源码的 source 字段。</zh-CN><en>Validate file-only paths and keep them out of the source-reading field.</en></lang>
  const file = isRecord(symbol.metadata?.sourceFile) ? stringValue(symbol.metadata.sourceFile.relativePath) : undefined;
  const safeFile = file?.endsWith(".java") && !/^[A-Za-z][A-Za-z0-9+.-]*:|^[/\\]|[\\\u0000-\u001f]/u.test(file)
    && file.split("/").every(part => Boolean(part) && part !== ".." && part !== ".") ? file : undefined;
  const sourceLabel = stringValue(declaration?.declaration);
  // <lang><zh-CN>只保留当前条目的诊断代码和数值位置，避免把诊断数据中的内容转入公开页面。</zh-CN><en>Keep only code and numeric position on the current entry, without copying diagnostic payloads into public pages.</en></lang>
  const diagnosticStart = `symbols.${index}`;
  const readingDiagnostics = (document.diagnostics ?? []).filter(item =>
    item.targetPath === diagnosticStart && (item.code.startsWith("JAVADOC_REFERENCE_") || item.code.startsWith("JAVADOC_INHERIT_"))
  ).map(item => {
    const line = item.data?.line;
    const column = item.data?.column;
    return {
      code: item.code,
      ...(typeof line === "number" && Number.isSafeInteger(line) && line > 0 ? { line } : {}),
      ...(typeof column === "number" && Number.isSafeInteger(column) && column > 0 ? { column } : {})
    };
  });
  return {
    ...(displayName ? { displayName } : {}),
    reading: {
      ...(declaration?.unnamedModule === true && symbol.kind === "java-module" ? { unnamedModule: true } : {}),
      ...(origin ? { summaryOrigin: origin } : {}),
      ...(referenceIds.length ? { referenceIds } : {}),
      ...(typeRelations.length ? { typeRelations } : {}),
      ...(safeFile ? { sourceFile: safeFile } : {}),
      ...(sourceLabel ? { declaration: sourceLabel } : {}),
      ...(readingDiagnostics.length ? { diagnostics: readingDiagnostics } : {})
    }
  };
}

/**
 * @lang zh-CN 只消费 HIA symbol metadata 中已生成的中性 projection；本函数不读取源码、sidecar path 或 parser AST。
 *
 * @lang en Consumes only a prebuilt neutral projection from HIA symbol metadata; it reads no source, sidecar path, or parser AST.
 */
function readHiaSymbolSourceCommentProjection(
  symbol: HiaSymbol,
  document: HiaDocument,
  diagnostics: HiaDiagnostic[]
): DocumentationSourceCommentProjection | undefined {
  const value = symbol.metadata?.sourceCommentProjection;
  if (value === undefined) return undefined;
  const validationDiagnostics = validateDocumentationSourceCommentProjection(value);
  if (validationDiagnostics.length > 0) {
    diagnostics.push(...validationDiagnostics.map((diagnostic) => createCliDiagnostic(
      diagnostic.code,
      diagnostic.message,
      "error",
      `symbols.${symbol.id}.metadata.sourceCommentProjection`
    )));
    return undefined;
  }
  const projection = value as DocumentationSourceCommentProjection;
  if (projection.source.documentId !== document.id || projection.source.symbolId !== symbol.id) {
    diagnostics.push(createCliDiagnostic(
      "HIA_CLI_SOURCE_COMMENT_IDENTITY_MISMATCH",
      "Source-comment projection documentId and symbolId must match the containing HIA symbol.",
      "error",
      `symbols.${symbol.id}.metadata.sourceCommentProjection.source`
    ));
    return undefined;
  }
  return structuredClone(projection);
}

function extractionArtifactToProjectEntries(artifact: unknown, input: ProjectManifestInput): RenderProjectEntry[] {
  if (!isRecord(artifact) || !Array.isArray(artifact.symbols)) {
    return [];
  }

  return artifact.symbols
    .filter(isRecord)
    .map((symbol, index) => {
      const kind = stringValue(symbol.kind) ?? "symbol";
      const symbolId = stringValue(symbol.id);
      const name = stringValue(symbol.name) ?? stringValue(symbol.id) ?? `${input.kind}-${index + 1}`;
      const artifactSource = isRecord(artifact.source) ? artifact.source : {};
      const symbolSource = isRecord(symbol.source) ? symbol.source : artifactSource;
      const profile = input.profile ?? profileFromArtifact(artifact);

      const summary = stringValue(symbol.summary);
      const sourceRange = isRecord(symbolSource.range) ? normalizeProjectRange(symbolSource.range) : undefined;
      const sourceLanguage = stringValue(symbolSource.language);
      const sourceRangeSource = stringValue(symbolSource.rangeSource);
      const sourceConfidence = stringValue(symbolSource.confidence);
      const sourcePreview = createProjectSourcePreviewFromRecord(symbolSource);
      const artifactId = stringValue(artifact.id);
      const contract = stringValue(artifact.contract);
      const contractVersion = stringValue(artifact.contractVersion);

      return {
        id: createProjectEntryId(input.kind ?? "extraction", stringValue(symbol.id) ?? name, index),
        name,
        kind,
        ...(symbolId ? { symbolId } : {}),
        view: resolveProjectEntryView(kind, input.kind, input.domain),
        ...(summary ? { summary } : {}),
        ...(profile ? { profile } : {}),
        input: {
          kind: input.kind ?? "extraction",
          path: input.path ?? "",
          ...(artifactId ? { artifactId } : {}),
          ...(contract ? { contract } : {}),
          ...(contractVersion ? { contractVersion } : {})
        },
        source: {
          path: stringValue(symbolSource.path) ?? stringValue(artifactSource.path) ?? input.path ?? "",
          ...(sourceLanguage ? { language: sourceLanguage } : {}),
          ...(sourceRange ? { range: sourceRange } : {}),
          ...(sourceRangeSource ? { rangeSource: sourceRangeSource } : {}),
          ...(sourceConfidence ? { confidence: sourceConfidence } : {}),
          ...(sourcePreview ? { preview: sourcePreview } : {})
        },
        ...(input.semanticPath ? { semanticPath: input.semanticPath } : {})
      };
    });
}

function docSourceMapToRef(index: DocSourceMapIndex, input: ProjectManifestInput): RenderProjectDocSourceMapRef {
  return {
    path: input.path ?? "",
    ...(input.identityScope ? { identityScope: input.identityScope } : {}),
    ...(index.contractVersion ? { contractVersion: index.contractVersion } : {}),
    ...(index.entries[0]?.artifactLinks[0]?.path ? { entryArtifact: index.entries[0].artifactLinks[0].path } : {}),
    artifactCount: index.artifactCount,
    entryCount: index.entryCount,
    linkedEntryCount: index.linkedEntryCount,
    sourceCount: index.sourceCount,
    ...(index.sourceMaps.length > 0 ? {
      sourceMaps: index.sourceMaps.map((sourceMap) => ({
        id: sourceMap.id,
        ...(sourceMap.kind ? { kind: sourceMap.kind } : {}),
        ...(sourceMap.language ? { language: sourceMap.language } : {}),
        ...(sourceMap.path ? { path: sourceMap.path } : {})
      }))
    } : {}),
    sourceMapCount: index.sourceMapCount,
    sourcesContentPolicy: index.sourcesContentPolicy,
    status: index.status,
    unresolvedEntryCount: index.unresolvedEntryCount
  };
}

function linkProjectEntriesWithDocSourceMaps(
  entries: RenderProjectEntry[],
  docSourceMaps: IndexedProjectDocSourceMap[],
  diagnostics: HiaDiagnostic[]
): RenderProjectEntry[] {
  if (docSourceMaps.length === 0) {
    return entries;
  }

  const docMapEntriesBySymbolId = new Map<string, Array<{
    entry: DocSourceMapIndexedEntry;
    sourceMap: IndexedProjectDocSourceMap;
  }>>();

  for (const sourceMap of docSourceMaps) {
    for (const entry of sourceMap.index.entries) {
      if (!entry.symbolId) {
        continue;
      }

      const bucket = docMapEntriesBySymbolId.get(entry.symbolId) ?? [];
      bucket.push({ entry, sourceMap });
      docMapEntriesBySymbolId.set(entry.symbolId, bucket);
    }
  }

  return entries.map((entry) => {
    // <lang><zh-CN>输入显式声明领域时同时核视图，未声明领域的地图由同作用域原生身份匹配。</zh-CN><en>Also check the view when an input declares a domain; domain-neutral maps match native IDs within their scope.</en></lang>
    const matches = entry.symbolId ? (docMapEntriesBySymbolId.get(entry.symbolId) ?? []).filter((match) =>
      match.sourceMap.input.input.identityScope === entry.identityScope
      && (!entry.identityScope || resolveProjectEntryView(
        entry.kind, undefined, match.sourceMap.input.input.domain, entry.view
      ) === entry.view)
    ) : [];
    // <lang><zh-CN>未限定 Python 来源必须引用当前文档的实际产物；同名地图不能借用文件。</zh-CN><en>An unscoped Python map must reference the actual document artifact, never another same-named file.</en></lang>
    const ownedMatches = entry.pythonReading?.documentKey ? matches.filter(({ entry: mapped, sourceMap }) =>
      mapped.artifactLinks.some(link => link.path && link.selector === entry.symbolId
        && pythonDocumentKey(path.resolve(path.dirname(path.resolve(sourceMap.input.baseDir, sourceMap.input.input.path ?? "")), link.path))
          === entry.pythonReading!.documentKey)
    ) : matches;
    const firstMatch = ownedMatches[0];

    if (!firstMatch) {
      return entry;
    }

    // <lang><zh-CN>同作用域/原生ID存在多个视图时，中性地图没有足够证据挑选目标视图。</zh-CN><en>A neutral map cannot choose a target when one scope/native ID occurs in multiple views.</en></lang>
    const crossesViews = entry.identityScope && ownedMatches.some((match) => !match.sourceMap.input.input.domain || match.sourceMap.input.input.domain === "other")
      && entries.some((candidate) => candidate.identityScope === entry.identityScope && candidate.symbolId === entry.symbolId && candidate.view !== entry.view);
    if (crossesViews) {
      diagnostics.push(createCliDiagnostic("HIA_CLI_PROJECT_SOURCE_MAP_AMBIGUOUS", "Scoped maps require an explicit domain for symbols present in multiple views.", "error", "project.inputs"));
      return entry;
    }

    // <lang><zh-CN>新作用域必须给出同一份来源及产物证据；旧地图保留原优先规则。</zh-CN><en>Scoped matches must agree on source and artifact evidence; legacy maps retain their original precedence.</en></lang>
    if ((entry.identityScope || entry.pythonReading) && ownedMatches.some((match) => !isDeepStrictEqual(
      [match.entry.sourceLinks, match.entry.artifactLinks],
      [firstMatch.entry.sourceLinks, firstMatch.entry.artifactLinks]
    ))) {
      diagnostics.push(createCliDiagnostic("HIA_CLI_PROJECT_SOURCE_MAP_AMBIGUOUS", "Scoped symbol maps disagree on declaration or artifact coordinates.", "error", "project.inputs"));
      return entry;
    }

    const sourceLink = firstMatch.entry.sourceLinks[0];
    const artifactLink = firstMatch.entry.artifactLinks[0];
    const points = entry.pythonReading && firstMatch.sourceMap.index.status === "available"
      && firstMatch.sourceMap.index.contractVersion === "1.1.0" ? readPythonMapPoints(firstMatch.entry) : [];

    return {
      ...entry,
      ...(entry.pythonReading && points.length ? { pythonReading: { ...entry.pythonReading, points } } : {}),
      docSourceMap: {
        path: firstMatch.sourceMap.input.input.path ?? "",
        entryId: firstMatch.entry.id,
        ...(sourceLink?.path ? { sourcePath: sourceLink.path } : {}),
        ...(sourceLink?.range ? { sourceRange: sourceLink.range } : {}),
        ...(sourceLink?.rangeSource ? { sourceRangeSource: sourceLink.rangeSource } : {}),
        ...(sourceLink?.confidence ? { sourceConfidence: sourceLink.confidence } : {}),
        ...(artifactLink?.path ? { artifactPath: artifactLink.path } : {}),
        ...(artifactLink?.selector ? { artifactSelector: artifactLink.selector } : {}),
        ...(artifactLink?.confidence ? { artifactConfidence: artifactLink.confidence } : {}),
        ...(firstMatch.entry.diagnostics.length > 0 ? { diagnostics: firstMatch.entry.diagnostics } : {})
      }
    };
  });
}

function profileFromArtifact(artifact: Record<string, unknown>): RenderProjectProfileRef | undefined {
  const profile = isRecord(artifact.profile) ? artifact.profile : undefined;
  const profileId = stringValue(profile?.profileId) ?? stringValue(profile?.name);

  if (!profileId) {
    return undefined;
  }

  const profileVersion = stringValue(profile?.profileVersion) ?? stringValue(profile?.version);

  return {
    profileId,
    ...(profileVersion ? { profileVersion } : {})
  };
}

/**
 * @lang zh-CN 只投影 PythonDoc 精确地图中有明确角色及安全路径的已知点。
 * @lang en Project only explicit PythonDoc source roles and safe locators from the precise map.
 */
function readPythonMapPoints(mapped: DocSourceMapIndexedEntry): NonNullable<NonNullable<RenderProjectEntry["pythonReading"]>["points"]> {
  const roles = {
    "python-ast-re-export": "re-export", "python-ast-declaration": "definition",
    "python-ast-docstring": "docstring", "python-ast-decorator": "decorator"
  } as const;
  const points = new Map<string, NonNullable<NonNullable<RenderProjectEntry["pythonReading"]>["points"]>[number]>();
  for (const link of mapped.sourceLinks) {
    const detail = link.rangeSourceDetail;
    const start = link.range?.start;
    const file = link.path;
    if (!detail || !Object.hasOwn(roles, detail) || !file?.endsWith(".py")
      || /[:\\\u0000-\u001f]/u.test(file) || file.split("/").some(part => !part || part === "." || part === "..")
      || link.language !== "python" || link.rangeSource !== "parser" || link.confidence !== "high"
      || link.rangeConvention?.columnUnit !== "unicode-code-point" || link.rangeConvention.endBoundary !== "exclusive"
      || !start?.column || !Number.isSafeInteger(start.line) || start.line < 1 || !Number.isSafeInteger(start.column) || start.column < 1) continue;
    const role = roles[detail as keyof typeof roles];
    points.set(JSON.stringify([role, file, start.line, start.column]), { role, path: file, line: start.line, column: start.column });
  }
  return [...points.values()].sort((left, right) => Number(right.role === "re-export") - Number(left.role === "re-export"));
}

/**
 * @lang zh-CN 投影代码定义，隔离旧.NET工件的XML文档出处；保留真实定义的包含末行范围。
 * @lang en Projects code definitions while isolating XML documentation origins in legacy .NET artifacts and retaining inclusive declaration end lines.
 * @param symbol <lang><zh-CN>已加载的HIA符号；不修改原工件。</zh-CN><en>Loaded HIA symbol; the original artifact is unchanged.</en></lang>
 * @returns <lang><zh-CN>代码来源或空对象，不对文档XML发起源码读取。</zh-CN><en>Code source or an empty object, without requesting documentation XML as code.</en></lang>
 */
function createProjectSourceFromHiaSymbol(symbol: HiaSymbol): { source?: RenderProjectEntry["source"] } {
  const definedIn = symbol.source?.definedIn;
  const primaryBlock = symbol.source?.primaryBlock;

  if (!definedIn?.relativePath) {
    return {};
  }

  // <lang><zh-CN>旧adapter未携带rangeSource；成员ID加XML路径确定此兼容边界，其他领域XML源码仍可用。</zh-CN><en>Legacy adapters omitted rangeSource; member ID plus XML path identifies this compatibility boundary while other domains' XML sources remain valid.</en></lang>
  const dotnetdoc = isRecord(symbol.metadata?.dotnetdoc) ? symbol.metadata.dotnetdoc : undefined;
  if (typeof dotnetdoc?.memberName === "string" && /\.xml$/iu.test(definedIn.relativePath)) return {};

  const source: NonNullable<RenderProjectEntry["source"]> = {
    path: definedIn.relativePath
  };

  if (definedIn.language) {
    source.language = definedIn.language;
  }

  if (definedIn.link?.enabled !== false && definedIn.link?.lineUrl) {
    source.linkUrl = definedIn.link.lineUrl;
  }

  // <lang><zh-CN>完整声明范围优先；仅position的旧工件保留位置语义，不能忽略真实末行而多公开后续400行。</zh-CN><en>The complete declaration range takes precedence; position-only legacy artifacts retain location semantics without discarding a real end line and publishing the next 400 lines.</en></lang>
  const declaredRange = "range" in definedIn && isRecord(definedIn.range) ? normalizeProjectRange(definedIn.range) : undefined;
  if (declaredRange) {
    source.range = declaredRange;
  } else if (definedIn.position) {
    source.range = {
      start: {
        line: definedIn.position.line,
        ...(definedIn.position.column ? { column: definedIn.position.column } : {})
      }
    };
  }

  if ((symbol.source?.mode === "include" || symbol.source?.mode === "all") && primaryBlock?.content && primaryBlock.confidence !== "none" && primaryBlock.preview?.enabled !== false) {
    source.preview = {
      content: primaryBlock.preview?.content ?? primaryBlock.content,
      ...(primaryBlock.preview?.defaultExpanded !== undefined ? { defaultExpanded: primaryBlock.preview.defaultExpanded } : {}),
      ...(primaryBlock.preview?.language ?? primaryBlock.language ? { language: primaryBlock.preview?.language ?? primaryBlock.language } : {}),
      ...(primaryBlock.preview?.range ?? primaryBlock.range ? { range: primaryBlock.preview?.range ?? primaryBlock.range } : {})
    };
  }

  return { source };
}

function inferProjectView(kind: string, inputKind?: string): RenderProjectView {
  if (inputKind === "jsdoc-integration" || kind.startsWith("js-") || ["module", "class", "function", "member", "constant", "typedef"].includes(kind)) {
    return "js";
  }

  if (inputKind === "cssdoc-extraction" || kind.startsWith("css-") || kind === "design-token") {
    return "css";
  }

  if (inputKind === "htmdoc-extraction" || kind.startsWith("html-")) {
    return "html";
  }

  if (kind.startsWith("dotnet-")) {
    return "dotnet";
  }

  if (kind.startsWith("powershell-") || kind.startsWith("ps-") || inputKind === "psdoc-extraction") {
    return "powershell";
  }

  return "other";
}

function resolveProjectEntryView(
  kind: string,
  inputKind: string | undefined,
  explicitDomain: ProjectManifestInput["domain"] | undefined,
  fallbackView?: RenderProjectView
): RenderProjectView {
  const inferredView = inferProjectView(kind, inputKind);
  if (explicitDomain && explicitDomain !== "other") {
    return explicitDomain;
  }

  if (inferredView !== "other") {
    return inferredView;
  }

  return explicitDomain ?? fallbackView ?? inferredView;
}

function createProjectEntryId(inputKind: string, rawId: string, index: number): string {
  return `${inputKind}:${slug(rawId || `entry-${index + 1}`)}`;
}

function normalizeProjectRange(value: Record<string, unknown>): NonNullable<RenderProjectEntry["source"]>["range"] | undefined {
  const start = isRecord(value.start) ? value.start : undefined;
  const end = isRecord(value.end) ? value.end : undefined;
  const startLine = numberValue(start?.line);
  const startColumn = numberValue(start?.column);
  const endLine = numberValue(end?.line);
  const endColumn = numberValue(end?.column);

  if (!startLine) {
    return undefined;
  }

  return {
    start: {
      line: startLine,
      ...(startColumn ? { column: startColumn } : {})
    },
    ...(endLine
      ? {
          end: {
            line: endLine,
            ...(endColumn ? { column: endColumn } : {})
          }
        }
      : {})
  };
}

function createProjectSourcePreviewFromRecord(value: Record<string, unknown>): NonNullable<RenderProjectEntry["source"]>["preview"] | undefined {
  const preview = isRecord(value.preview) ? value.preview : undefined;
  const content = stringValue(preview?.content) ?? stringValue(value.content);

  if (!content || preview?.enabled === false) {
    return undefined;
  }

  const previewRange = isRecord(preview?.range) ? normalizeProjectRange(preview.range) : undefined;
  const sourceRange = isRecord(value.range) ? normalizeProjectRange(value.range) : undefined;
  const range = previewRange ?? sourceRange;
  const language = stringValue(preview?.language) ?? stringValue(value.language);
  const defaultExpanded = typeof preview?.defaultExpanded === "boolean" ? preview.defaultExpanded : undefined;

  return {
    content,
    ...(defaultExpanded !== undefined ? { defaultExpanded } : {}),
    ...(language ? { language } : {}),
    ...(range ? { range } : {})
  };
}

function dedupeProfileRefs(profileRefs: RenderProjectProfileRef[]): RenderProjectProfileRef[] {
  const result = new Map<string, RenderProjectProfileRef>();

  for (const profileRef of profileRefs) {
    result.set(profileRef.profileId, profileRef);
  }

  return [...result.values()].sort((left, right) => left.profileId.localeCompare(right.profileId));
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function numberValue(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function slug(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-|-$/g, "") || "unnamed";
}

function toPosix(value: string): string {
  return value.replaceAll("\\", "/");
}

function basename(value: string): string {
  const parts = toPosix(value).split("/");
  return parts.at(-1) ?? value;
}

function dedupePaths(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const key = path.normalize(value).toLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    result.push(value);
  }

  return result;
}

function isPathInside(parent: string, child: string): boolean {
  const relative = path.relative(parent, child);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

/**
 * @lang zh-CN 验证 caller-owned optional metadata input 只能位于当前 cwd 的 safe-relative boundary。
 * @lang en Validates that an optional caller-owned metadata input stays within the current cwd safe-relative boundary.
 */
function isSafeCallerRelativePath(value: string): boolean {
  if (!value || path.isAbsolute(value) || value.includes("\0")) {
    return false;
  }
  const normalized = path.normalize(value);
  return normalized !== ".." && !normalized.startsWith(`..${path.sep}`) && !normalized.startsWith("\\\\");
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isFileNotFoundError(error: unknown): boolean {
  return isRecord(error) && error.code === "ENOENT";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function reportDiagnostics(diagnostics: HiaDiagnostic[], io: CliIo): void {
  for (const diagnostic of diagnostics) {
    const target = diagnostic.targetPath || diagnostic.path || "";
    const location = target ? ` ${target}` : "";
    io.stderr(`[${diagnostic.severity}:${diagnostic.code}]${location} - ${diagnostic.message}`);
  }
}

/**
 * @lang zh-CN 把已验证 CLI 配置投影为 renderer options，明确写入 fetch/multi-page/theme 默认。
 * @lang en Projects validated CLI config into renderer options with explicit fetch/multi-page/theme defaults.
 *
 * @param locale - CLI 显式 locale override。Explicit CLI locale override.
 * @param docsConfig - 已验证 docs config。Validated docs configuration.
 * @returns renderer 调用选项。Renderer invocation options.
 */
function createRenderOptions(locale: string | undefined, docsConfig: HiaDocsConfig): RenderHtmlOptions {
  const options: RenderHtmlOptions = {};

  if (locale) {
    options.locale = locale;
  }

  if (docsConfig.renderer?.title) {
    options.title = docsConfig.renderer.title;
  }

  if (typeof docsConfig.renderer?.includeThemeAssets === "boolean") {
    options.includeThemeAssets = docsConfig.renderer.includeThemeAssets;
  }

  // <lang><zh-CN>共享目录只作为renderer URL路由，不作为当前构建的磁盘输出根。</zh-CN><en>The shared directory is renderer URL routing only, never this build's filesystem output root.</en></lang>
  if (docsConfig.theme?.assets) options.themeAssets = { ...docsConfig.theme.assets };

  // <lang><zh-CN>普通与项目构建消费同一品牌选择；显式skin优先于名称别名，颜色交给主题owner验证。</zh-CN><en>Document/project builds consume one brand selection; explicit skin wins over name aliases and the theme owner validates colors.</en></lang>
  const themeSkin = docsConfig.theme?.skin ?? HIA_CONFIG_PORTAL_SKINS.find((skin) => skin === docsConfig.theme?.name) ?? "portal.classic";
  // <lang><zh-CN>配色与皮肤独立，缺省遵循系统，不从品牌颜色推断明暗。</zh-CN><en>Scheme is independent of skin, defaulting to the system without inferring light/dark from brand colors.</en></lang>
  const themeScheme = docsConfig.theme?.scheme ?? "system";
  options.theme = {
    skinId: themeSkin,
    scheme: themeScheme,
    ...(docsConfig.theme?.colors ? { colors: { ...docsConfig.theme.colors } } : {})
  };

  options.projectSite = {
    layout: docsConfig.renderer?.projectLayout ?? "split-site",
    ...(docsConfig.renderer?.informationArchitecture
      ? { informationArchitecture: { ...docsConfig.renderer.informationArchitecture } }
      : {}),
    ...(docsConfig.renderer?.uiLocale ? { uiLocale: docsConfig.renderer.uiLocale } : {}),
    ...(docsConfig.renderer?.uiLocaleCompleteness
      ? { uiLocaleCompleteness: { ...docsConfig.renderer.uiLocaleCompleteness } }
      : {}),
    ...(docsConfig.renderer?.sourceCommentProjection
      ? {
          sourceCommentProjection: {
            contentPolicy: docsConfig.renderer.sourceCommentProjection.contentPolicy ?? "none",
            locale: docsConfig.renderer.sourceCommentProjection.locale
          }
        }
      : {}),
    source: {
      presentation: resolveProjectSourcePresentation(docsConfig),
      defaultExpanded: docsConfig.source?.defaultExpanded ?? false,
      fetchTrigger: docsConfig.source?.fetchTrigger ?? "on-expand",
      maxLines: docsConfig.source?.maxLines ?? 400
    },
    theme: {
      // <lang><zh-CN>显式skin优先；已实现的非default名称作为同一皮肤选择的别名，不加载任意主题提供者。</zh-CN><en>Explicit skin wins; implemented non-default names alias the same skin selection without loading arbitrary theme providers.</en></lang>
      skinId: themeSkin,
      scheme: themeScheme
    }
  };

  return options;
}

function collectBuildDiagnostics(document: HiaDocument, locale: string | undefined, docsConfig: HiaDocsConfig): HiaDiagnostic[] {
  const diagnostics: HiaDiagnostic[] = [];
  const checkedLocales = new Set<string>();

  for (const item of [locale, ...(docsConfig.locales || [])]) {
    if (!item || checkedLocales.has(item)) {
      continue;
    }

    checkedLocales.add(item);

    if (!document.locales.includes(item)) {
      diagnostics.push(createCliDiagnostic(
        "HIA_CLI_LOCALE_NOT_DECLARED",
        `Configured locale "${item}" is not declared by the HIA document.`,
        "warning",
        "docs.locale",
        {
          locale: item,
          declaredLocales: document.locales
        }
      ));
    }
  }

  return diagnostics;
}

function validateBuildOptions(manifestPath: string, inputPath?: string, jsdocIntegrationPath?: string, projectManifestPath?: string): HiaDiagnostic[] {
  const diagnostics: HiaDiagnostic[] = [];

  if (inputPath && jsdocIntegrationPath) {
    diagnostics.push(createCliDiagnostic(
      "HIA_CLI_INPUT_CONFLICT",
      "--input and --jsdoc-integration cannot be used together.",
      "error",
      "docs.input",
      {
        inputPath,
        jsdocIntegrationPath
      }
    ));
  }

  if (projectManifestPath && (inputPath || jsdocIntegrationPath)) {
    diagnostics.push(createCliDiagnostic(
      "HIA_CLI_INPUT_CONFLICT",
      "--project-manifest cannot be used with --input or --jsdoc-integration.",
      "error",
      "docs.projectManifest",
      {
        projectManifestPath,
        inputPath: inputPath ?? "",
        jsdocIntegrationPath: jsdocIntegrationPath ?? ""
      }
    ));
  }

  if (isUnsafeOutputRelativePath(manifestPath)) {
    diagnostics.push(createCliDiagnostic(
      "HIA_CLI_MANIFEST_PATH_INVALID",
      "--manifest and docs.manifest must be a relative path inside the output directory.",
      "error",
      "docs.manifest",
      {
        manifestPath
      }
    ));
  }

  return diagnostics;
}

function validateOptionValues(argv: string[], names: readonly string[]): HiaDiagnostic[] {
  const diagnostics: HiaDiagnostic[] = [];

  for (const name of names) {
    const index = argv.indexOf(name);

    if (index === -1) {
      continue;
    }

    const value = argv[index + 1];

    if (!value || value.startsWith("--")) {
      diagnostics.push(createCliDiagnostic(
        "HIA_CLI_OPTION_VALUE_MISSING",
        `${name} requires a value.`,
        "error",
        name,
        {
          option: name
        }
      ));
    }
  }

  return diagnostics;
}

function resolveConfiguredPath(
  cliValue: string | undefined,
  configValue: string | undefined,
  defaultValue: string,
  cwd: string,
  configBaseDir: string
): string {
  if (cliValue) {
    return path.resolve(cwd, cliValue);
  }

  if (configValue) {
    return path.resolve(configBaseDir, configValue);
  }

  return path.resolve(cwd, defaultValue);
}

function resolveOptionalConfiguredPath(
  cliValue: string | undefined,
  configValue: string | undefined,
  cwd: string,
  configBaseDir: string
): string | undefined {
  if (cliValue) {
    return path.resolve(cwd, cliValue);
  }

  if (configValue) {
    return path.resolve(configBaseDir, configValue);
  }

  return undefined;
}

function normalizeOutputRelativePath(value: string): string {
  const normalized = value.replaceAll("\\", "/");
  return normalized.startsWith("./") ? normalized.slice(2) : normalized;
}

function isUnsafeOutputRelativePath(value: string): boolean {
  const normalized = normalizeOutputRelativePath(value);

  return !normalized
    || normalized === "."
    || path.isAbsolute(normalized)
    || normalized === ".."
    || normalized.startsWith("../")
    || normalized.includes("/../")
    || normalized.endsWith("/..");
}

function readOption(argv: string[], name: string): string | undefined {
  const index = argv.indexOf(name);

  if (index === -1) {
    return undefined;
  }

  const value = argv[index + 1];
  return value && !value.startsWith("-") ? value : undefined;
}

function createCliDiagnostic(
  code: string,
  message: string,
  severity: HiaDiagnosticSeverity,
  targetPath?: string,
  data?: HiaDiagnosticData
): HiaDiagnostic {
  const options: {
    data?: HiaDiagnosticData;
    targetPath?: string;
  } = {};

  if (data) {
    options.data = data;
  }

  if (targetPath) {
    options.targetPath = targetPath;
  }

  return createHiaDiagnostic(code, message, severity, options);
}

/**

 * @lang zh-CN 读取进程目录与TTY宽度，不读取项目配置，重定向固定80列。
 * @lang en Read the process directory and TTY width without project configuration, fixing redirected output to 80 columns.
 */
function createDefaultIo(): CliIo {
  return {
    cwd: process.cwd(),
    columns: process.stdout.isTTY ? process.stdout.columns : 80,
    stdout: (message) => console.log(message),
    stderr: (message) => console.error(message)
  };
}

/**
 * @lang zh-CN 判断当前模块是否是 CLI 入口，并兼容 npm 在 POSIX 平台创建的 `.bin` symlink。
 * @lang en Detects whether this module is the CLI entry point, including npm `.bin` symlinks on POSIX platforms.
 *
 * @param moduleUrl - 当前模块 URL。Current module URL.
 * @param argvPath - Node 传入的入口脚本路径。Entrypoint script path passed by Node.
 * @returns 当前模块是否应执行 CLI 主流程。
 */
export function isCliEntrypoint(moduleUrl: string, argvPath: string | undefined): boolean {
  if (!argvPath) {
    return false;
  }

  return normalizeCliEntrypointPath(fileURLToPath(moduleUrl)) === normalizeCliEntrypointPath(argvPath);
}

function normalizeCliEntrypointPath(filePath: string): string {
  try {
    return realpathSync(filePath);
  } catch {
    return path.resolve(filePath);
  }
}

if (isCliEntrypoint(import.meta.url, process.argv[1])) {
  runCli()
    .then((exitCode) => {
      process.exitCode = exitCode;
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
