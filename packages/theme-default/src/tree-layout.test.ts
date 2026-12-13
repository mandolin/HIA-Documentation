/**
 * @file
 * @lang zh-CN 固定深层树标签、折叠和打开入口的CSS边界；真实尺寸另由浏览器复核。
 * @lang en Guards CSS boundaries for deep-tree labels, disclosure and open actions; browser checks cover actual geometry.
 */
import { describe, expect, it } from "vitest";
import { DEFAULT_THEME_CSS } from "./index.js";

/** @lang zh-CN 提取单一选择器规则，避免其它正文样式使断言误通过。 @lang en Extracts one selector rule so unrelated prose styles cannot satisfy assertions. */
function rule(selector: string): string {
  // <lang><zh-CN>选择器按字面定位；本检查不执行或修改CSS。</zh-CN><en>Locate the literal selector without executing or mutating CSS.</en></lang>
  const start = DEFAULT_THEME_CSS.indexOf(`\n${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return DEFAULT_THEME_CSS.slice(start, DEFAULT_THEME_CSS.indexOf("}", start) + 1);
}

describe("Portal deep-tree layout", () => {
  it("allocates a wider sidebar with smaller padding and shrinkable links", () => {
    expect(rule(".hia-shell")).toContain("minmax(15rem, 20rem)");
    expect(rule(".hia-sidebar")).toContain("padding: 1rem;");
    expect(rule(".hia-sidebar nav a")).toContain("min-width: 0;");
  });

  it("keeps text and native disclosure independently usable on a narrow tree", () => {
    const summary = rule(".hia-project-hierarchy-list details > summary");
    expect(summary).toContain("minmax(0, 1fr)");
    expect(summary).not.toContain("overflow-wrap: anywhere");
    expect(rule(".hia-project-tree-label > span:last-child")).toContain("min-inline-size: 0;");
    expect(rule(".hia-project-tree-label > span:last-child")).toContain("overflow-wrap: break-word;");
    expect(rule(".hia-project-tree-entry-branch > .hia-project-tree-open")).toContain("inset-inline-start: var(--hia-tree-toggle);");
    expect(rule(".hia-project-tree-entry-branch > details > summary:focus-visible::before")).toContain("var(--hia-color-focus-ring)");
  });

  it("preserves compact indentation and limits guides to the visible sibling range", () => {
    const guides = rule(".hia-project-hierarchy-list");
    expect(DEFAULT_THEME_CSS).toContain("--hia-tree-indent: .6rem;");
    expect(DEFAULT_THEME_CSS).toContain("padding-left: var(--hia-tree-indent);");
    expect(DEFAULT_THEME_CSS).toContain("min-width: 8rem;");
    expect(rule(".hia-sidebar [data-hia-project-tree]")).toContain("overflow-x: auto;");
    expect(guides).toContain("--hia-tree-elbow: 2px;");
    expect(guides).toContain("light-dark(#7f95b2, #8198ba)");
    expect(rule(".hia-project-hierarchy-list .hia-project-hierarchy-list > li::before"))
      .toContain("border-end-start-radius: var(--hia-tree-elbow);");
    expect(rule(".hia-project-hierarchy-list .hia-project-hierarchy-list > li:has(~ li:not([hidden]))::after"))
      .toContain("inset-block: calc(var(--hia-tree-joint) - var(--hia-tree-elbow)) 0;");
  });
});
