import { createHash } from "node:crypto";
import { renderPublicSourcePage } from "./source-lines.js";
import {
  DOCUMENTATION_PRESENTATION_PROFILE_CONTRACT,
  DOCUMENTATION_PRESENTATION_PROFILE_CONTRACT_VERSION,
  createHiaDiagnostic,
  validateDocumentationPresentationProfile,
  type CurrentDocumentationPresentationProfile,
  type DocumentationPresentationScheme,
  type DocumentationPresentationSourceAsset,
  type DocumentationPresentationSourceMode,
  type HiaDiagnostic
} from "@hia-doc/core";
import {
  getPortalThemeSkinCatalog,
  type PortalThemeSkinId
} from "@hia-doc/theme-default";

/**
 * @lang zh-CN Portal 输出中的中性 presentation profile 固定路径。
 * @lang en Fixed neutral presentation-profile path in Portal output.
 */
export const PORTAL_PRESENTATION_PROFILE_PATH = "documentation-presentation-profile.json";
/**
 * @lang zh-CN content-addressed public source 目录。
 * @lang en Content-addressed public-source directory.
 */
export const PORTAL_PUBLIC_SOURCE_DIRECTORY = "sources";
/**
 * @lang zh-CN Git 字节稳定性规则内容。
 * @lang en Git byte-stability rule content.
 */
export const PORTAL_PUBLIC_SOURCE_GITATTRIBUTES = "sources/*.txt -text\n";

/**
 * @lang zh-CN Portal profile 的单个语义 topic 输入。
 * @lang en One semantic topic input for a Portal profile.
 */
export interface PortalPresentationTopicInput {
  /**
   * @lang zh-CN 用于派生稳定主题、片段和导航身份的文档条目标识。
   * @lang en Documentation-entry identifier used to derive stable topic, fragment and navigation identities.
   */
  entryId: string;
  /**
   * @lang zh-CN 此主题引用的关系标识，转换为中性身份后去重排序。
   * @lang en Relation identifiers referenced by this topic, deduplicated and sorted after conversion to neutral identities.
   */
  relationIds: string[];
  /**
   * @lang zh-CN 主题语义类别，合法中性标识原样保留，其它值映射为确定性摘要身份。
   * @lang en Semantic topic kind, preserving valid neutral identifiers and mapping other values to deterministic digest identities.
   */
  topicKind: string;
}

/**
 * @lang zh-CN 已获 renderer 授权的源码 preview；正文只用于生成公开 asset。
 * @lang en Renderer-authorized source preview whose body is used only to generate a public asset.
 */
export interface PortalPresentationSourceInput {
  /**
   * @lang zh-CN 调用方已授权公开的内存源码文本，缺失时记录资源诊断。
   * @lang en In-memory source text already authorized by the caller for publication, with missing text recorded as an asset diagnostic.
   */
  content?: string;
  /**
   * @lang zh-CN 本源码资源关联的文档条目标识。
   * @lang en Documentation-entry identifier associated with this source asset.
   */
  entryId: string;
  /**
   * @lang zh-CN 可选的来源映射标识，写入中性资源时规范为安全身份。
   * @lang en Optional source-map identifier normalized to a safe identity in the neutral asset record.
   */
  sourceMapId?: string;
  /**
   * @lang zh-CN 用于构造稳定源码身份及公开查看页标题的调用方路径。
   * @lang en Caller-supplied path used to construct stable source identity and the public viewer title.
   */
  sourcePath: string;
  /**
   * @lang zh-CN 源码片段的一基起始行，省略时采用1，并参与身份及查看页定位。
   * @lang en One-based first line of the source excerpt, defaulting to one and participating in identity and viewer positioning.
   */
  startLine?: number;
  /**
   * @lang zh-CN 可选的一基结束行，参与稳定身份种子，正文由调用方预先提供。
   * @lang en Optional one-based end line participating in the stable identity seed, with the excerpt body supplied beforehand by the caller.
   */
  endLine?: number;
  /**
   * @lang zh-CN 构建器为真实公开查看页提供的同源条目回链。
   * @lang en Builder-supplied same-origin entry return link for a published viewer.
   */
  returnHref?: string;
  /**
   * @lang zh-CN 已生成的两种语言的源码返回目标。
   * @lang en Already generated entry-return destinations per viewer locale.
   */
  viewerLocales?: Record<"zh-CN" | "en", string>;
}

/**
 * @lang zh-CN presentation bundle 的构建选项。
 * @lang en Build options for a presentation bundle.
 */
export interface PortalPresentationBundleOptions {
  /**
   * @lang zh-CN 项目页面分区方式，split-site按条目分配页面，single-page共享单一页面身份。
   * @lang en Project page partition, assigning pages per entry for split-site and sharing one page identity for single-page.
   */
  layout: "split-site" | "single-page";
  /**
   * @lang zh-CN 写入源码读取策略的最大行数，构造资源时不据此截断调用方正文。
   * @lang en Maximum line count recorded in the source-reader policy, without truncating caller text during asset construction.
   */
  maxLines: number;
  /**
   * @lang zh-CN 用于派生呈现profile及单页身份的项目标识。
   * @lang en Project identifier used to derive presentation-profile and single-page identities.
   */
  projectId: string;
  /**
   * @lang zh-CN 本次呈现profile声明的主题配色方案。
   * @lang en Theme color scheme declared by this presentation profile.
   */
  scheme: DocumentationPresentationScheme;
  /**
   * @lang zh-CN 本次呈现profile声明的Portal主题皮肤标识。
   * @lang en Portal theme-skin identifier declared by this presentation profile.
   */
  skinId: PortalThemeSkinId;
  /**
   * @lang zh-CN 源码呈现策略，none不生成源码资源，fetch或link生成同源文本与查看页。
   * @lang en Source-presentation policy, with none producing no source assets and fetch or link producing same-origin text and viewer pages.
   */
  sourceMode: DocumentationPresentationSourceMode;
  /**
   * @lang zh-CN 调用方已授权的源码片段输入集合，按稳定源码身份去重。
   * @lang en Collection of caller-authorized source excerpts, deduplicated by stable source identity.
   */
  sources: PortalPresentationSourceInput[];
  /**
   * @lang zh-CN 用于构造页面、导航和关系引用的语义主题集合。
   * @lang en Collection of semantic topics used to construct page, navigation and relation references.
   */
  topics: PortalPresentationTopicInput[];
}

/**
 * @lang zh-CN 一个 renderer 可写出的静态 presentation artifact。
 * @lang en One static presentation artifact writable by the renderer.
 */
export interface PortalPresentationArtifact {
  /**
   * @lang zh-CN 静态产物的媒体类型及适用字符集。
   * @lang en Media type and applicable character encoding of the static artifact.
   */
  contentType: string;
  /**
   * @lang zh-CN 待写出的文本正文，源码查看页可在读取此属性时延迟生成HTML。
   * @lang en Text body to be written, with source viewers permitted to generate HTML lazily when this property is read.
   */
  contents: string;
  /**
   * @lang zh-CN 相对于本次输出根目录的静态产物路径。
   * @lang en Static artifact path relative to this render's output root.
   */
  path: string;
  /**
   * @lang zh-CN 产物角色，index用于profile索引，asset用于源码及相关静态资源。
   * @lang en Artifact role, using index for the profile index and asset for source and related static resources.
   */
  role: "asset" | "index";
}

/**
 * @lang zh-CN entry 对应的安全 public asset 投影；不携带正文。
 * @lang en Safe public-asset projection for an entry, without a body.
 */
export interface PortalPreparedSourceAsset {
  /**
   * @lang zh-CN 由源码位置身份及内容摘要派生的稳定资源标识。
   * @lang en Stable asset identifier derived from source-location identity and the content digest.
   */
  assetId: string;
  /**
   * @lang zh-CN 授权源码文本按UTF-8编码后的字节数。
   * @lang en Byte length of the authorized source text encoded as UTF-8.
   */
  byteLength: number;
  /**
   * @lang zh-CN 带sha384-前缀的Base64内容完整性摘要。
   * @lang en Base64 content-integrity digest prefixed with sha384-.
   */
  digest: string;
  /**
   * @lang zh-CN 授权文本按换行划分的行数，空文本为0。
   * @lang en Number of newline-delimited lines in the authorized text, zero for empty text.
   */
  lineCount: number;
  /**
   * @lang zh-CN 按内容SHA-256寻址的同源纯文本相对URL，fetch与link模式生成对应文件。
   * @lang en Same-origin relative plain-text URL addressed by content SHA-256, with the corresponding file emitted in fetch and link modes.
   */
  relativeUrl: string;
  /**
   * @lang zh-CN 可选同源源码页与行锚点；fetch仍用relativeUrl纯文本。
   * @lang en Optional same-origin source page/line anchor; fetch still uses relativeUrl plain text.
   */
  linkUrl?: string;
  /**
   * @lang zh-CN 已生成的本地语言源码链接，不进入中性契约。
   * @lang en Generated localized links stay out of the neutral contract.
   */
  localizedLinkUrls?: Record<"zh-CN" | "en", string>;
  /**
   * @lang zh-CN content:前缀加内容SHA-256十六进制值的修订标识。
   * @lang en Revision identifier formed from the content: prefix and the hexadecimal SHA-256 content digest.
   */
  revision: string;
  /**
   * @lang zh-CN 由源码路径及声明起止行派生的稳定源码标识。
   * @lang en Stable source identifier derived from source path and declared first and last lines.
   */
  sourceId: string;
}

/**
 * @lang zh-CN Portal renderer 一次构造的 exact profile、资源与 entry 映射。
 * @lang en Exact profile, assets, and entry mapping built for one Portal render.
 */
export interface PortalPresentationBundle {
  /**
   * @lang zh-CN 本次profile索引、去重源码文本、查看页及字节稳定性规则的静态产物。
   * @lang en Static artifacts for this build's profile index, deduplicated source text, viewer pages and byte-stability rules.
   */
  artifacts: PortalPresentationArtifact[];
  /**
   * @lang zh-CN 授权源码资源缺失或无效时产生的呈现诊断。
   * @lang en Presentation diagnostics produced for missing or invalid authorized source assets.
   */
  diagnostics: HiaDiagnostic[];
  /**
   * @lang zh-CN 按当前1.0.0身份生成并通过结构校验的中性呈现profile，可记录refused状态。
   * @lang en Neutral presentation profile generated with the current 1.0.0 identity and structurally validated, potentially recording a refused status.
   */
  profile: CurrentDocumentationPresentationProfile;
  /**
   * @lang zh-CN 文档条目标识到已准备源码资源元数据的只读类型映射。
   * @lang en Read-only typed map from documentation-entry identifiers to prepared source-asset metadata.
   */
  sourceByEntryId: ReadonlyMap<string, PortalPreparedSourceAsset>;
  /**
   * @lang zh-CN 文档条目标识到稳定片段、导航、页面及主题身份的只读类型映射。
   * @lang en Read-only typed map from documentation-entry identifiers to stable fragment, navigation, page and topic identities.
   */
  topicByEntryId: ReadonlyMap<string, { fragmentId: string; navigationId: string; pageId: string; topicId: string }>;
}

/**
 * @lang zh-CN 从已授权的内存 preview 构造 Portal-owned neutral profile 和同源 content-addressed source assets；不读取文件或网络。
 *
 * @lang en Builds a Portal-owned neutral profile and same-origin content-addressed source assets from authorized in-memory previews; reads no file or network.
 *
 * @param options - 页面、源码与主题选择。Page, source, and theme selections.
 * @returns exact-valid profile、静态资源和安全 entry mapping。Exact-valid profile, static artifacts, and safe entry mapping.
 * @throws 当内部生成结果违反 W-P115 exact contract 时抛出；调用者输入缺正文只形成 refused profile diagnostic。
 * Throws when an internally generated result violates the W-P115 exact contract; a caller source without a body only creates a refused-profile diagnostic.
 */
export function createPortalPresentationBundle(options: PortalPresentationBundleOptions): PortalPresentationBundle {
  // <lang><zh-CN>topic 按 entry identity 排序并重新编号，使调用数组顺序不影响 wire output。</zh-CN><en>Sort topics by entry identity and renumber them so caller array order cannot affect wire output.</en></lang>
  const sortedTopics = [...options.topics].sort((left, right) => compareText(left.entryId, right.entryId));
  const topicByEntryId = new Map<string, { fragmentId: string; navigationId: string; pageId: string; topicId: string }>();
  const singlePageId = stableIdentity("portal.page.single", options.projectId);
  const topics = sortedTopics.map((topic, order) => {
    // <lang><zh-CN>owner route 保留在 project-index；neutral identity 使用确定性、跨平台安全的 opaque id。</zh-CN><en>The owner route remains in project-index; neutral identity uses a deterministic cross-platform-safe opaque id.</en></lang>
    const topicId = stableIdentity("portal.topic", topic.entryId);
    const fragmentId = stableIdentity("portal.fragment", topic.entryId);
    const navigationId = stableIdentity("portal.navigation", topic.entryId);
    const pageId = options.layout === "single-page" ? singlePageId : stableIdentity("portal.page", topic.entryId);
    const relationIds = [...new Set(topic.relationIds.map((relationId) => stableIdentity("portal.relation", relationId)))]
      .sort(compareText);
    topicByEntryId.set(topic.entryId, { fragmentId, navigationId, pageId, topicId });
    return {
      canonicalReference: `${pageId}#${fragmentId}`,
      fragmentId,
      navigationId,
      order,
      pageId,
      relationIds,
      topicId,
      topicKind: safeIdentityOrHash("portal.kind", topic.topicKind)
    };
  });

  // <lang><zh-CN>正文只在此局部阶段进入 hash/asset；profile、mapping 和 diagnostics 永不保存正文。</zh-CN><en>Bodies enter hashing/assets only in this local stage; profiles, mappings, and diagnostics never retain them.</en></lang>
  const sourceResult = createPortalSourceArtifacts(options.sources, options.sourceMode);
  const diagnostics = [...sourceResult.diagnostics];
  const themeSkins = getPortalThemeSkinCatalog();
  const profile: CurrentDocumentationPresentationProfile = {
    contract: DOCUMENTATION_PRESENTATION_PROFILE_CONTRACT,
    contractVersion: DOCUMENTATION_PRESENTATION_PROFILE_CONTRACT_VERSION,
    status: diagnostics.length === 0 ? "ready" : "refused",
    profileId: stableIdentity("portal.profile", options.projectId),
    pagePartition: {
      defaultMode: "multi-page",
      mode: options.layout === "split-site" ? "multi-page" : "single-page",
      leafTopicPolicy: "page",
      pageTopicKinds: [...new Set(topics.map(({ topicKind }) => topicKind))].sort(compareText),
      ...(options.layout === "single-page" ? { singlePageId } : {}),
      topics
    },
    identityPolicy: {
      stableFields: ["topicId", "fragmentId", "navigationId", "relationIds"],
      pageIdProjection: "partition-mode-only",
      sourceModeAffectsIdentity: false,
      skinAffectsIdentity: false,
      schemeAffectsIdentity: false
    },
    source: {
      defaultMode: "fetch",
      mode: options.sourceMode,
      fallbackPolicy: "none",
      assets: sourceResult.assets,
      readerPolicy: {
        endpointPolicy: "same-origin-relative",
        credentials: "omit",
        requestMode: "same-origin",
        redirect: "error",
        cache: "default",
        bodyExecution: false,
        limits: {
          maxBytes: 1_048_576,
          maxLines: options.maxLines,
          timeoutMs: 10_000
        }
      }
    },
    theme: {
      skinId: options.skinId,
      scheme: options.scheme,
      requiredCapabilities: ["native-disclosure", "no-script-default", "source-reader", "theme-selector"],
      skins: themeSkins
    },
    privacy: {
      sourceExposure: options.sourceMode === "none" ? "none" : "public-explicit",
      sourceBodyInContract: false,
      sourceBodyInSearchIndex: false,
      absolutePathsIncluded: false,
      credentialsIncluded: false,
      cookiesRequired: false,
      privateSidecarsIncluded: false,
      telemetryEnabled: false
    },
    diagnostics,
    compatibility: {
      versionMatch: "exact",
      unknownProperties: "reject",
      identityChange: "new-contract-version",
      semanticChange: "new-contract-version"
    }
  };

  // <lang><zh-CN>renderer 自己生成的 contract 若失效就是实现错误，不能作为普通用户 diagnostic 继续输出。</zh-CN><en>An invalid renderer-generated contract is an implementation error and must not continue as an ordinary user diagnostic.</en></lang>
  const validationDiagnostics = validateDocumentationPresentationProfile(profile);
  if (validationDiagnostics.length > 0) {
    throw new TypeError(`HIA_PORTAL_PRESENTATION_PROFILE_INVALID: ${validationDiagnostics.map(({ code }) => code).join(",")}`);
  }

  const profileArtifact: PortalPresentationArtifact = {
    path: PORTAL_PRESENTATION_PROFILE_PATH,
    // <lang><zh-CN>新生成的运行profile省去序列化缩进，保持同一已验证对象及结尾换行。</zh-CN><en>The newly generated runtime profile omits serialization indentation while retaining the same validated object and trailing newline.</en></lang>
    contents: `${JSON.stringify(profile)}\n`,
    contentType: "application/json; charset=utf-8",
    role: "index"
  };
  return {
    profile,
    diagnostics,
    topicByEntryId,
    sourceByEntryId: sourceResult.sourceByEntryId,
    artifacts: [profileArtifact, ...sourceResult.artifacts]
  };
}

/**
 * @lang zh-CN Source artifact 子流程的结构化返回值。
 * @lang en Structured return value from the source-artifact subflow.
 */
interface PortalSourceArtifactResult {
  artifacts: PortalPresentationArtifact[];
  assets: DocumentationPresentationSourceAsset[];
  diagnostics: HiaDiagnostic[];
  sourceByEntryId: ReadonlyMap<string, PortalPreparedSourceAsset>;
}

/**
 * @lang zh-CN 构造 public asset 并按 source identity 去重。
 * @lang en Builds public assets and deduplicates them by source identity.
 */
function createPortalSourceArtifacts(
  sources: PortalPresentationSourceInput[],
  mode: DocumentationPresentationSourceMode
): PortalSourceArtifactResult {
  if (mode === "none") {
    return { artifacts: [], assets: [], diagnostics: [], sourceByEntryId: new Map() };
  }

  const diagnostics: HiaDiagnostic[] = [];
  const assetsBySourceId = new Map<string, { asset: DocumentationPresentationSourceAsset; artifact?: PortalPresentationArtifact; viewer?: PortalPresentationArtifact; projection: PortalPreparedSourceAsset; contentHash: string }>();
  const sourceByEntryId = new Map<string, PortalPreparedSourceAsset>();
  // <lang><zh-CN>同一公开片段被多个条目共享时合并回链，不改变内容摘要和资源路径。</zh-CN><en>Combine return links on a shared public excerpt without changing its digest or paths.</en></lang>
  const returnBySourceId = new Map<string, Set<string>>();
  const localizedViewers = new Map<string, PortalPresentationArtifact>();
  // <lang zh-CN>缺正文可能覆盖数千 topic；只记录计数并在循环后发出一个有界诊断，避免突破 contract 的 128 项上限。</lang>
  // <lang en>A missing body can affect thousands of topics; retain only a count and emit one bounded diagnostic after the loop to stay within the contract's 128-item limit.</lang>
  let missingAuthorizedAssetCount = 0;
  for (const source of [...sources].sort((left, right) => compareText(left.entryId, right.entryId))) {
    const identitySeed = `${source.sourcePath}:${source.startLine ?? 1}:${source.endLine ?? "open"}`;
    const sourceId = stableIdentity("portal.source", identitySeed);
    const content = source.content;
    if (content === undefined) {
      missingAuthorizedAssetCount += 1;
      continue;
    }

    const byteLength = Buffer.byteLength(content, "utf8");
    if (byteLength > 1_048_576) {
      diagnostics.push(createHiaDiagnostic(
        "PRESENTATION_SOURCE_ASSET_INVALID",
        "An authorized public source asset exceeds the Portal byte limit.",
        "error",
        { targetPath: `source.assets.${stableIdentity("portal.topic", source.entryId)}` }
      ));
      continue;
    }

    const contentHash = digestHex("sha256", content);
    const existing = assetsBySourceId.get(sourceId);
    if (existing && existing.contentHash !== contentHash) {
      diagnostics.push(createHiaDiagnostic(
        "PRESENTATION_SOURCE_ASSET_INVALID",
        "One stable source identity resolved to inconsistent authorized content.",
        "error",
        { targetPath: `source.assets.${sourceId}` }
      ));
      continue;
    }
    const returnHref = source.returnHref;
    if (returnHref && /^\.\.\/(?:index\.html|pages\/[A-Za-z0-9_.-]+\.html)#[A-Za-z0-9_.%~!-]+$/u.test(returnHref)) {
      const links = returnBySourceId.get(sourceId) ?? new Set<string>();
      links.add(returnHref);
      returnBySourceId.set(sourceId, links);
    }
    if (existing) {
      sourceByEntryId.set(source.entryId, withLocalizedSourceViewer(existing.projection, source, content, localizedViewers));
      continue;
    }

    const relativeUrl = `${PORTAL_PUBLIC_SOURCE_DIRECTORY}/${contentHash}.txt`;
    // <lang><zh-CN>同一文本可来自不同起始行，查看页路径包含行号，避免内容共享导致错误定位。</zh-CN><en>Identical text can originate at different first lines; viewer paths include the line number to prevent shared content from mislabeling positions.</en></lang>
    const firstLine = source.startLine ?? 1;
    if (!Number.isSafeInteger(firstLine) || firstLine < 1) {
      diagnostics.push(createHiaDiagnostic("PRESENTATION_SOURCE_ASSET_INVALID", "An authorized source excerpt requires a positive integer start line.", "error"));
      continue;
    }
    const viewerPath = `${PORTAL_PUBLIC_SOURCE_DIRECTORY}/${digestHex("sha256", `${identitySeed}:${contentHash}`)}.L${firstLine}.html`;
    const lineCount = content.length === 0 ? 0 : content.split(/\r?\n/u).length;
    const digest = `sha384-${digestBase64("sha384", content)}`;
    const assetId = stableIdentity("portal.asset", `${identitySeed}:${contentHash}`);
    const projection: PortalPreparedSourceAsset = {
      assetId,
      sourceId,
      relativeUrl,
      ...(mode === "fetch" || mode === "link" ? { linkUrl: `${viewerPath}#L${firstLine}` } : {}),
      revision: `content:${contentHash}`,
      digest,
      byteLength,
      lineCount
    };
    const asset: DocumentationPresentationSourceAsset = {
      assetId,
      sourceId,
      classification: "public",
      mediaType: "text/plain",
      revision: projection.revision,
      digest: { algorithm: "sha384", value: digest.slice("sha384-".length) },
      byteLength,
      lineCount,
      ...(mode === "fetch" || mode === "link" ? { relativeUrl } : {}),
      ...(source.sourceMapId ? { sourceMapId: safeIdentityOrHash("portal.source-map", source.sourceMapId) } : {})
    };
    const artifact = mode === "fetch" || mode === "link"
      ? { path: relativeUrl, contents: content, contentType: "text/plain; charset=utf-8", role: "asset" as const }
      : undefined;
    // <lang zh-CN>仅在 fetch/link 确实产生静态文件时保留 artifact 字段，满足 exact optional property 语义。</lang>
    // <lang en>Retain the artifact field only when fetch/link actually emits a static file, preserving exact optional-property semantics.</lang>
    assetsBySourceId.set(sourceId, {
      asset,
      projection,
      contentHash,

      ...(artifact ? { artifact } : {}),
      // <lang><zh-CN>查看页正文只在写入者读取contents时纯函数生成，不在bundle阶段把所有行号HTML驻留内存。</zh-CN><en>Viewer bodies are generated purely when writers read contents, avoiding retention of every line-numbered HTML page during bundle preparation.</en></lang>
      ...(mode === "fetch" || mode === "link" ? { viewer: { path: viewerPath, get contents() { return renderPublicSourcePage(content, source.sourcePath, firstLine, [...(returnBySourceId.get(sourceId) ?? [])]); }, contentType: "text/html; charset=utf-8", role: "asset" as const } } : {})
    });
    sourceByEntryId.set(source.entryId, withLocalizedSourceViewer(projection, source, content, localizedViewers));
  }

  if (missingAuthorizedAssetCount > 0) {
    diagnostics.unshift(createHiaDiagnostic(
      "PRESENTATION_SOURCE_ASSET_INVALID",
      `${missingAuthorizedAssetCount} documented source reference(s) have no explicitly authorized public text asset; no fallback mode was selected.`,
      "warning",
      { targetPath: "source.assets" }
    ));
  }

  const records = [...assetsBySourceId.values()].sort((left, right) => compareText(left.asset.assetId, right.asset.assetId));
  // <lang zh-CN>内容寻址会让不同 source identity 共享同一路径；按路径再去重可避免输出重复 artifact。</lang>
  // <lang en>Content addressing can map distinct source identities to one path, so deduplicate artifacts by path before emission.</lang>
  const sourceArtifacts = [...new Map(
    records.flatMap(({ artifact, viewer }) => [...(artifact ? [[artifact.path, artifact] as const] : []), ...(viewer ? [[viewer.path, viewer] as const] : [])])
  ).values()];
  sourceArtifacts.push(...localizedViewers.values());
  const gitAttributes = sourceArtifacts.length > 0
    ? [{ path: ".gitattributes", contents: PORTAL_PUBLIC_SOURCE_GITATTRIBUTES, contentType: "text/plain; charset=utf-8", role: "asset" as const }]
    : [];
  return {
    diagnostics,
    sourceByEntryId,
    assets: records.map(({ asset }) => asset),
    artifacts: [...gitAttributes, ...sourceArtifacts]
  };
}

/**
 * @lang zh-CN 保存调用方的语言及原条目返回路径。即使正文逐字相同，来自各条目的源码页也能原生返回各自条目。
 * @lang en Bind each viewer to the caller's localized return path so shared source text still returns to the entry that opened it.
 */
function withLocalizedSourceViewer(
  projection: PortalPreparedSourceAsset,
  source: PortalPresentationSourceInput,
  content: string,
  viewers: Map<string, PortalPresentationArtifact>
): PortalPreparedSourceAsset {
  const returns = source.viewerLocales;
  const allowed = /^\.\.\/(?:index\.html|pages\/(?:(?:zh-CN|en)\/)?[A-Za-z0-9_.-]+\.html)#[A-Za-z0-9_.%~!-]+$/u;
  if (!projection.linkUrl || !returns || !allowed.test(returns.en) || !allowed.test(returns["zh-CN"])) return projection;
  // <lang><zh-CN>仅查看页区分返回地址，片段正文和原中性资源仍按内容去重。</zh-CN><en>Only viewer pages are keyed by return address; plain text and neutral source assets still share their content identity.</en></lang>
  const firstLine = source.startLine ?? 1;
  const anchor = "#L" + firstLine;
  const key = digestHex("sha256", JSON.stringify([projection.linkUrl, returns.en, returns["zh-CN"]]));
  const file = (locale: "zh-CN" | "en") => key + ".L" + firstLine + "." + locale + ".html";
  const localizedLinkUrls = { en: "", "zh-CN": "" };
  for (const locale of ["zh-CN", "en"] as const) {
    const path = PORTAL_PUBLIC_SOURCE_DIRECTORY + "/" + file(locale);
    localizedLinkUrls[locale] = path + anchor;
    if (viewers.has(path)) continue;
    const alternate = locale === "en" ? "zh-CN" : "en";
    const alternateHref = "./" + file(alternate) + anchor;
    const returnHref = returns[locale];
    viewers.set(path, {
      path, role: "asset", contentType: "text/html; charset=utf-8",
      get contents() {
        return renderPublicSourcePage(content, source.sourcePath, firstLine, [returnHref], { locale, alternateHref });
      }
    });
  }
  return { ...projection, localizedLinkUrls };
}

/**
 * @lang zh-CN 保留已合法的中性 identity，否则生成 opaque hash identity。
 * @lang en Preserves an already valid neutral identity or creates an opaque hash identity.
 */
function safeIdentityOrHash(prefix: string, value: string): string {
  return /^[A-Za-z0-9][A-Za-z0-9._:-]*$/u.test(value) ? value : stableIdentity(prefix, value);
}

/**
 * @lang zh-CN 创建不泄漏原字符串的确定性 identity。
 * @lang en Creates a deterministic identity that does not disclose the original string.
 */
function stableIdentity(prefix: string, value: string): string {
  return `${prefix}:${digestHex("sha256", value).slice(0, 32)}`;
}

/**
 * @lang zh-CN 计算十六进制摘要。
 * @lang en Computes a hexadecimal digest.
 */
function digestHex(algorithm: "sha256", value: string): string {
  return createHash(algorithm).update(value, "utf8").digest("hex");
}

/**
 * @lang zh-CN 计算 contract 使用的 base64 摘要。
 * @lang en Computes a base64 digest used by the contract.
 */
function digestBase64(algorithm: "sha384", value: string): string {
  return createHash(algorithm).update(value, "utf8").digest("base64");
}

/**
 * @lang zh-CN 跨 locale 的稳定 code-point 排序。
 * @lang en Stable code-point ordering independent of locale.
 */
function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
