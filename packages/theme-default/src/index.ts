/**
 * @lang zh-CN 默认主题 contract 的中性名称；包名与 CSS 命名空间不改变该协议身份。
 * @lang en Neutral name of the default-theme contract; neither the package name nor the CSS namespace changes this protocol identity.
 */
export const DOCUMENTATION_PORTAL_THEME_CONTRACT = "documentation-portal-theme";

/**
 * @lang zh-CN 默认主题 contract 的首个 exact draft 版本；未知版本不得按字符串猜测兼容。
 * @lang en First exact draft version of the default-theme contract; consumers must not infer compatibility for unknown versions.
 */
export const DOCUMENTATION_PORTAL_THEME_CONTRACT_VERSION = "0.1.0-draft";

/**
 * @lang zh-CN 品牌覆盖允许的十四个 semantic color token 名称；调用者不得改写此共享常量，运行时未冻结。
 * @lang en Fourteen semantic color-token names admitted by brand overrides; callers must not mutate this shared constant, which is not frozen at runtime.
 */
export const DOCUMENTATION_PORTAL_THEME_COLOR_TOKEN_NAMES = [
  "canvas",
  "surface",
  "surfaceMuted",
  "border",
  "text",
  "textMuted",
  "accent",
  "accentContrast",
  "accentSoft",
  "accentHover",
  "focusRing",
  "codeBackground",
  "codeText",
  "danger"
] as const;

/**
 * @lang zh-CN 主题 contract 可识别的 semantic color token 名称。
 * @lang en Semantic color-token name recognized by the theme contract.
 */
export type DocumentationPortalThemeColorTokenName = typeof DOCUMENTATION_PORTAL_THEME_COLOR_TOKEN_NAMES[number];

/**
 * @lang zh-CN 一个完整 light 或 dark scheme 的颜色值；每项都按语义命名，不绑定具体组件。
 * @lang en Complete color values for one light or dark scheme; every field is semantic rather than component-specific.
 */
export type DocumentationPortalThemeColorTokens = Readonly<Record<DocumentationPortalThemeColorTokenName, string>>;

/**
 * @lang zh-CN Portal owner 的内置 skin identity；与 JTH-owned skin catalog 保持实现隔离。
 * @lang en Built-in Portal-owner skin identities, implementation-isolated from the JTH-owned skin catalog.
 */
export const PORTAL_THEME_SKIN_IDS = ["portal.classic", "portal.graphite", "portal.lumen"] as const;

/**
 * @lang zh-CN skin 独立支持的颜色 scheme 闭集。
 * @lang en Closed color-scheme set supported independently by every skin.
 */
export const PORTAL_THEME_SCHEMES = ["dark", "light", "system"] as const;

/**
 * @lang zh-CN Portal 内置 skin identity 类型。
 * @lang en Portal built-in skin identity type.
 */
export type PortalThemeSkinId = typeof PORTAL_THEME_SKIN_IDS[number];
/**
 * @lang zh-CN Portal 颜色 scheme 类型。
 * @lang en Portal color-scheme type.
 */
export type PortalThemeScheme = typeof PORTAL_THEME_SCHEMES[number];

/**
 * @lang zh-CN renderer-neutral 的 Portal skin capability；不包含 CSS selector、DOM 或 token value。
 * @lang en Renderer-neutral Portal skin capability containing no CSS selector, DOM, or token value.
 */
export interface PortalThemeSkinCapability {
  /**
   * @lang zh-CN 内置能力名称副本；不包含DOM选择器或颜色值。
   * @lang en Copied built-in capability names without DOM selectors or color values.
   */
  capabilities: string[];
  /**
   * @lang zh-CN 三个内置皮肤之一。
   * @lang en One of the three built-in skin identities.
   */
  skinId: PortalThemeSkinId;
  /**
   * @lang zh-CN 当前皮肤支持的独立scheme数组副本。
   * @lang en Independent copied array of schemes supported by this skin.
   */
  supportedSchemes: PortalThemeScheme[];
  /**
   * @lang zh-CN 精确名称@版本引用，不声明该草案已经稳定。
   * @lang en Exact name@version reference, without claiming that the draft is stable.
   */
  tokenContract: string;
}

/**
 * @lang zh-CN renderer 与静态 portal 可投射的最小 theme reference；不包含颜色值、用户偏好或私有状态。
 * @lang en Minimal theme reference projected by renderers and static portals; it contains no color values, user preference, or private state.
 */
export interface DocumentationPortalThemeReference {
  /**
   * @lang zh-CN exact contract 名称。
   * @lang en Exact contract name.
   */
  contract: typeof DOCUMENTATION_PORTAL_THEME_CONTRACT;
  /**
   * @lang zh-CN exact contract 版本。
   * @lang en Exact contract version.
   */
  contractVersion: typeof DOCUMENTATION_PORTAL_THEME_CONTRACT_VERSION;
  /**
   * @lang zh-CN 当前内置主题名称。
   * @lang en Name of the current built-in theme.
   */
  name: "default";
  /**
   * @lang zh-CN 颜色模式只跟随系统 preference。
   * @lang en Color mode follows only the system preference.
   */
  colorSchemePolicy: "system";
  /**
   * @lang zh-CN disclosure 由原生 details/summary 与 open attribute 负责。
   * @lang en Disclosure is owned by native details/summary and the open attribute.
   */
  disclosure: "native-details-summary";
}

/**
 * @lang zh-CN W-P104 默认主题的版本化 contract；它冻结 token、disclosure、兼容性和 privacy 边界。
 * @lang en Versioned W-P104 default-theme contract freezing token, disclosure, compatibility, and privacy boundaries.
 */
export interface DocumentationPortalThemeContract extends DocumentationPortalThemeReference {
  /**
   * @lang zh-CN 支持的构建时 token sets。
   * @lang en Supported build-time token sets.
   */
  colorSchemes: readonly ["light", "dark"];
  /**
   * @lang zh-CN light/dark 的完整 semantic token 值。
   * @lang en Complete semantic token values for light and dark schemes.
   */
  tokens: Readonly<Record<"light" | "dark", DocumentationPortalThemeColorTokens>>;
  /**
   * @lang zh-CN 旧 CSS consumer 可继续使用的 additive alias。
   * @lang en Additive aliases retained for legacy CSS consumers.
   */
  legacyAliases: readonly string[];
  /**
   * @lang zh-CN 原生 disclosure 的状态与 fallback policy。
   * @lang en State and fallback policy for native disclosure.
   */
  disclosurePolicy: {
    /**
     * @lang zh-CN DOM 状态唯一来源。
     * @lang en Sole source of DOM state.
     */
    stateAuthority: "details-open-attribute";
    /**
     * @lang zh-CN expanded/collapsed 由 HTML accessibility mapping 提供。
     * @lang en Expanded/collapsed state comes from the HTML accessibility mapping.
     */
    accessibilityState: "native-expanded-state";
    /**
     * @lang zh-CN 原生 summary 不重复写 authored aria-expanded。
     * @lang en Native summaries do not duplicate authored aria-expanded.
     */
    authoredAriaExpanded: false;
    /**
     * @lang zh-CN disclosure toggle 不依赖 JavaScript。
     * @lang en Disclosure toggling does not require JavaScript.
     */
    scriptRequired: false;
    /**
     * @lang zh-CN 打印介质呈现折叠内容。
     * @lang en Print media reveals disclosure content.
     */
    printBehavior: "expand-content";
  };
  /**
   * @lang zh-CN draft 演进与旧 CSS alias 规则。
   * @lang en Draft evolution and legacy CSS-alias rules.
   */
  compatibility: {
    /**
     * @lang zh-CN draft consumer 只接受 exact version。
     * @lang en Draft consumers accept exact versions only.
     */
    exactDraftRequired: true;
    /**
     * @lang zh-CN 新增 token 是兼容的 additive change。
     * @lang en Adding a token is a compatible additive change.
     */
    additiveTokenChange: "compatible";
    /**
     * @lang zh-CN 删除、重命名或改变语义需要新 contract 版本。
     * @lang en Removal, rename, or semantic change requires a new contract version.
     */
    semanticTokenChange: "new-contract-version";
  };
  /**
   * @lang zh-CN theme metadata 固定不携带的敏感类别。
   * @lang en Sensitive categories permanently excluded from theme metadata.
   */
  privacy: {
    /**
     * @lang zh-CN 不嵌入源码正文。
     * @lang en Source bodies are not embedded.
     */
    sourceBodyIncluded: false;
    /**
     * @lang zh-CN 不嵌入原始注释正文。
     * @lang en Raw comment bodies are not embedded.
     */
    rawCommentIncluded: false;
    /**
     * @lang zh-CN 不嵌入主机绝对路径。
     * @lang en Host absolute paths are not embedded.
     */
    absolutePathIncluded: false;
    /**
     * @lang zh-CN 不嵌入凭据或 secret。
     * @lang en Credentials and secrets are not embedded.
     */
    credentialIncluded: false;
    /**
     * @lang zh-CN contract metadata 不投射用户主题偏好。
     * @lang en Contract metadata does not project user theme preferences.
     */
    persistedUserPreferenceIncluded: false;
  };
}

/**
 * @lang zh-CN 默认主题的 immutable-by-contract 描述；调用者不得原地改写，as const不等于运行时深冻结。
 * @lang en Immutable-by-contract description of the default theme; callers must not mutate it in place, and as const does not imply runtime deep freezing.
 */
export const DEFAULT_DOCUMENTATION_PORTAL_THEME = {
  contract: DOCUMENTATION_PORTAL_THEME_CONTRACT,
  contractVersion: DOCUMENTATION_PORTAL_THEME_CONTRACT_VERSION,
  name: "default",
  colorSchemePolicy: "system",
  disclosure: "native-details-summary",
  colorSchemes: ["light", "dark"],
  tokens: {
    light: {
      canvas: "#f7f8fa",
      surface: "#ffffff",
      surfaceMuted: "#eef2f6",
      border: "#8793a5",
      text: "#172033",
      textMuted: "#4f5e75",
      accent: "#08736f",
      accentContrast: "#ffffff",
      accentSoft: "#d5f0eb",
      accentHover: "#065f5b",
      focusRing: "#005fcc",
      codeBackground: "#101820",
      codeText: "#d7f4ff",
      danger: "#9b2c2c"
    },
    dark: {
      canvas: "#10151f",
      surface: "#18202c",
      surfaceMuted: "#202a38",
      border: "#7b899d",
      text: "#eff4ff",
      textMuted: "#c6d0df",
      accent: "#6ee7da",
      accentContrast: "#061a19",
      accentSoft: "#153c3a",
      accentHover: "#9af2e8",
      focusRing: "#f7c948",
      codeBackground: "#090f17",
      codeText: "#d7f4ff",
      danger: "#ffb4ab"
    }
  },
  legacyAliases: [
    "--hia-bg",
    "--hia-surface",
    "--hia-border",
    "--hia-text",
    "--hia-muted",
    "--hia-accent",
    "--hia-accent-soft",
    "--hia-code-bg",
    "--hia-code-text"
  ],
  disclosurePolicy: {
    stateAuthority: "details-open-attribute",
    accessibilityState: "native-expanded-state",
    authoredAriaExpanded: false,
    scriptRequired: false,
    printBehavior: "expand-content"
  },
  compatibility: {
    exactDraftRequired: true,
    additiveTokenChange: "compatible",
    semanticTokenChange: "new-contract-version"
  },
  privacy: {
    sourceBodyIncluded: false,
    rawCommentIncluded: false,
    absolutePathIncluded: false,
    credentialIncluded: false,
    persistedUserPreferenceIncluded: false
  }
} as const satisfies DocumentationPortalThemeContract;

/**
 * @lang zh-CN Portal owner 内部 skin 定义；token value 只进入 CSS asset，不进入 renderer manifest/profile。
 * @lang en Portal-owner internal skin definition; token values enter only the CSS asset, never renderer manifests or profiles.
 */
interface PortalThemeSkinDefinition extends PortalThemeSkinCapability {
  label: string;
  density: string;
  radius: string;
  tokens: Readonly<Record<"light" | "dark", DocumentationPortalThemeColorTokens>>;
}

// <lang><zh-CN>三套皮肤独立定义视觉层次；共同 capability 与 token contract 保持跨变体语义一致。</zh-CN><en>The three skins define distinct visual hierarchy while sharing capabilities and the token contract across variants.</en></lang>
const PORTAL_THEME_SKINS: readonly PortalThemeSkinDefinition[] = [
  {
    skinId: "portal.classic",
    label: "Classic / 经典",
    density: "1",
    radius: "6px",
    tokenContract: `${DOCUMENTATION_PORTAL_THEME_CONTRACT}@${DOCUMENTATION_PORTAL_THEME_CONTRACT_VERSION}`,
    supportedSchemes: [...PORTAL_THEME_SCHEMES],
    capabilities: ["native-disclosure", "no-script-default", "source-reader", "theme-selector"],
    tokens: DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens
  },
  {
    skinId: "portal.graphite",
    label: "Graphite / 石墨",
    density: ".94",
    radius: "3px",
    tokenContract: `${DOCUMENTATION_PORTAL_THEME_CONTRACT}@${DOCUMENTATION_PORTAL_THEME_CONTRACT_VERSION}`,
    supportedSchemes: [...PORTAL_THEME_SCHEMES],
    capabilities: ["native-disclosure", "no-script-default", "source-reader", "theme-selector"],
    tokens: {
      light: {
        canvas: "#eef0f3", surface: "#fafafa", surfaceMuted: "#e1e5ea", border: "#69717c",
        text: "#181b20", textMuted: "#4b525c", accent: "#4059a9", accentContrast: "#ffffff",
        accentSoft: "#dce3fb", accentHover: "#30458c", focusRing: "#9a3e00", codeBackground: "#171a20",
        codeText: "#edf1f7", danger: "#9a2e35"
      },
      dark: {
        canvas: "#111318", surface: "#191c22", surfaceMuted: "#232730", border: "#89919d",
        text: "#f2f4f7", textMuted: "#c4cad2", accent: "#a8b9ff", accentContrast: "#12182e",
        accentSoft: "#29345d", accentHover: "#cad4ff", focusRing: "#ffbf69", codeBackground: "#080a0e",
        codeText: "#edf1f7", danger: "#ffb3bb"
      }
    }
  },
  {
    skinId: "portal.lumen",
    label: "Lumen / 明亮",
    density: "1.06",
    radius: "12px",
    tokenContract: `${DOCUMENTATION_PORTAL_THEME_CONTRACT}@${DOCUMENTATION_PORTAL_THEME_CONTRACT_VERSION}`,
    supportedSchemes: [...PORTAL_THEME_SCHEMES],
    capabilities: ["native-disclosure", "no-script-default", "source-reader", "theme-selector"],
    tokens: {
      light: {
        canvas: "#fffaf0", surface: "#ffffff", surfaceMuted: "#f8efd9", border: "#9b835b",
        text: "#2c2418", textMuted: "#685944", accent: "#9c4f00", accentContrast: "#ffffff",
        accentSoft: "#ffe2b7", accentHover: "#783d00", focusRing: "#005fcc", codeBackground: "#252019",
        codeText: "#fff5df", danger: "#a22b35"
      },
      dark: {
        canvas: "#1d1811", surface: "#282117", surfaceMuted: "#352b1d", border: "#b8a078",
        text: "#fff5df", textMuted: "#e1ceb0", accent: "#ffbd70", accentContrast: "#2a1600",
        accentSoft: "#59401f", accentHover: "#ffd39e", focusRing: "#78c8ff", codeBackground: "#100d09",
        codeText: "#fff5df", danger: "#ffb3bb"
      }
    }
  }
] as const;

/**
 * @lang zh-CN 返回深拷贝的 metadata-only skin catalog，供 neutral presentation profile 使用。
 * @lang en Returns a deep-copied metadata-only skin catalog for neutral presentation profiles.
 *
 * @returns <lang><zh-CN>按内置顺序返回新数组、新记录和嵌套能力/scheme数组，不含token值和owner选择器；无I/O。</zh-CN><en>A fresh array, records and nested capability/scheme arrays in built-in order, without token values, owner selectors or I/O.</en></lang>
 */
export function getPortalThemeSkinCatalog(): PortalThemeSkinCapability[] {
  return PORTAL_THEME_SKINS.map(({ capabilities, skinId, supportedSchemes, tokenContract }) => ({
    skinId,
    tokenContract,
    supportedSchemes: [...supportedSchemes],
    capabilities: [...capabilities]
  }));
}

/**
 * @lang zh-CN 返回一个内置 skin 的双语可见标签；未知值 fail closed 到 classic。
 * @lang en Returns the bilingual visible label for a built-in skin; unknown values fail closed to classic.
 *
 * @param skinId - 待解析的 skin identity。Skin identity to resolve.
 * @returns 可见标签。Visible label.
 */
export function getPortalThemeSkinLabel(skinId: PortalThemeSkinId): string {
  return PORTAL_THEME_SKINS.find((skin) => skin.skinId === skinId)?.label ?? PORTAL_THEME_SKINS[0]!.label;
}

/**
 * @lang zh-CN 返回内置 scheme 的双语可见标签。
 * @lang en Returns the bilingual visible label for a built-in scheme.
 *
 * @param scheme <lang><zh-CN>仅接受类型闭集dark/light/system；调用者须在进入此函数前验证外部输入。</zh-CN><en>Accepts only the typed dark/light/system set; callers must validate external input before invoking this function.</en></lang>
 * @returns <lang><zh-CN>对应的双语标签；不提供未知输入的运行时验证或fallback。</zh-CN><en>The corresponding bilingual label; no runtime validation or fallback for unknown inputs is provided.</en></lang>
 */
export function getPortalThemeSchemeLabel(scheme: PortalThemeScheme): string {
  return ({ dark: "Dark / 深色", light: "Light / 浅色", system: "System / 跟随系统" })[scheme];
}

/**
 * @lang zh-CN 默认主题CSS工件的相对输出路径。
 * @lang en Relative output path of the default-theme CSS artifact.
 */
export const DEFAULT_THEME_CSS_PATH = "assets/hia-default.css";
/**
 * @lang zh-CN 默认主题JavaScript工件的相对输出路径。
 * @lang en Relative output path of the default-theme JavaScript artifact.
 */
export const DEFAULT_THEME_JS_PATH = "assets/hia-default.js";

/**
 * @lang zh-CN 一个静态主题资源的输出内容与类型。
 * @lang en Output content and media type of one static theme asset.
 */
export interface HiaThemeAsset {
  /**
   * @lang zh-CN renderer 输出中的相对资源路径。
   * @lang en Relative asset path in renderer output.
   */
  path: string;
  /**
   * @lang zh-CN UTF-8 静态资源正文。
   * @lang en UTF-8 static asset body.
   */
  contents: string;
  /**
   * @lang zh-CN 带字符集的 MIME 类型。
   * @lang en MIME type including its character set.
   */
  contentType: string;
}

/**
 * @lang zh-CN 返回不含 token 值的默认 theme reference 副本，供 renderer 安全投射。
 * @lang en Returns a copy of the default theme reference without token values for safe renderer projection.
 *
 * @returns <lang><zh-CN>每次新建的五字段普通记录；无嵌套对象、不带token值或本地偏好、无I/O。</zh-CN><en>A new five-field plain record per call, without nested objects, token values, local preferences or I/O.</en></lang>
 */
export function getDefaultDocumentationPortalThemeReference(): DocumentationPortalThemeReference {
  return {
    contract: DEFAULT_DOCUMENTATION_PORTAL_THEME.contract,
    contractVersion: DEFAULT_DOCUMENTATION_PORTAL_THEME.contractVersion,
    name: DEFAULT_DOCUMENTATION_PORTAL_THEME.name,
    colorSchemePolicy: DEFAULT_DOCUMENTATION_PORTAL_THEME.colorSchemePolicy,
    disclosure: DEFAULT_DOCUMENTATION_PORTAL_THEME.disclosure
  };
}

/**
 * @lang zh-CN 返回renderer可直接分发的默认主题资源副本，可追加已校验品牌颜色，不改变默认常量。
 * @lang en Returns default-theme asset copies ready for renderer distribution, optionally appending validated brand colors without changing default constants.
 * @param options <lang><zh-CN>可选封闭十六进制颜色token；缺省保持原始资源。</zh-CN><en>Optional closed hex color tokens; omission preserves original assets.</en></lang>
 * @returns <lang><zh-CN>两份新CSS/JS文件记录，无文件I/O。</zh-CN><en>Two new CSS/JS file records without filesystem I/O.</en></lang>
 * @throws {TypeError} <lang><zh-CN>非法颜色或访问器以HIA_THEME_COLORS_INVALID拒绝。</zh-CN><en>Invalid colors or accessors are rejected with HIA_THEME_COLORS_INVALID.</en></lang>
 */
export function getDefaultThemeAssets(options: HiaThemeAssetOptions = {}): HiaThemeAsset[] {
  // <lang><zh-CN>只在副本中追加已校验的颜色，默认常量和JS资源不变，不接收任意CSS片段。</zh-CN><en>Append validated colors only to a copy, leaving default constants and JavaScript unchanged and accepting no arbitrary CSS fragments.</en></lang>
  const declarations = createBrandColorDeclarations(options);
  // <lang><zh-CN>空覆盖保持原CSS字节，否则仅在新字符串末尾追加已验证规则。</zh-CN><en>Empty overrides preserve original CSS bytes; otherwise append validated rules only to a new string.</en></lang>
  const branding = declarations.length
    ? `\n\n:root, :root[data-hia-skin], :root[data-hia-skin][data-hia-scheme] {\n${declarations.join("\n")}\n}`
    : "";
  return [
    {
      path: DEFAULT_THEME_CSS_PATH,
      contents: DEFAULT_THEME_CSS + branding,
      contentType: "text/css; charset=utf-8"
    },
    {
      path: DEFAULT_THEME_JS_PATH,
      contents: DEFAULT_THEME_JS,
      contentType: "text/javascript; charset=utf-8"
    }
  ];
}

/**
 * @lang zh-CN 默认主题的构建期品牌选项；只改变明确颜色，不声明新皮肤或公开权限。
 * @lang en Build-time brand options for the default theme, changing only explicit colors without declaring a new skin or disclosure permission.
 */
export interface HiaThemeAssetOptions {
  /**
   * @lang zh-CN 自有可枚举数据属性；容器是普通或null-prototype对象，所有自有键须为可枚举数据token及#RGB/#RGBA/#RRGGBB/#RRGGBBAA字面量；缺省/undefined/空记录不覆盖，继承colors不消费。调用者须复核对比度。
   * @lang en Own enumerable data property; the container is a plain or null-prototype object whose own keys must be enumerable data tokens with literal hex values. Omitted/undefined/empty records add no override, inherited colors are ignored, and callers must review contrast.
   */
  colors?: Partial<Record<DocumentationPortalThemeColorTokenName, string>>;
}

/**
 * @lang zh-CN 快照普通数据选项并生成安全颜色声明；非法值/访问器/反射异常统一拒绝，不回显原值。Proxy反射可能有副作用，不提供沙箱隔离。
 * @lang en Snapshots ordinary data options into safe color declarations, uniformly rejecting invalid values/accessors/reflection failures without echoing values. Proxy reflection can have side effects; this is not a sandbox.
 * @param options <lang><zh-CN>仅消费自有colors；其它选项不参与颜色生成。</zh-CN><en>Only own colors are consumed; other options do not participate in color generation.</en></lang>
 * @returns <lang><zh-CN>按颜色自有键顺序的新声明数组。</zh-CN><en>A fresh declaration array in color own-key order.</en></lang>
 * @throws {TypeError} <lang><zh-CN>固定HIA_THEME_COLORS_INVALID，不回显输入。</zh-CN><en>Fixed HIA_THEME_COLORS_INVALID without input echo.</en></lang>
 */
function createBrandColorDeclarations(options: HiaThemeAssetOptions): string[] {
  try {
    // <lang><zh-CN>描述符读取不调用getter；颜色容器只接受普通对象或null-prototype对象。</zh-CN><en>Descriptor reads do not invoke getters; color containers accept only ordinary or null-prototype objects.</en></lang>
    const descriptor = Object.getOwnPropertyDescriptor(options, "colors");
    if (!descriptor) return [];
    if (!("value" in descriptor) || !descriptor.enumerable) throw new TypeError();
    // <lang><zh-CN>描述符中的原始值只在本次验证使用，不触发属性取值或字符串转换。</zh-CN><en>Use the raw descriptor value only for this validation, without property reads or string coercion.</en></lang>
    const colors: unknown = descriptor.value;
    if (colors === undefined) return [];
    if (!colors || typeof colors !== "object" || Array.isArray(colors) || ![Object.prototype, null].includes(Object.getPrototypeOf(colors))) throw new TypeError();
    // <lang><zh-CN>仅收集已通过闭集和字面量检查的声明，不修改输入记录。</zh-CN><en>Collect only declarations passing closed-name and literal checks, without modifying the input record.</en></lang>
    const declarations: string[] = [];
    for (const name of Reflect.ownKeys(colors)) {
      // <lang><zh-CN>逐一检查包括Symbol和隐藏键的全部自有属性；getter不执行。</zh-CN><en>Inspect all own properties, including symbols and hidden keys, without executing getters.</en></lang>
      const property = Object.getOwnPropertyDescriptor(colors, name);
      if (typeof name !== "string" || !DOCUMENTATION_PORTAL_THEME_COLOR_TOKEN_NAMES.includes(name as DocumentationPortalThemeColorTokenName) || !property?.enumerable || !("value" in property)) throw new TypeError();
      // <lang><zh-CN>每个值保持unknown直到字面量验证，不调用用户转换钩子。</zh-CN><en>Keep each value unknown until literal validation, without invoking user coercion hooks.</en></lang>
      const value: unknown = property.value;
      if (typeof value !== "string" || value.trim() !== value || !/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/iu.test(value)) throw new TypeError();
      declarations.push(`  --hia-color-${themeTokenCssName(name as DocumentationPortalThemeColorTokenName)}: ${value};`);
    }
    return declarations;
  } catch {
    throw new TypeError("HIA_THEME_COLORS_INVALID: Brand colors require known semantic names and literal hex values.");
  }
}

/**
 * @lang zh-CN 将 semantic token 名转换为稳定 CSS custom-property suffix。
 * @lang en Converts a semantic token name to a stable CSS custom-property suffix.
 * @param name - contract token name。Contract token name.
 * @returns kebab-case CSS suffix。Kebab-case CSS suffix.
 */
function themeTokenCssName(name: DocumentationPortalThemeColorTokenName): string {
  return name.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);
}

/**
 * @lang zh-CN 为一个 skin/scheme 生成纯 token rule；不包含 component selector。
 * @lang en Generates a token-only rule for one skin/scheme without component selectors.
 * @param selector - 仅由 owner 构造的 root selector。Owner-constructed root selector.
 * @param skin - 内部 skin definition。Internal skin definition.
 * @param scheme - concrete light/dark token set。Concrete light/dark token set.
 * @returns 确定性 CSS rule。Deterministic CSS rule.
 */
function renderPortalSkinTokenRule(selector: string, skin: PortalThemeSkinDefinition, scheme: "light" | "dark"): string {
  const tokenLines = DOCUMENTATION_PORTAL_THEME_COLOR_TOKEN_NAMES
    .map((name) => `  --hia-color-${themeTokenCssName(name)}: ${skin.tokens[scheme][name]};`)
    .join("\n");
  return `${selector} {\n${tokenLines}\n  --hia-density: ${skin.density};\n  --hia-radius: ${skin.radius};\n}`;
}

/**
 * @lang zh-CN 构造三 skin × 三 scheme 的 CSS token 投影。
 * @lang en Builds the CSS token projection for three skins by three schemes.
 */
function renderPortalSkinCss(): string {
  return PORTAL_THEME_SKINS.map((skin) => [
    renderPortalSkinTokenRule(`:root[data-hia-skin="${skin.skinId}"]`, skin, "light"),
    renderPortalSkinTokenRule(`:root[data-hia-skin="${skin.skinId}"][data-hia-scheme="light"]`, skin, "light"),
    renderPortalSkinTokenRule(`:root[data-hia-skin="${skin.skinId}"][data-hia-scheme="dark"]`, skin, "dark"),
    `@media (prefers-color-scheme: dark) {\n${renderPortalSkinTokenRule(`:root[data-hia-skin="${skin.skinId}"][data-hia-scheme="system"]`, skin, "dark")}\n}`
  ].join("\n\n")).join("\n\n");
}

/**
 * @lang zh-CN 默认主题CSS，Portal导航保持原生HTML展开控件的语义。
 * @lang en Default-theme CSS preserving native HTML disclosure semantics for Portal navigation.
 */
export const DEFAULT_THEME_CSS = `
:root {
  color-scheme: light dark;
  --hia-color-canvas: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.canvas};
  --hia-color-surface: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.surface};
  --hia-color-surface-muted: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.surfaceMuted};
  --hia-color-border: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.border};
  --hia-color-text: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.text};
  --hia-color-text-muted: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.textMuted};
  --hia-color-accent: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.accent};
  --hia-color-accent-contrast: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.accentContrast};
  --hia-color-accent-soft: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.accentSoft};
  --hia-color-accent-hover: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.accentHover};
  --hia-color-focus-ring: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.focusRing};
  --hia-color-code-background: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.codeBackground};
  --hia-color-code-text: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.codeText};
  --hia-color-danger: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.light.danger};
  --hia-bg: var(--hia-color-canvas);
  --hia-surface: var(--hia-color-surface);
  --hia-border: var(--hia-color-border);
  --hia-text: var(--hia-color-text);
  --hia-muted: var(--hia-color-text-muted);
  --hia-accent: var(--hia-color-accent);
  --hia-accent-soft: var(--hia-color-accent-soft);
  --hia-code-bg: var(--hia-color-code-background);
  --hia-code-text: var(--hia-color-code-text);
  font-family: "Inter", "Noto Sans SC", "Source Han Sans SC", "Sarasa Gothic SC", sans-serif;
}

@media (prefers-color-scheme: dark) {
  :root {
    --hia-color-canvas: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.canvas};
    --hia-color-surface: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.surface};
    --hia-color-surface-muted: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.surfaceMuted};
    --hia-color-border: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.border};
    --hia-color-text: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.text};
    --hia-color-text-muted: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.textMuted};
    --hia-color-accent: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.accent};
    --hia-color-accent-contrast: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.accentContrast};
    --hia-color-accent-soft: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.accentSoft};
    --hia-color-accent-hover: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.accentHover};
    --hia-color-focus-ring: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.focusRing};
    --hia-color-code-background: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.codeBackground};
    --hia-color-code-text: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.codeText};
    --hia-color-danger: ${DEFAULT_DOCUMENTATION_PORTAL_THEME.tokens.dark.danger};
  }
}

${renderPortalSkinCss()}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--hia-bg);
  color: var(--hia-text);
  line-height: 1.55;
  overflow-x: hidden;
}

a {
  color: var(--hia-accent);
}

.hia-shell {
  /* <lang><zh-CN>宿主可覆写层级缩进；紧凑默认值为深命名空间保留阅读宽度。</zh-CN><en>Hosts may override tree indentation; the compact default preserves reading width for deep namespaces.</en></lang> */
  --hia-tree-indent: .625rem;
  display: grid;
  grid-template-columns: minmax(15rem, 20rem) minmax(0, 1fr);
  min-height: 100vh;
}

.hia-sidebar {
  border-right: 1px solid var(--hia-border);
  padding: 1rem;
  background: var(--hia-color-surface-muted);
}

.hia-project-split-site .hia-sidebar {
  height: 100vh;
  overflow: auto;
  position: sticky;
  top: 0;
}

.hia-sidebar nav ul,
.hia-project-summary ul {
  padding-left: 1.25rem;
}

.hia-sidebar nav li,
.hia-project-summary li {
  margin: .25rem 0;
}

.hia-sidebar nav a {
  display: grid;
  gap: .1rem;
  min-width: 0;
  text-decoration: none;
}

/* <lang><zh-CN>极深列表保留局部可读下限，由侧栏滚动承接；不把名称压成单字符列。</zh-CN><en>Very deep lists retain a local readable floor and scroll within the sidebar instead of collapsing names into single-character columns.</en></lang> */
.hia-sidebar [data-hia-project-tree] {
  /* <lang><zh-CN>横向滚动仅属于树，避免深层焦点带动标题、语言和皮肤控件左右偏移。</zh-CN><en>Keep horizontal scrolling inside the tree so deep focus does not shift the title, locale or skin controls.</en></lang> */
  container-type: inline-size;
  overflow-x: auto;
  padding-block: .25rem;
}

.hia-sidebar .hia-project-hierarchy-list,
.hia-project-hierarchy .hia-project-hierarchy-list {
  list-style: none;
  margin: 0;
  min-width: 8rem;
  padding-inline-start: .25rem;
}

.hia-sidebar nav small {
  color: var(--hia-muted);
  font-size: .72rem;
}

.hia-project-views {
  align-items: center;
  display: inline-flex;
  flex-wrap: wrap;
  gap: .25rem;
  margin: 1rem 0;
}

.hia-project-view-button {
  appearance: none;
  background: var(--hia-surface);
  border: 1px solid var(--hia-border);
  border-radius: 6px;
  color: var(--hia-text);
  cursor: pointer;
  font: inherit;
  font-size: .86rem;
  line-height: 1.2;
  min-height: 2rem;
  padding: .35rem .65rem;
}

.hia-project-view-button span {
  display: inline-block;
  font-size: .72rem;
  margin-left: .35rem;
  opacity: .8;
}

.hia-project-view-button:hover {
  border-color: var(--hia-accent);
  color: var(--hia-accent);
}

.hia-project-view-button[aria-pressed="true"] {
  background: var(--hia-accent);
  border-color: var(--hia-accent);
  color: var(--hia-color-accent-contrast);
}

.hia-project-search {
  display: grid;
  gap: .35rem;
  margin: .75rem 0 1rem;
}

.hia-project-search span {
  color: var(--hia-muted);
  font-size: .82rem;
  font-weight: 700;
}

.hia-project-search input {
  background: var(--hia-surface);
  border: 1px solid var(--hia-border);
  border-radius: 6px;
  color: var(--hia-text);
  font: inherit;
  min-height: 2.25rem;
  padding: .45rem .6rem;
  width: 100%;
}

.hia-project-search input:focus-visible,
.hia-language-switch select:focus-visible {
  border-color: var(--hia-accent);
  outline: 3px solid var(--hia-color-focus-ring);
  outline-offset: 2px;
}

.hia-language-switch {
  display: grid;
  gap: .35rem;
  margin: 1rem 0;
}

.hia-theme-switch {
  display: grid;
  gap: .5rem;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  margin: 1rem 0;
}

.hia-theme-switch label {
  color: var(--hia-muted);
  display: grid;
  font-size: .82rem;
  font-weight: 700;
  gap: .3rem;
}

.hia-theme-switch select {
  background: var(--hia-surface);
  border: 1px solid var(--hia-border);
  border-radius: var(--hia-radius, 6px);
  color: var(--hia-text);
  min-width: 0;
  padding: .4rem .45rem;
  width: 100%;
}

.hia-language-switch label {
  color: var(--hia-muted);
  font-size: .82rem;
  font-weight: 700;
}

.hia-language-switch select {
  border: 1px solid var(--hia-border);
  border-radius: 6px;
  padding: .4rem .55rem;
  width: 100%;
}

.hia-main {
  max-width: 72rem;
  min-width: 0;
  width: 100%;
  padding: 2rem;
}

.hia-symbol {
  background: var(--hia-surface);
  border: 1px solid var(--hia-border);
  border-radius: var(--hia-radius, 6px);
  margin: 1rem 0;
  min-width: 0;
  padding: 1rem;
}

.hia-project-meta,
.hia-project-meta dd,
.hia-project-entry,
.hia-project-entry a {
  min-width: 0;
  overflow-wrap: anywhere;
}

.hia-symbol h2 {
  margin: 0 0 .5rem;
  /* <lang><zh-CN>长成员标识在单页与多页均可折行，不改变内容层级。</zh-CN><en>Wrap long member identifiers in document and project pages without changing content hierarchy.</en></lang> */
  overflow-wrap: anywhere;
}

.hia-kind {
  display: inline-block;
  border: 1px solid var(--hia-border);
  border-radius: 999px;
  color: var(--hia-muted);
  font-size: .78rem;
  padding: .05rem .45rem;
}

.hia-signature,
.hia-source-code {
  overflow-x: auto;
  border-radius: 6px;
  font-family: "Sarasa Mono SC", "Sarasa Fixed SC", "Noto Sans Mono CJK SC", "Source Han Mono SC", "Cascadia Code", "JetBrains Mono", "Fira Code", monospace;
}

.hia-signature {
  border: 1px solid var(--hia-border);
  padding: .5rem;
  /* <lang><zh-CN>长签名保留空白并在窄屏换行；源码预览仍沿用独立的原始排版。</zh-CN><en>Long signatures preserve whitespace and wrap on narrow screens; source previews retain their separate original formatting.</en></lang> */
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.hia-source-code {
  background: var(--hia-code-bg);
  color: var(--hia-code-text);
  padding: 1rem;
}

.hia-source-line {
  color: var(--hia-muted);
}

.hia-localized-text[hidden] {
  display: none;
}

.hia-fallback-badge {
  background: var(--hia-accent-soft);
  border-radius: 999px;
  color: var(--hia-accent);
  display: inline-block;
  font-size: .75rem;
  margin-left: .5rem;
  padding: .08rem .45rem;
}

.hia-i18n-fields,
.hia-source-section {
  border-top: 1px solid var(--hia-border);
  margin-top: 1rem;
  padding-top: 1rem;
}

.hia-i18n-fields h3,
.hia-source-section h3,
.hia-source-references h4 {
  margin: 0 0 .75rem;
}

.hia-i18n-field {
  display: grid;
  grid-template-columns: minmax(9rem, 14rem) minmax(0, 1fr);
  gap: .75rem;
  margin: .5rem 0;
}

.hia-i18n-field dt {
  color: var(--hia-muted);
  font-family: "Sarasa Mono SC", "Sarasa Fixed SC", "Noto Sans Mono CJK SC", "Source Han Mono SC", "Cascadia Code", "JetBrains Mono", "Fira Code", monospace;
  font-size: .85rem;
}

.hia-i18n-field dt,
.hia-i18n-field dd {
  min-width: 0;
  overflow-wrap: anywhere;
}

.hia-i18n-field dd {
  margin: 0;
}

.hia-source-preview,
.hia-source-fragment {
  margin: .75rem 0;
}

.hia-source-preview summary,
.hia-source-fragment summary {
  color: var(--hia-muted);
  cursor: pointer;
  font-family: "Sarasa Mono SC", "Sarasa Fixed SC", "Noto Sans Mono CJK SC", "Source Han Mono SC", "Cascadia Code", "JetBrains Mono", "Fira Code", monospace;
  font-size: .86rem;
  margin-bottom: .35rem;
}

.hia-source-unresolved {
  color: var(--hia-color-danger);
}

.hia-project-source-preview {
  margin-top: .75rem;
}

.hia-source-fetch-button,
.hia-source-reset-button,
.hia-project-secondary-action,
.hia-project-entry-link {
  appearance: none;
  border: 1px solid var(--hia-border);
  border-radius: 6px;
  cursor: pointer;
  font: inherit;
}

.hia-source-fetch-button,
.hia-source-reset-button,
.hia-project-secondary-action {
  background: var(--hia-surface);
  color: var(--hia-text);
  min-height: 2rem;
  padding: .35rem .65rem;
}

.hia-project-secondary-action {
  margin-top: .75rem;
  width: 100%;
}

.hia-source-fetch-button:hover,
.hia-source-reset-button:hover,
.hia-project-secondary-action:hover,
.hia-project-entry-link:hover {
  border-color: var(--hia-accent);
  color: var(--hia-accent);
}

.hia-project-entry-link {
  background: transparent;
  color: var(--hia-accent);
  max-width: 100%;
  min-width: 0;
  overflow-wrap: break-word;
  padding: .15rem .2rem;
  text-align: left;
}

details > summary:focus-visible,
.hia-project-entry-link:focus-visible,
.hia-project-secondary-action:focus-visible,
.hia-project-view-button:focus-visible,
.hia-source-fetch-button:focus-visible,
.hia-source-reset-button:focus-visible,
.hia-theme-switch select:focus-visible {
  outline: 3px solid var(--hia-color-focus-ring);
  outline-offset: 2px;
}

/* <lang><zh-CN>同级共享中性竖线，只有末行的 2px 折角结束该线。各行以首行文字为接点，换行不会移动接点。</zh-CN><en>Siblings share a neutral spine that ends at the last 2px elbow. Each junction follows the first line even when its label wraps.</en></lang> */
.hia-project-hierarchy-list {
  --hia-tree-guide: #7f95b2;
  --hia-tree-guide: light-dark(#7f95b2, #8198ba);
  --hia-tree-elbow: 2px;
  --hia-tree-step: var(--hia-tree-indent, .625rem);
  --hia-tree-toggle: .75rem;
  --hia-tree-hit: 1.5rem;
  --hia-tree-hit-inset: calc(var(--hia-tree-hit) - var(--hia-tree-toggle));
  --hia-tree-row: 1.875rem;
  --hia-tree-stem: calc(var(--hia-tree-toggle) / 2 - var(--hia-tree-step));
  --hia-tree-joint: calc(var(--hia-tree-row) / 2);
}

/* <lang><zh-CN>为根节点或紧缩缩进的分支留足点击区，避免被目录滚动边界裁切。</zh-CN><en>Keep the disclosure target inside the scrolling boundary for root entries and host-defined shallow steps.</en></lang> */
.hia-sidebar [data-hia-project-tree] > .hia-project-hierarchy-list {
  padding-inline-start: max(.25rem, calc(var(--hia-tree-hit-inset) - var(--hia-tree-step)));
}

.hia-sidebar [data-hia-project-tree] > .hia-project-hierarchy-list:has(> .hia-project-tree-entry-branch) {
  padding-inline-start: var(--hia-tree-hit-inset);
}

.hia-sidebar .hia-project-hierarchy-list > li,
.hia-project-hierarchy .hia-project-hierarchy-list > li {
  margin: 0;
  position: relative;
}

.hia-sidebar .hia-project-hierarchy-list .hia-project-hierarchy-list,
.hia-project-hierarchy .hia-project-hierarchy-list .hia-project-hierarchy-list {
  margin: 0;
  padding-inline-start: var(--hia-tree-step);
}

.hia-project-hierarchy-list .hia-project-hierarchy-list > li::before,
.hia-project-hierarchy-list .hia-project-hierarchy-list > li:has(~ li:not([hidden]))::after,
.hia-project-hierarchy-list details[open]:has(> .hia-project-hierarchy-list) > summary::after {
  border-inline-start: 1px solid var(--hia-tree-guide);
  content: "";
  pointer-events: none;
  position: absolute;
}

.hia-project-hierarchy-list .hia-project-hierarchy-list > li::before {
  border-block-end: 1px solid var(--hia-tree-guide);
  border-end-start-radius: var(--hia-tree-elbow);
  block-size: var(--hia-tree-joint);
  inline-size: calc(.25rem - var(--hia-tree-stem));
  inset-block-start: 0;
  inset-inline-start: var(--hia-tree-stem);
}

.hia-sidebar .hia-project-hierarchy-list .hia-project-hierarchy-list > li:not(:has(> details))::before {
  inline-size: calc(var(--hia-tree-toggle) + .25rem - var(--hia-tree-stem));
}

.hia-project-hierarchy-list .hia-project-hierarchy-list > li:has(~ li:not([hidden]))::after {
  inset-block: calc(var(--hia-tree-joint) - var(--hia-tree-elbow)) 0;
  inset-inline-start: var(--hia-tree-stem);
}

.hia-project-hierarchy-list details[open]:has(> .hia-project-hierarchy-list) > summary::after {
  inset-block: calc(var(--hia-tree-joint) + .375rem) 0;
  inset-inline-start: calc(var(--hia-tree-toggle) / 2 + var(--hia-tree-summary-inset, 0px));
}

.hia-project-hierarchy-list details > summary {
  cursor: pointer;
  display: grid;
  grid-template-columns: var(--hia-tree-toggle) minmax(0, 1fr);
  list-style: none;
  position: relative;
}

.hia-project-hierarchy-list details > summary::-webkit-details-marker {
  display: none;
}

.hia-project-tree-chevron {
  block-size: .4rem;
  border: solid currentColor;
  border-width: 0 1px 1px 0;
  color: var(--hia-muted);
  inline-size: .4rem;
  justify-self: center;
  margin-block-start: .7rem;
  transform: rotate(-45deg);
}

.hia-project-hierarchy-list details[open] > summary > .hia-project-tree-chevron {
  transform: rotate(45deg);
}

.hia-project-tree-label {
  align-items: start;
  display: grid;
  gap: .25rem;
  grid-template-columns: .875rem minmax(0, 1fr);
  min-block-size: var(--hia-tree-row);
  min-inline-size: 0;
  padding: .25rem;
}

.hia-project-hierarchy-list summary > .hia-project-tree-label {
  padding-inline-start: calc(.25rem + 1px);
}

.hia-project-tree-label > span:last-child {
  min-inline-size: 0;
  overflow-wrap: break-word;
}

.hia-project-tree-icon {
  align-self: start;
  background: var(--hia-accent-soft);
  border-radius: 4px;
  color: var(--hia-accent);
  display: grid;
  font: 700 .64rem/1 ui-monospace, monospace;
  min-block-size: .875rem;
  margin-block-start: .25rem;
  place-items: center;
}

.hia-project-tree-icon::before { content: "·"; }
.hia-project-tree-icon:is([data-hia-tree-kind="view"], [data-hia-tree-kind="assembly"], [data-hia-tree-kind="project"])::before { content: "▣"; }
.hia-project-tree-icon:is([data-hia-tree-kind="namespace"], [data-hia-tree-kind="source-root"], [data-hia-tree-kind="module"])::before { content: "▸"; }
.hia-project-tree-icon[data-hia-tree-kind="type"]::before { content: "T"; }
.hia-project-tree-icon:is([data-hia-tree-kind="surface"], [data-hia-tree-symbol^="aspnet:"])::before { content: "↗"; }
.hia-project-tree-icon[data-hia-tree-symbol="dotnet:m"]::before { content: "m"; }
.hia-project-tree-icon[data-hia-tree-symbol="dotnet:p"]::before { content: "p"; }
.hia-project-tree-icon[data-hia-tree-kind="source-file"]::before { content: "‹›"; }
/* JavaDoc 复用 B2 尺寸与分支布局。 JavaDoc uses B2 dimensions and connector layout. */
.hia-project-tree-icon[data-hia-tree-symbol^="java:"][data-hia-tree-kind="assembly"]::before { content: "M"; }
.hia-project-tree-icon[data-hia-tree-symbol^="java:"][data-hia-tree-kind="namespace"]::before { content: "P"; }
.hia-java-summary-origin { padding: .55rem .75rem; border-inline-start: 3px solid var(--hia-accent); background: color-mix(in srgb, var(--hia-accent) 9%, transparent); overflow-wrap: anywhere; }
.hia-java-summary-origin strong { margin-inline-end: .35rem; }

/* <lang><zh-CN>Python 使用已确认 B2 尺寸；图标与角色文案单独呈现。</zh-CN><en>Python keeps the confirmed B2 metrics and adds language-specific icons and labels.</en></lang> */
.hia-project-tree-icon[data-hia-tree-symbol="python-package"]::before { content: "P"; }
.hia-project-tree-icon[data-hia-tree-symbol="python-module"]::before { content: "M"; }
.hia-project-tree-icon[data-hia-tree-symbol="python-class"]::before { content: "C"; }
.hia-project-tree-icon[data-hia-tree-symbol="python-re-export"]::before { content: "↪"; }
.hia-project-tree-icon[data-hia-tree-symbol="python-method"]::before { content: "m"; }
[data-hia-python-export] dl, [data-hia-python-source] dl { display: grid; grid-template-columns: minmax(5.1rem, .24fr) minmax(0, 1fr); gap: .4rem .75rem; margin: .4rem 0; }
[data-hia-python-export] dd, [data-hia-python-source] dd { margin: 0; min-inline-size: 0; overflow-wrap: anywhere; }
[data-hia-python-source] { padding: .8rem; border: 1px solid var(--hia-border); border-radius: 9px; background: var(--hia-surface); }
[data-hia-python-source] > p:first-child { margin: 0; font-weight: 650; }
[data-hia-site-navigation] [data-hia-source-locale] { display: none; }

.hia-project-tree-icon[data-hia-tree-symbol="dotnet:m"] {
  background: light-dark(#ede7fa, #372854);
  color: light-dark(#57349a, #e1caff);
}

.hia-project-tree-icon[data-hia-tree-symbol="dotnet:p"] {
  background: light-dark(#f8edce, #4c390f);
  color: light-dark(#654900, #ffe1a0);
}

.hia-project-hierarchy-list .hia-project-entry-link {
  border: 1px solid transparent;
  border-radius: 6px;
  display: block;
  inline-size: 100%;
  line-height: inherit;
  min-block-size: var(--hia-tree-row);
  padding: 0;
}

/* <lang><zh-CN>叶节点与纯文字关系保留箭头列，让同级标题对齐。</zh-CN><en>Reserve the chevron column on leaves and text-only relations to align sibling labels.</en></lang> */
.hia-sidebar .hia-project-hierarchy-list > li > .hia-project-tree-label,
.hia-project-hierarchy-list > li > .hia-project-entry-link:not(.hia-project-tree-open) {
  inline-size: calc(100% - var(--hia-tree-toggle));
  margin-inline-start: var(--hia-tree-toggle);
}

.hia-sidebar .hia-project-hierarchy-list > li > .hia-project-tree-label {
  padding-inline-start: calc(.25rem + 1px);
}

/* <lang><zh-CN>向左扩展原生收展区，再把箭头、标题占位与导线放回原列。</zh-CN><en>Extend the native disclosure target to the left, then align its chevron, label spacer, and guide with the original columns.</en></lang> */
.hia-project-tree-entry-branch > details > summary {
  --hia-tree-summary-inset: var(--hia-tree-hit-inset);
  margin-inline-start: calc(-1 * var(--hia-tree-summary-inset));
  padding-inline-start: var(--hia-tree-summary-inset);
}
.hia-project-tree-entry-branch > details > summary > .hia-project-tree-label {
  padding: calc(.25rem + 1px);
  visibility: hidden;
}

.hia-project-tree-entry-branch > .hia-project-tree-open {
  font-weight: 700;
  inset-block-start: 0;
  inset-inline-start: var(--hia-tree-toggle);
  inline-size: calc(100% - var(--hia-tree-toggle));
  position: absolute;
  z-index: 1;
}

.hia-project-hierarchy-list .hia-project-entry-link:hover,
.hia-project-hierarchy-list .hia-project-entry-link[aria-current="page"] {
  background: var(--hia-accent-soft);
  border-color: var(--hia-color-border);
  color: var(--hia-accent);
}

.hia-project-hierarchy-list .hia-project-entry-link[aria-current="page"],
.hia-project-hierarchy-list summary {
  font-weight: 700;
}

.hia-project-hierarchy-list details[data-hia-active-ancestor="true"] > summary {
  color: var(--hia-accent);
}

.hia-project-hierarchy-list .hia-project-entry-link:focus-visible,
.hia-project-hierarchy-list summary:focus-visible {
  outline-offset: -2px;
}

.hia-project-tree-entry-branch > details > summary:focus-visible {
  outline: none;
}

.hia-project-tree-entry-branch > details > summary:focus-visible::before {
  border: 2px solid var(--hia-color-focus-ring);
  border-radius: 4px;
  block-size: var(--hia-tree-row);
  content: "";
  inline-size: var(--hia-tree-hit);
  inset-block-start: 0;
  inset-inline-start: 0;
  pointer-events: none;
  position: absolute;
}

@media (forced-colors: active) {
  .hia-project-hierarchy-list { --hia-tree-guide: CanvasText; }
  .hia-project-hierarchy-list .hia-project-entry-link[aria-current="page"] { border-color: Highlight; }
}

.hia-project-loading,
.hia-project-load-error {
  color: var(--hia-muted);
}

.hia-project-load-error {
  border-left: 3px solid var(--hia-color-danger);
  padding-left: .75rem;
}

.hia-source-actions {
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
  margin-top: .75rem;
}

.hia-source-actions button {
  appearance: none;
  background: var(--hia-accent);
  border: 1px solid var(--hia-accent);
  border-radius: 6px;
  color: var(--hia-color-accent-contrast);
  cursor: pointer;
  font: inherit;
  font-size: .86rem;
  min-height: 2rem;
  padding: .35rem .65rem;
}

.hia-source-actions button:hover {
  background: var(--hia-color-accent-hover);
  border-color: var(--hia-color-accent-hover);
  color: var(--hia-color-accent-contrast);
}

.hia-project-source-map-list {
  margin: .35rem 0 0;
  padding-left: 1rem;
}

.hia-project-groups h3 {
  color: var(--hia-muted);
  font-size: .82rem;
  margin: .75rem 0 .25rem;
}

.hia-project-group-list {
  list-style: none;
  padding-left: 0;
}

.hia-project-group-list li {
  align-items: baseline;
  display: flex;
  gap: .75rem;
  justify-content: space-between;
}

.hia-project-group-list strong {
  color: var(--hia-muted);
  font-size: .78rem;
}

.hia-project-relation-list {
  display: grid;
  gap: .5rem;
  list-style: none;
  padding-left: 0;
}

.hia-project-relation-list li {
  border-top: 1px solid var(--hia-border);
  display: grid;
  gap: .2rem;
  padding-top: .5rem;
}

.hia-project-relation-list small {
  color: var(--hia-muted);
  overflow-wrap: anywhere;
}

.hia-project-empty {
  color: var(--hia-muted);
  padding: 1rem;
}

.hia-project-topic-header {
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: .45rem;
}

.hia-project-topic-header h2 {
  flex: 1 1 100%;
}

.hia-project-topic-section {
  border-top: 1px solid var(--hia-border);
  margin-top: 1rem;
  padding-top: 1rem;
}

.hia-project-topic-section > summary,
.hia-project-member-card > summary {
  cursor: pointer;
  font-weight: 700;
  padding: .25rem 0;
}

.hia-project-topic-section > .hia-project-topic-section-body,
.hia-project-member-card > .hia-project-member-card-body {
  padding-top: .65rem;
}

.hia-project-member-card {
  border: 1px solid var(--hia-border);
  border-left: 3px solid var(--hia-accent);
  border-radius: var(--hia-radius, 6px);
  padding: .5rem .75rem;
}

.hia-project-topic-section > h3 {
  margin: 0 0 .65rem;
}

.hia-project-member-topics {
  display: grid;
  gap: .75rem;
}

.hia-project-member-topics > .hia-project-topic {
  border-left: 3px solid var(--hia-accent-soft);
  margin: 0;
}

.hia-project-unavailable {
  color: var(--hia-muted);
  font-style: italic;
}

@media (forced-colors: active) {
  /* <lang><zh-CN>第二个 selector 与 skin/scheme rule 等 specificity，且后声明，保证系统颜色真正覆盖主题 token。</zh-CN><en>The second selector matches the skin/scheme rule specificity and appears later so system colors actually override theme tokens.</en></lang> */
  :root,
  :root[data-hia-skin][data-hia-scheme] {
    --hia-color-canvas: Canvas;
    --hia-color-surface: Canvas;
    --hia-color-surface-muted: Canvas;
    --hia-color-border: CanvasText;
    --hia-color-text: CanvasText;
    --hia-color-text-muted: CanvasText;
    --hia-color-accent: LinkText;
    --hia-color-accent-contrast: Canvas;
    --hia-color-accent-soft: Canvas;
    --hia-color-accent-hover: LinkText;
    --hia-color-focus-ring: Highlight;
    --hia-color-code-background: Canvas;
    --hia-color-code-text: CanvasText;
    --hia-color-danger: MarkText;
  }
}

@media print {
  /* <lang><zh-CN>显式匹配 skin/scheme specificity，避免打印仍继承暗色画布。</zh-CN><en>Explicitly match skin/scheme specificity so print output cannot retain a dark canvas.</en></lang> */
  :root,
  :root[data-hia-skin][data-hia-scheme] {
    color-scheme: only light;
    --hia-color-canvas: #ffffff;
    --hia-color-surface: #ffffff;
    --hia-color-surface-muted: #ffffff;
    --hia-color-border: #000000;
    --hia-color-text: #000000;
    --hia-color-text-muted: #222222;
    --hia-color-accent: #000000;
    --hia-color-accent-contrast: #ffffff;
    --hia-color-accent-soft: #ffffff;
    --hia-color-code-background: #ffffff;
    --hia-color-code-text: #000000;
  }

  body,
  .hia-shell {
    background: #ffffff;
    color: #000000;
  }

  .hia-shell {
    display: block;
  }

  .hia-sidebar,
  .hia-project-split-site .hia-sidebar {
    border: 0;
    height: auto;
    max-height: none;
    overflow: visible;
    padding: 0;
    position: static;
  }

  .hia-main {
    max-width: none;
    padding: 0;
  }

  .hia-language-switch,
  .hia-theme-switch,
  .hia-project-search,
  .hia-project-secondary-action,
  .hia-project-views,
  .hia-source-actions {
    display: none !important;
  }

  details:not([open]) > *:not(summary) {
    display: block !important;
  }

  details > summary {
    color: #000000;
  }

  a {
    color: #000000;
    text-decoration: underline;
  }
}

@media (max-width: 760px) {
  .hia-shell {
    display: block;
  }

  /* <lang><zh-CN>窄屏把长字段键与正文改为单列，避免术语键撑大页面。</zh-CN><en>Stack long field keys and bodies on narrow screens so terminology keys cannot widen the page.</en></lang> */
  .hia-i18n-field {
    grid-template-columns: minmax(0, 1fr);
  }

  .hia-sidebar {
    border-right: 0;
    border-bottom: 1px solid var(--hia-border);
  }

  .hia-project-split-site .hia-sidebar {
    height: auto;
    max-height: 48vh;
    position: static;
  }

  .hia-main {
    padding: 1rem;
  }
}
`.trim();

/**
 * @lang zh-CN 默认主题的最小语言切换运行脚本。
 * @lang en Minimal locale-switch runtime script for the default theme.
 */
export const DEFAULT_THEME_JS = `
(() => {
  document.documentElement.dataset.hiaTheme = "default";

  const skinIds = ${JSON.stringify(PORTAL_THEME_SKIN_IDS)};
  const schemes = ${JSON.stringify(PORTAL_THEME_SCHEMES)};
  const skinControl = document.querySelector("[data-hia-skin-control]");
  const schemeControl = document.querySelector("[data-hia-scheme-control]");
  const skinStorageKey = "hia-doc.portal.skin";
  const schemeStorageKey = "hia-doc.portal.scheme";

  function readPreference(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function writePreference(key, value) {
    try { localStorage.setItem(key, value); } catch { /* <lang><zh-CN>偏好持久化是可选增强。</zh-CN><en>Preference persistence is optional.</en></lang> */ }
  }

  function applyThemeSelection(skin, scheme, persist) {
    // <lang><zh-CN>未知存储值 fail closed 到构建期默认，不允许注入任意 data attribute。</zh-CN><en>Unknown stored values fail closed to build defaults and cannot inject arbitrary data attributes.</en></lang>
    const selectedSkin = skinIds.includes(skin) ? skin : "portal.classic";
    const selectedScheme = schemes.includes(scheme) ? scheme : "system";
    document.documentElement.dataset.hiaSkin = selectedSkin;
    document.documentElement.dataset.hiaScheme = selectedScheme;
    if (skinControl) skinControl.value = selectedSkin;
    if (schemeControl) schemeControl.value = selectedScheme;
    if (persist) {
      writePreference(skinStorageKey, selectedSkin);
      writePreference(schemeStorageKey, selectedScheme);
    }
  }

  // <lang><zh-CN>本地阅读偏好覆盖构建默认，但永不进入 profile、manifest 或 search index。</zh-CN><en>Local reading preferences override build defaults but never enter profiles, manifests, or search indexes.</en></lang>
  const initialSkin = readPreference(skinStorageKey) || document.documentElement.dataset.hiaSkin || "portal.classic";
  const initialScheme = readPreference(schemeStorageKey) || document.documentElement.dataset.hiaScheme || "system";
  applyThemeSelection(initialSkin, initialScheme, false);
  skinControl?.addEventListener("change", () => applyThemeSelection(skinControl.value, schemeControl?.value || initialScheme, true));
  schemeControl?.addEventListener("change", () => applyThemeSelection(skinControl?.value || initialSkin, schemeControl.value, true));

  const control = document.querySelector("[data-hia-locale-control]");
  const localizedBlocks = Array.from(document.querySelectorAll("[data-hia-locale]"));

  function applyLocale(locale) {
    document.documentElement.lang = locale;

    for (const block of localizedBlocks) {
      block.hidden = block.getAttribute("data-hia-locale") !== locale;
    }
  }

  if (control) {
    applyLocale(control.value);
    control.addEventListener("change", () => applyLocale(control.value));
  }
})();
`.trim();
