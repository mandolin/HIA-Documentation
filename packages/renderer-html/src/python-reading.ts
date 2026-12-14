/**
 * @file
 * @lang zh-CN Python 已证层级、导出与源码事实的内部阅读投影。
 * @lang en Internal reading projection of proved Python hierarchy, exports, and coordinates.
 */
import type { RenderProjectEntry, RenderProjectNavigationTreeNode, RenderProjectSourcePreviewRef } from "./index.js";

/**
 * @lang zh-CN 每种位置的来源角色与标签。
 * @lang en Provenance roles and labels for source positions.
 */
export const PYTHON_SOURCE_LABELS = {
  "re-export": ["导出语句", "Export statement"],
  definition: ["实际定义", "Definition"],
  docstring: ["文档字符串", "Docstring"],
  decorator: ["装饰器", "Decorator"]
} as const;

/**
 * @lang zh-CN Python 单个已定位位置，正文只来自已授权的宿主准备阶段。
 * @lang en One located Python position; text can only come from the authorized host preparation stage.
 */
export interface PythonReadingPoint {
  role: keyof typeof PYTHON_SOURCE_LABELS;
  path: string;
  line: number;
  column?: number;
  preview?: RenderProjectSourcePreviewRef;
}

/**
 * @lang zh-CN 仅用于 HTML 的已证阅读事实。
 * @lang en Verified facts used for HTML reading only.
 */
export interface PythonProjectReading {
  qualifiedName: string;
  documentKey?: string;
  targetSymbolId?: string;
  points?: PythonReadingPoint[];
}

/**
 * @lang zh-CN PythonDoc 现有符号类别标签。
 * @lang en Labels for existing PythonDoc symbol kinds.
 */
export const PYTHON_KIND_LABELS: Readonly<Record<string, readonly [string, string]>> = {
  "python-package": ["包", "Package"],
  "python-module": ["模块", "Module"],
  "python-class": ["类", "Class"],
  "python-function": ["函数", "Function"],
  "python-async-function": ["异步函数", "Async function"],
  "python-method": ["方法", "Method"],
  "python-staticmethod": ["静态方法", "Static method"],
  "python-classmethod": ["类方法", "Class method"],
  "python-property": ["属性", "Property"],
  "python-re-export": ["转导出", "Re-export"]
};

/**
 * @lang zh-CN 构建本作用域的无歧义目标。未限定文档使用来源键，避免同名路径跨文档误合并。
 * @lang en Index unambiguous targets within one scope, using owner document keys for unscoped data.
 */
export function indexPythonReading(entries: RenderProjectEntry[]) {
  const targets = new Map<string, RenderProjectEntry | null>();
  const parents = new Map<string, RenderProjectEntry>();
  const children = new Map<string, RenderProjectEntry[]>();
  const aliases = new Map<string, RenderProjectEntry[]>();
  const key = (entry: RenderProjectEntry, id: string) => JSON.stringify([
    entry.view, entry.identityScope ?? null,
    entry.identityScope ? null : entry.pythonReading?.documentKey ?? entry.input?.path ?? null, id
  ]);
  for (const entry of entries) {
    if (!entry.pythonReading || !entry.symbolId) continue;
    const identity = key(entry, entry.symbolId);
    targets.set(identity, targets.has(identity) ? null : entry);
  }
  const lookup = (entry: RenderProjectEntry, symbol: string | undefined) =>
    symbol ? targets.get(key(entry, symbol)) ?? undefined : undefined;
  for (const entry of entries) {
    if (!entry.pythonReading) continue;
    // <lang><zh-CN>只接受符合已确认结构的显式上级，包层循环在下一步移除。</zh-CN><en>Accept only explicit compatible parents; package cycles are removed in the next pass.</en></lang>
    const parent = lookup(entry, entry.hierarchy?.parentSymbolId);
    const isMember = ["python-method", "python-staticmethod", "python-classmethod", "python-property"].includes(entry.kind);
    if (parent && parent !== entry && (isMember ? parent.kind === "python-class"
      : entry.kind === "python-package" || entry.kind === "python-module" ? parent.kind === "python-package"
      : parent.kind === "python-package" || parent.kind === "python-module")) parents.set(entry.id, parent);
    const target = entry.kind === "python-re-export" ? lookup(entry, entry.pythonReading.targetSymbolId) : undefined;
    if (target && target !== entry && target.kind !== "python-re-export") {
      const items = aliases.get(target.id) ?? [];
      items.push(entry);
      aliases.set(target.id, items);
    }
  }
  for (const id of parents.keys()) {
    const seen = new Set([id]);
    let parent = parents.get(id);
    while (parent && !seen.has(parent.id)) {
      seen.add(parent.id);
      parent = parents.get(parent.id);
    }
    if (parent) for (const item of seen) parents.delete(item);
  }
  for (const entry of entries) {
    const parent = parents.get(entry.id);
    if (parent) {
      const items = children.get(parent.id) ?? [];
      items.push(entry);
      children.set(parent.id, items);
    }
  }
  return { lookup, parents, children, aliases, roots: entries.filter(entry => entry.pythonReading && !parents.has(entry.id)) };
}

/**
 * @lang zh-CN 保留目录身份并借用 B2 的现有节点种类。
 * @lang en Preserve tree identities and reuse the existing B2 node kinds.
 */
export function pythonTreeKind(entry: RenderProjectEntry): RenderProjectNavigationTreeNode["kind"] {
  switch (entry.kind) {
    case "python-package": return "namespace";
    case "python-module": return "source-root";
    case "python-class": return "type";
    default: return "entry";
  }
}

/**
 * @lang zh-CN 根据已证归属生成 B2 目录输入。
 * @lang en Build B2 directory input from verified ownership.
 */
export function collectPythonNavigationTree(index: ReturnType<typeof indexPythonReading>): RenderProjectNavigationTreeNode[] {
  function node(entry: RenderProjectEntry): RenderProjectNavigationTreeNode {
    const children = (index.children.get(entry.id) ?? []).map(node);
    return {
      id: "entry:" + entry.id,
      kind: pythonTreeKind(entry),
      label: entry.name,
      entryCount: 1 + children.reduce((sum, child) => sum + child.entryCount, 0),
      views: [entry.view],
      entryId: entry.id,
      ...(entry.symbolId ? { symbolId: entry.symbolId } : {}),
      ...(children.length ? { children } : {})
    };
  }
  return index.roots.map(node);
}

/**
 * @lang zh-CN 区分同条目的各位置和原通用源码映射键。
 * @lang en Keep a point's resource key distinct from the legacy primary source key.
 */
export function pythonPointAssetKey(entryId: string, index: number): string {
  return JSON.stringify(["python-position", entryId, index]);
}
