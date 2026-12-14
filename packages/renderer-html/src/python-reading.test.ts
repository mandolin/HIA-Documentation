/**
 * @file
 * @lang zh-CN Python 阅读的路径、作用域和授权范围回归。
 * @lang en Regressions for Python reading routes, scope and source authorization.
 */
import { describe, expect, it } from "vitest";
import { renderProjectHtmlDocument, type RenderProjectEntry } from "./index.js";

describe("Python Portal reading", () => {
  const view = "other" as const;
  const alias: RenderProjectEntry = {
    id: "catalog-read-book", name: "read_book", kind: "python-re-export", view, symbolId: "python:catalog.read_book",
    identityScope: "owns-catalog", hierarchy: { parentSymbolId: "python:catalog" },
    pythonReading: {
      qualifiedName: "catalog.read_book", targetSymbolId: "python:catalog.reader.read_book",
      points: [
        { role: "re-export", path: "catalog/__init__.py", line: 6, column: 21,
          preview: { content: "from .reader import read_book", range: { start: { line: 6 }, end: { line: 6 } } } },
        { role: "definition", path: "catalog/reader.py", line: 4, column: 1 },
        { role: "docstring", path: "catalog/reader.py", line: 5, column: 5,
          preview: { content: "wrong line", range: { start: { line: 8 }, end: { line: 8 } } } }
      ]
    }
  };
  const target: RenderProjectEntry = {
    ...alias, id: "catalog-reader-read-book", kind: "python-function", symbolId: "python:catalog.reader.read_book",
    pythonReading: { qualifiedName: "catalog.reader.read_book" }, hierarchy: { parentSymbolId: "python:catalog.reader" }
  };
  const packageEntry: RenderProjectEntry = {
    ...alias, id: "catalog-package", name: "catalog", kind: "python-package", symbolId: "python:catalog",
    pythonReading: { qualifiedName: "catalog" }, hierarchy: {}
  };
  const moduleEntry: RenderProjectEntry = {
    ...packageEntry, id: "catalog-module", name: "reader", kind: "python-module", symbolId: "python:catalog.reader",
    pythonReading: { qualifiedName: "catalog.reader" }, hierarchy: { parentSymbolId: "python:catalog" }
  };
  const project = { name: "Catalogue", locales: ["en", "zh-CN"], defaultLocale: "en" };

  it("retains canonical routes and localizes authorized source lines", () => {
    const rendered = renderProjectHtmlDocument({ project, entries: [alias, target, packageEntry, moduleEntry] },
      { locale: "en", projectSite: { uiLocale: "en", informationArchitecture: { contentGrouping: "entry", loadingStrategy: "lazy", memberPlacement: "separate" }, source: { presentation: "link" } } });
    const files = new Map(rendered.files.map((file) => [file.path, file.contents]));
    const index = JSON.parse(files.get("project-index.json")!);
    const get = (id: string) => index.entries.find((entry: { id: string }) => entry.id === id);
    const canonical = get(alias.id).noScriptPagePath;
    const chinese = canonical.replace("pages/", "pages/zh-CN/");
    const html = files.get(chinese)!;
    expect(files.has(canonical)).toBe(true);
    expect(html).toContain("data-hia-python-static-tree");
    expect(html).toContain("实际定义");
    expect(html).toContain(get(target.id).noScriptPagePath.split("/").at(-1)!);
    expect(html).not.toContain("<script");
    expect(html).toContain("catalog/reader.py:4:1");
    expect(html.match(/data-hia-python-source-link/gu)).toHaveLength(1);
    const source = rendered.files.find(file => file.path.endsWith(".L6.zh-CN.html"))!;
    expect(source.contents).toContain('id="L6"');
    expect(source.contents).toContain(".L6.en.html#L6");
    expect(source.contents).toContain("../" + chinese + "#" + alias.id + "--source");
    expect(rendered.files.some(file => file.contents.includes("wrong line"))).toBe(false);
    expect(files.get("project-index.json")).not.toContain("pythonReading");
  });

  it("preserves the originating entry when two entries share a source line", () => {
    const anchor = {
      role: "definition" as const, path: "catalog/reader.py", line: 4,
      preview: { content: "def read_book():", range: { start: { line: 4 }, end: { line: 4 } } }
    };
    const entries = [alias, target].map(entry => ({
      ...entry, pythonReading: { ...entry.pythonReading!, points: [anchor] }
    }));
    const files = renderProjectHtmlDocument({ project, entries }, { projectSite: { source: { presentation: "link" } } }).files;
    const viewers = files.filter(file => file.path.endsWith(".L4.en.html"));
    expect(viewers).toHaveLength(2);
    for (const owner of [alias.id, target.id]) {
      const own = viewers.find(file => file.contents.includes("#" + owner + "--source"));
      expect(own?.contents.match(/--source"/gu)).toHaveLength(1);
    }
    expect(files.filter(file => file.path.startsWith("sources/") && file.path.endsWith(".txt"))).toHaveLength(1);
  });

  it("refuses cross-scope definitions and renders useful position-only states", () => {
    const rendered = renderProjectHtmlDocument({ project, entries: [alias, { ...target, identityScope: "other" }] },
      { locale: "en", projectSite: { source: { presentation: "none" } } });
    const files = new Map(rendered.files.map((file) => [file.path, file.contents]));
    const index = JSON.parse(files.get("project-index.json")!);
    const html = files.get(index.entries.find((entry: { id: string }) => entry.id === alias.id).noScriptPagePath)!;
    expect(html).toContain("no verified definition link");
    expect(html).toContain("Known location");
    expect(html).not.toContain("data-hia-python-source-link");
    expect(rendered.files.filter(file => file.path.startsWith("sources/"))).toHaveLength(0);
  });

  it("lists actual parent and child declarations in the B2 tree", () => {
    const output = renderProjectHtmlDocument({ project, entries: [alias, target, packageEntry, moduleEntry] });
    const index = JSON.parse(output.files.find(file => file.path === "project-index.json")!.contents);
    const [root] = index.navigationTree[0].children;
    expect(root.entryId).toBe(packageEntry.id);
    expect(root.children.map((item: { entryId: string }) => item.entryId)).toEqual([alias.id, moduleEntry.id]);
    expect(root.children[1].children[0].entryId).toBe(target.id);
  });
});
