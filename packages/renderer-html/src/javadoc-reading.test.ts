
import { describe, expect, it } from "vitest";
import { renderProjectHtmlDocument, type RenderProjectEntry } from "./index.js";

/**
 * @lang zh-CN 相同符号在不同工件或作用域不可作为引用目标，真实静态入口保留独立源码行页。
 * @lang en A matching symbol in another artifact or scope cannot be a target; the real static entry keeps a separate source-line page.
 */
describe("JavaDoc project reading", () => {
  it.each(["en", "zh-CN"] as const)("keeps scoped links and ordinary no-script routes in %s", (uiLocale) => {
    const input = { kind: "hia-document" as const, path: "java.json" };
    const module: RenderProjectEntry = {
      id: "java-module-original", name: "java.base", kind: "java-module", symbolId: "java:base:base",
      identityScope: "release-a", input, view: "other", javaReading: {}
    };
    const pkg: RenderProjectEntry = {
      ...module, id: "java-package-original", name: "java.util", kind: "java-package", symbolId: "util",
      hierarchy: { parentSymbolId: module.symbolId }
    };
    const owner: RenderProjectEntry = {
      ...module, id: "java-list-original", name: "List<E>", kind: "java-type", symbolId: "list",
      hierarchy: { parentSymbolId: pkg.symbolId }
    };
    const donor: RenderProjectEntry = {
      ...module, id: "java-donor-original", name: "get(int)", kind: "java-method", symbolId: "get",
      hierarchy: { parentSymbolId: owner.symbolId }
    };
    const otherArtifact: RenderProjectEntry = {
      ...donor, id: "java-external-original", symbolId: "extern", input: { ...input, path: "external.json" }
    };
    const member: RenderProjectEntry = {
      ...module, id: "java-member-original", name: "read(int)", kind: "java-method", symbolId: "read",
      summary: "Returns the requested element.", signature: "public E read(int index)",
      hierarchy: { parentSymbolId: owner.symbolId },
      javaReading: { summaryOrigin: donor.symbolId, referenceIds: ["get", "extern"] },
      source: {
        path: "java/List.java", language: "java",
        range: { start: { line: 23, column: 1 }, end: { line: 23, column: 16 } },
        preview: { content: "/** Public Java sample. */" }
      }
    };
    const rendered = renderProjectHtmlDocument({
      project: { name: "Java fixture", defaultLocale: "en", locales: ["en", "zh-CN"] },
      entries: [module, pkg, owner, donor, otherArtifact, member]
    }, { locale: uiLocale, projectSite: { uiLocale, source: { presentation: "link" } } });
    const index = JSON.parse(rendered.files.find(file => file.path === "project-index.json")!.contents);
    const get = (id: string) => index.entries.find((entry: { id: string }) => entry.id === id);
    const memberPage = rendered.files.find(file => file.path === get(member.id).noScriptPagePath)!.contents;
    const donorPage = get(donor.id).noScriptPagePath.split("/").at(-1);
    expect(memberPage).toContain(uiLocale === "zh-CN" ? "摘要继承自" : "Summary inherited from");
    expect(memberPage).toContain(`./${donorPage}#${donor.id}`);
    expect(memberPage).not.toContain(get(otherArtifact.id).noScriptPagePath.split("/").at(-1));
    expect(memberPage).toContain("data-hia-java-static-tree");
    expect(memberPage).toContain('id="java-member-original--source"');
    expect(memberPage).toContain('aria-current="page"');
    expect(memberPage).toContain('<html lang="' + uiLocale + '"');
    const tree = index.navigationTree.find((item: { label: string }) => item.label === "JavaDoc");
    const root = tree.children.find((item: { entryId: string }) => item.entryId === module.id);
    expect(root.children[0].entryId).toBe(pkg.id);
    expect(root.children[0].children[0].entryId).toBe(owner.id);
    expect(root.children[0].children[0].children.map((item: { entryId: string }) => item.entryId)).toContain(member.id);
    const source = rendered.files.find(file => file.path.startsWith("sources/") && file.path.endsWith(".L23.html"))!;
    expect(source.contents).toContain('id="L23"');
    expect(source.contents).toContain(`../${get(member.id).noScriptPagePath}#${member.id}`);
    expect(source.contents).not.toContain("<script");
  });
});
