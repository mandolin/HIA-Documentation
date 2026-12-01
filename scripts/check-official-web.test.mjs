/**
 * @lang zh-CN 官网公开边界回归反例：品牌、编码泄漏、语言与路由拒绝，不依赖网络。
 * @lang en Website boundary regression cases for branding, encoded leaks, and rejected locales/routes; no network.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import { assertPublicText } from "./check-official-web.mjs";
import { href, route, apiReferenceHref, apiReferenceBase, manualKinds } from "../site/src/lib/routes.mjs";
import { createGeneratedSiteNavigation } from "../site/src/lib/generated-navigation.mjs";

test("default documentation entry serves the complete explicit Chinese page without scripts", async () => {
  // <lang><zh-CN>已确认无语言入口默认中文，直接返回同一正文和显式语言链接，避免依赖重定向脚本。</zh-CN><en>The approved language-free entry defaults to Chinese, directly serving the same body and explicit locale links without redirect scripts.</en></lang>
  const root = new URL("../dist/official-web-preview/",import.meta.url);
  assert.deepEqual(await readFile(new URL("docs/index.html",root)),await readFile(new URL("docs/zh-CN/index.html",root)));
});

test("documentation home and articles share all five categories with the correct current topic", async () => {
  // <lang><zh-CN>直接核正常静态产物，捕获首页遗漏栏目、译文/目标漂移以及正文选中态回归。</zh-CN><en>Check normal static artifacts directly to catch missing home categories, translated-target drift and article-selection regressions.</en></lang>
  const root = new URL("../dist/official-web-preview/",import.meta.url);
  const topics = ["docs",...manualKinds,"versions","search"];
  const categories = ["docs","start","reference","development","code-reference"];
  for (const locale of ["zh-CN","en"]) {
    for (const topic of topics) {
      const html = await readFile(new URL(route(topic,locale)+"index.html",root),"utf8");
      const name = locale==="en" ? "Documentation categories" : "文档栏目";
      const navigation = [...html.matchAll(new RegExp('<nav class="tabs" aria-label="'+name+'">([\\s\\S]*?)</nav>',"g"))];
      assert.equal(navigation.length,1,locale+"/"+topic+": one documentation-category region is required.");
      const links = [...navigation[0][1].matchAll(/<a\b([^>]*)>([^<]+)<\/a>/g)];
      assert.deepEqual(links.map(link=>link[1].match(/href="([^"]+)"/)?.[1]),categories.map(category=>href(category,locale)));
      // <lang><zh-CN>领域/聚合/品牌/部署手册归学习；版本、搜索和阅读支持没有虚构选中栏目。</zh-CN><en>Domain/project/branding/deployment manuals belong to learning; version, search and reading support pages have no invented selected category.</en></lang>
      const currentTopic = ["domains","project-language","theme-source","deployment-versions"].includes(topic) ? "start" : topic;
      const selected = links.filter(link=>link[1].includes('aria-current="page"'));
      assert.deepEqual(selected.map(link=>link[1].match(/href="([^"]+)"/)?.[1]),categories.includes(currentTopic) ? [href(currentTopic,locale)] : []);
    }
  }
});

test("printing a dark screen restores the complete light paper palette", async () => {
  // <lang><zh-CN>打印采用已确认浅色纸面，暗色覆盖的每个色值均须恢复，防止白纸上残留浅字/深卡。</zh-CN><en>Printing uses the confirmed light paper surface, restoring every dark override to prevent pale text and dark cards on white paper.</en></lang>
  const css = await readFile(new URL("../site/src/styles/site.css",import.meta.url),"utf8");
  const declarations = body => Object.fromEntries([...body.matchAll(/(--[\w-]+|color-scheme)\s*:\s*([^;{}]+)/g)].map(match=>[match[1],match[2].trim()]));
  const light = declarations(css.match(/:root\s*\{([^}]+)\}/)[1]);
  const dark = declarations(css.match(/^html\[data-theme="dark"\]\s*\{([^}]+)\}/m)[1]);
  const paper = css.match(/@media print\s*\{\s*html\[data-theme="dark"\]\s*\{([^}]+)\}/);
  assert(paper,"Dark screen preferences must explicitly restore the paper palette.");
  assert.deepEqual(declarations(paper[1]),Object.fromEntries(Object.keys(dark).map(name=>[name,light[name]])));
});

test("candidate summaries agree with source manifests and required-package scope", async () => {
  // <lang><zh-CN>数量取机器清单，逐包核候选表，防止加入新包后人读摘要继续停留在旧数量。</zh-CN><en>Derive counts from machine inventories and check every candidate-table row, preventing prose summaries from retaining old package totals.</en></lang>
  const plan = JSON.parse(await readFile(new URL("../release/public-packages.json",import.meta.url),"utf8"));
  const inputs = JSON.parse(await readFile(new URL("../reference/required-package-api.inputs.json",import.meta.url),"utf8"));
  const guide = await readFile(new URL("../docs/package-candidates.md",import.meta.url),"utf8");
  const readme = await readFile(new URL("../README.md",import.meta.url),"utf8");
  const candidates = plan.packages.filter(entry=>entry.releaseStatus==="candidate");
  assert.equal(candidates.length,inputs.packages.filter(entry=>entry.owner==="main-repo").length);
  assert(guide.includes(`${candidates.length} required core packages`),"Candidate guide summary has a stale required-package count.");
  assert(guide.includes(`${plan.packages.length}个npm包`),"Chinese runtime summary must include independently versioned tooling.");
  assert(readme.includes(`${candidates.length}个必要主仓包`),"Repository introduction has a stale candidate count.");
  for (const entry of plan.packages) {
    assert(guide.includes(`| \`${entry.name}\` | \`${entry.targetVersion}\` | ${entry.releaseStatus} |`),entry.name+": documented identity differs from the release plan.");
  }
});

test("reference pages expose preview, package scope and authoritative version inputs", async () => {
  const inputs = JSON.parse(await readFile(new URL("../reference/required-package-api.inputs.json",import.meta.url),"utf8"));
  for (const locale of ["zh-CN","en"]) {
    const html = await readFile(new URL(`../dist/official-web-preview/docs/${locale}/reference/index.html`,import.meta.url),"utf8");
    assert(html.includes(locale==="en" ? `${inputs.packages.length} required packages` : `${inputs.packages.length}个必要包`),"Reference page must explain the current package scope.");
    for (const file of ["docs/package-candidates.md","release/public-packages.json","reference/required-package-api.inputs.json","docs/compatibility-matrix.md"]) {
      assert(html.includes("https://github.com/mandolin/HIA-Documentation/blob/main/"+file),"Missing authoritative version input: "+file);
    }
  }
});

test("build manuals identify the published website root and compatibility index", async () => {
  // <lang><zh-CN>直接核实际构建正文，防止正常切根后手册继续把部署写成待办。</zh-CN><en>Check rendered manuals directly so completed root publication is not described as pending work.</en></lang>
  for (const locale of ["zh-CN","en"]) {
    const html = await readFile(new URL(`../dist/official-web-preview/docs/${locale}/learn/deployment-versions/index.html`,import.meta.url),"utf8");
    assert(html.includes("hia-site-version-index@2.0.0"),"Published root-index identity is missing from the build manual.");
    assert(html.includes("https://mandolin.github.io/HIA-Documentation-Legacy/versions.json"),"Exact compatibility-index locator is missing.");
    assert(html.includes("https://github.com/mandolin/HIA-Documentation/blob/main/site/README.md"),"Normal composition and recovery guide is missing.");
  }
});

test("JavaScript first-run guide distinguishes source archives and localizes complete fields", async () => {
  // <lang><zh-CN>首次使用者应能准备匹配源码归档并复制完整双语字段，不能只在摘要中出现翻译。</zh-CN><en>First-time readers must be able to prepare matching source archives and copy fully localized fields, with translation extending beyond the summary.</en></lang>
  const guide = await readFile(new URL("../docs/published-jsdoc-usage.md", import.meta.url), "utf8");
  assert(guide.includes("npm pack <plugin-checkout> --ignore-scripts"));
  assert(guide.includes("npm pack <theme-checkout> --ignore-scripts"));
  assert(guide.includes("1.0.0 source candidates"));
  assert.equal((guide.match(/```json\n/g) ?? []).length, 2, "Configured resources must have a copyable input example.");
  assert(guide.includes("@param {string} name <lang><zh-CN>用户名称。</zh-CN><en>User name.</en></lang>"));
  assert(guide.includes("@returns {string} <lang><zh-CN>问候文本。</zh-CN><en>Greeting text.</en></lang>"));
  for (const locale of ["zh-CN", "en"]) {
    // <lang><zh-CN>实际正文必须连接同一安装和生成指南。</zh-CN><en>Both actual manuals must link the same installation and generation guide.</en></lang>
    const article = await readFile(new URL(`../site/src/content/domains.${locale}.md`, import.meta.url), "utf8");
    const javascript = article.split("## JavaScript")[1].split("\n## ")[0];
    assert(javascript.includes("docs/published-jsdoc-usage.md"));
  }
});

test("HTML first-run guidance preserves fragment parsing and current site output", async () => {
  // <lang><zh-CN>片段样本必须选择正确解析上下文，指南还需衔接实际HIA/地图输入及多页默认值。</zh-CN><en>Fragment samples need the correct parsing context, and the guide must connect actual HIA/map inputs with the multi-page default.</en></lang>
  const guide = await readFile(new URL("../docs/unified-html-demo.md", import.meta.url), "utf8");
  assert(guide.includes('"kind": "html-fragment"'));
  assert(guide.includes("alert.fragment.html-fragment-1.hia.json"));
  assert(guide.includes("alert.fragment.html-fragment-1.docmap.json"));
  assert(guide.includes('"presentation": "none"'));
  assert(guide.includes("English-only"));
  assert(guide.includes("split-site"));
  assert(!guide.includes("Generated 5 file(s)"));
  for (const locale of ["zh-CN", "en"]) {
    // <lang><zh-CN>两语言正文的HTML段落都直接连接可执行的首次生成路径。</zh-CN><en>The HTML section in both manual languages links directly to an executable first-run workflow.</en></lang>
    const article = await readFile(new URL(`../site/src/content/domains.${locale}.md`, import.meta.url), "utf8");
    const section = article.split(locale === "en" ? "## HTML and CSS" : "## HTML与CSS")[1].split("\n## ")[0];
    assert(section.includes("docs/unified-html-demo.md#generate-from-html-source"));
  }
});

test("CSS first-run guide preserves original fields and explicit source policy", async () => {
  // <lang><zh-CN>首次生成需可复制的真实CSS工件路径，并说明原英文、令牌注释和片段授权。</zh-CN><en>A first run needs copyable real CSS artifact paths and explicit original-language, token-annotation and fragment-authorization guidance.</en></lang>
  const guide = await readFile(new URL("../docs/cssdoc-quickstart.md", import.meta.url), "utf8");
  assert.equal((guide.match(/```json\n/g) ?? []).length, 3);
  for (const required of ['"kind": "css"', "components.css-1.hia.json", "components.css-1.docmap.json", '"presentation": "none"', "English-only", ".alert--warning", "--alert-color", "color.alert.text", "sourcesContentPolicy", "explicit-public", "split-site", "1.0.0 source candidates"]) {
    // <lang><zh-CN>逐项核稳定输入及呈现边界，防止安装/映射步骤从指南消失。</zh-CN><en>Check stable inputs and rendering boundaries individually so installation and mapping steps cannot disappear from the guide.</en></lang>
    assert(guide.includes(required), `Missing CSS first-run fact ${required}`);
  }
  for (const locale of ["zh-CN", "en"]) {
    // <lang><zh-CN>两语言入门正文须连接同一首次生成指南。</zh-CN><en>Both localized introductions must link the same first-run guide.</en></lang>
    const article = await readFile(new URL(`../site/src/content/domains.${locale}.md`, import.meta.url), "utf8");
    assert(article.includes("docs/cssdoc-quickstart.md"));
  }
});

test("current .NET first run connects a public compiled sample with honest source evidence", async () => {
  // <lang><zh-CN>当前源码采用须有可取得的公开样本和真实编译/地图步骤，历史指南继续保留其版本范围。</zh-CN><en>Current-source adoption needs an accessible public sample and actual build/map steps, while historical guidance retains its version scope.</en></lang>
  const guide = await readFile(new URL("../docs/dotnetdoc-quickstart.md", import.meta.url), "utf8");
  assert(guide.includes("## Current source first run"));
  for (const value of ["examples/dotnet-first-run", "dotnet build -c Release", "writeDocSourceMapArtifact", "XML-only", "native para", "explicit-public"]) {
    // <lang><zh-CN>逐项核编译链及语言/权限边界，避免XML文档出处冒充真实代码位置。</zh-CN><en>Check compilation, language and authorization boundaries individually so XML documentation origins cannot masquerade as code locations.</en></lang>
    assert(guide.includes(value), `Missing .NET first-run fact ${value}`);
  }
  const sample = await readFile(new URL("../examples/dotnet-first-run/Envelope.cs", import.meta.url), "utf8");
  assert(sample.includes("public sealed class Envelope<T>"));
  assert(sample.includes("<remarks>") && sample.includes('<param name="label">') && sample.includes('<exception cref="System.ArgumentNullException">'));
  const config = JSON.parse(await readFile(new URL("../examples/dotnet-first-run/dotnetdoc.config.json", import.meta.url), "utf8"));
  assert.equal(config.schemaVersion, "1.0.0");
  assert.equal(config.options.writeDocSourceMapArtifact, true);
  for (const locale of ["zh-CN", "en"]) {
    const article = await readFile(new URL(`../site/src/content/domains.${locale}.md`, import.meta.url), "utf8");
    assert(article.includes("docs/dotnetdoc-quickstart.md#current-source-first-run"));
  }
});

test("the public .NET sample compiles only its declared first-party source", async () => {
  // <lang><zh-CN>npm包携带工具C#源文件，默认递归编译会将其误纳入样本；项目必须声明自己的编译集合。</zh-CN><en>npm packages carry helper C# sources that recursive compilation would include, so the project must declare its own compilation set.</en></lang>
  for (const directory of ["examples/dotnet-first-run", "reference/samples/dotnet"]) {
    const project = await readFile(new URL(`../${directory}/HiaDocumentationSample.csproj`, import.meta.url), "utf8");
    assert(project.includes("<EnableDefaultCompileItems>false</EnableDefaultCompileItems>"));
    assert(project.includes('<Compile Include="Envelope.cs"'));
  }
});

test("project aggregation guidance validates migration and selects unique .NET artifacts", async () => {
  // <lang><zh-CN>迁移前后都需真实校验，公开四域清单与已安装模块入口应可复现。</zh-CN><en>Migration needs actual validation before and after copying, with reproducible four-domain manifests and installed module entries.</en></lang>
  const guide = await readFile(new URL("../docs/project-manifest-guide.md", import.meta.url), "utf8");
  for (const value of ["## Reproduce compatibility and four-domain aggregation", "structuredClone", "validateHiaProjectManifest(legacy)", "validateHiaProjectManifest(current)", "HiaDocumentationSample.doc-source-map.json", "one logical document"]) {
    assert(guide.includes(value), `Missing aggregation fact ${value}`);
  }
  assert(guide.includes('"module": "node_modules/@hia-doc/htmdoc-producer/src/index.mjs"'));
  assert(!guide.includes('"module": "node_modules/@hia-doc/htmdoc-producer/dist/index.js"'));
  const migration = await readFile(new URL("../docs/project-manifest-migration.md", import.meta.url), "utf8");
  // <lang><zh-CN>安装指南的包身份由冻结发行归档决定，开发源码升级后归档身份仍固定。</zh-CN><en>The frozen archive determines the installed package identity even after development sources advance.</en></lang>
  const release = JSON.parse(await readFile(new URL("../release/stable-publication.json", import.meta.url), "utf8"));
  const configArchive = release.owners.flatMap(owner => owner.archives).find(archive => archive.name === "@hia-doc/config");
  assert(configArchive, "Configuration package absent from the published cohort.");
  assert(migration.includes("published `" + configArchive.name + "@" + release.version + "`"));
  assert(migration.includes("../release/stable-publication.json"));
  for (const locale of ["zh-CN", "en"]) {
    const article = await readFile(new URL(`../site/src/content/project-language.${locale}.md`, import.meta.url), "utf8");
    assert(article.includes("docs/project-manifest-guide.md#reproduce-compatibility-and-four-domain-aggregation"));
  }
});

test("official API entry and shared navigation use the confirmed sibling paths", () => {
  assert.equal(apiReferenceHref("en"), "https://mandolin.github.io/HIA-Documentation-API/en/");
  assert.equal(apiReferenceHref("zh-CN"), "https://mandolin.github.io/HIA-Documentation-API/zh-CN/");
  assert.throws(() => apiReferenceHref("../private"));
  const navigation = createGeneratedSiteNavigation("/HIA-Documentation/", apiReferenceBase);
  assert.equal(navigation.deploymentBase, "/");
  assert.equal(navigation.brand.homeByLocale["zh-CN"], "/HIA-Documentation/");
  assert.equal(navigation.localeTargets.en, "/HIA-Documentation-API/en/");
  assert.equal(createGeneratedSiteNavigation().localeTargets.en, "/HIA-Documentation/en/");
});

test("public API guidance follows the required main-repository package inventory", async () => {
  // <lang><zh-CN>清单是包范围事实源，正文须明确当前十三包与各自版本。</zh-CN><en>The inventory owns package scope; the prose must identify the current thirteen packages and their independent versions.</en></lang>
  const inventory = JSON.parse(await readFile(new URL("../release/public-api-surface.json", import.meta.url), "utf8"));
  const guide = await readFile(new URL("../docs/public-api-surface.md", import.meta.url), "utf8");
  assert.equal(inventory.packages.length, 13);
  assert.match(guide, /thirteen\s+required main-repository packages/);
  assert.match(guide, /十三个主仓必要包/);
  assert.doesNotMatch(guide, /twelve|十二/);
});

test("Public brand prose remains allowed", () => {
  assert.doesNotThrow(() => assertPublicText("HIA-Documentation-Sys · Documentation for people and AI."));
});

// <lang lang="zh-CN">固定虚构路径，仅验证常见编码和拼接形式，无真实工作区内容。</lang><lang lang="en">Fixed fictitious paths exercise common encodings and compositions without real workspace data.</lang>
for (const leak of ["K:/Project/HIA-Documentation-Sys/", "K:\\Project\\HIA-Documentation-Sys\\", "work-zone/notes", "ai/codex/private", "Github_mandolin", "file:///tmp/input", "/home/sample/project/", "%77ork-zone%2Fnotes", "%2577ork-zone%252Fnotes", "work-zone&#47;notes", "work-zone&sol;notes", String.raw`work-zone\u002fnotes`, String.raw`work-zone\x2fnotes`]) {
  test("Reject private representation: " + leak, () => assert.throws(() => assertPublicText(leak)));
}
test("Unrecognized locales and topics never fall back silently", () => {
  assert.throws(() => route("home", "fr"));
  assert.throws(() => route("../outside", "en"));
  assert.throws(() => href("home", "en", "//external/"));
  assert.throws(() => href("home", "en", "/x/../"));
});
test("Nested translated topics preserve the deployment base", () => {
  assert.equal(href("start", "en"), "/HIA-Documentation/docs/en/learn/start/");
  assert.equal(href("home", "zh-CN"), "/HIA-Documentation/");
});
test("Literal percent cannot hide an encoded private path", () => {
  assert.throws(() => assertPublicText("100% public work%2Dzone%2Fnotes"));
  assert.throws(() => assertPublicText(String.raw`\\server\share\private`));
});
test("a bare file protocol label is not a local file URL", () => {
  assert.doesNotThrow(() => assertPublicText('Use <code>file://</code> only as a protocol label.'));
  assert.throws(() => assertPublicText('file:///sample/private.txt'));
  assert.throws(() => assertPublicText('file://server/share/private.txt'));
  assert.throws(() => assertPublicText('file&#58;///sample/private.txt'));
});
