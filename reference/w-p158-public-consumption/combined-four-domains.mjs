/** @file 45个预发布候选普通安装后的四域SDK/CLI生成、双语/来源、错误恢复与公共产物检查；不发布或写业务仓。 @lang en Four-domain SDK/CLI generation, bilingual/source/error-recovery and public-artifact checks after ordinary installation of 45 prerelease candidates, without publishing or business-repository writes. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { runDocumentationProducer, validateDocumentationProducerResult } from '@hia-doc/plugin-sdk';
import { validateHiaDocument } from '@hia-doc/core';
import { validateDocSourceMap, createDocSourceMapIndex } from '@hia-doc/source-linkage';
import { convertJSDocIntegrationToHiaDocumentDetailed } from '@hia-doc/parser-jsdoc';
import { renderHtmlDocument } from '@hia-doc/renderer-html';
import { jsdocProducer } from '@hia-doc/jsdoc-producer';
import { htmdocProducer } from '@hia-doc/htmdoc-producer';
import { cssdocProducer } from '@hia-doc/cssdoc-producer';
import { dotnetdocProducer } from '@hia-doc/dotnetdoc-producer';

/** 脚本仅复制到隔离消费根运行；所有包通过真正node_modules加载。 @lang en Copy the script to the isolated consumer root only; all packages load from real node_modules. */
const root = fs.realpathSync(process.cwd());
const expected = JSON.parse(fs.readFileSync('expected.json', 'utf8'));
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
/** Windows JSON路径可能双重反斜杠转义；同时核原形/正斜杠/JSON形，不能只查明文根路径。 @lang en Windows JSON paths may escape backslashes; check raw, slash-normalized and JSON forms rather than only the plain root. */
const privateMarkers = [...new Set([root, root.replaceAll('\\', '/'), JSON.stringify(root).slice(1, -1)])].map(value => value.toLowerCase());
let files = 0;
let internalEdges = 0;
assert.equal(expected.length, 45);
assert.equal(read('package.json').overrides, undefined);
for (const item of expected) {
  // <lang><zh-CN>实际安装不能定义期望身份；从原归档清单核每个包及其自身解析的内部边。</zh-CN><en>The installation cannot define expected identities; check each package and its own internal-edge resolution against original archives.</en></lang>
  const directory = path.join(root, 'node_modules', item.name);
  const manifest = read(path.join(directory, 'package.json'));
  const require = createRequire(path.join(directory, 'package.json'));
  assert.equal(manifest.version, '1.0.0');
  for (const file of item.files ?? []) {
    assert.equal(sha(fs.readFileSync(path.join(directory, file.path))), file.sha256);
    files++;
  }
  for (const [name, version] of Object.entries(manifest.dependencies ?? {})) {
    if (!expected.some(candidate => candidate.name === name)) continue;
    assert.equal(version, '1.0.0');
    const resolved = require.resolve.paths(name).map(base => path.join(base, name)).find(candidate => fs.existsSync(path.join(candidate, 'package.json')));
    assert.equal(fs.realpathSync(resolved), fs.realpathSync(path.join(root, 'node_modules', name)));
    internalEdges++;
  }
}

/** SDK真实执行结果保持原身份，错误不能通过改版本号转成成功。 @lang en Keep real SDK execution identities; relabeling cannot turn errors into success. */
async function produce(producer, request) {
  // <lang><zh-CN>所有写入由隔离outputDirectory限定；SDK校验既有结果契约。</zh-CN><en>All writes use an isolated outputDirectory; the SDK validates the existing result contract.</en></lang>
  const result = await runDocumentationProducer(producer, request);
  assert.deepEqual(validateDocumentationProducerResult(result, { descriptor: producer.descriptor }), []);
  assert.equal(result.contractVersion, '1.0.0');
  assert.equal(privateMarkers.some(marker => JSON.stringify(result).toLowerCase().includes(marker)), false);
  return result;
}

/** 真实安装CLI调用，失败输出留本机日志，不将原始堆栈复制到公共报告。 @lang en Invoke the actually installed CLI, retaining failure output locally without copying raw stacks into public reports. */
function cli(args, label, success = true) {
  // <lang><zh-CN>从公开入口解析，不调用工作区源码或shell拼接。</zh-CN><en>Resolve the public entry without workspace-source execution or shell interpolation.</en></lang>
  const result = spawnSync(process.execPath, [fileURLToPath(import.meta.resolve('@hia-doc/cli')), ...args], { encoding: 'utf8', timeout: 120000 });
  fs.writeFileSync(`${label}.log`, result.stdout + result.stderr);
  assert.equal(result.error, undefined);
  if (success) assert.equal(result.status, 0, `${label}: CLI failed`);
  else assert.notEqual(result.status, 0);
}

// <lang><zh-CN>仅创建自有静态输入，旧目标框架只是metadata，不运行目标项目。</zh-CN><en>Create owned static inputs only; the old target framework is metadata and its project is never executed.</en></lang>
fs.mkdirSync('samples', { recursive: true });
fs.writeFileSync('samples/greet.js', '/**\n * Greets a visitor.\n * @lang zh-CN 问候访问者。\n * @param {string} name Visitor name.\n * @returns {string} Greeting.\n */\nfunction greet(name){return name;}\n');
fs.writeFileSync('samples/card.html', '<!--\n@component Card\n@description A documented card.\n@lang zh-CN 已记录的卡片。\n-->\n<section></section>');
fs.writeFileSync('samples/card.css', '/**\n * @component CardStyle\n * @description A documented style.\n * @lang zh-CN 已记录的样式。\n */\n.card { color: blue; }\n');
fs.writeFileSync('samples/Counter.csproj', '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>net8.0</TargetFramework><AssemblyName>Counter</AssemblyName></PropertyGroup></Project>');
fs.writeFileSync('samples/Counter.cs', 'namespace Demo;\npublic class Counter { public int Add(int value) => value; }\n');
fs.writeFileSync('samples/Counter.xml', '<doc><assembly><name>Counter</name></assembly><members><member name="M:Demo.Counter.Add(System.Int32)"><summary><lang><zh-CN>计算输入。</zh-CN><en>Computes input.</en></lang></summary><remarks><lang><zh-CN>保留详细备注。</zh-CN><en>Detailed remarks retained.</en></lang></remarks><param name="value"><lang><zh-CN>参数输入值。</zh-CN><en>Input parameter value.</en></lang></param><returns><lang><zh-CN>返回计算值。</zh-CN><en>Calculated return value.</en></lang></returns><exception cref="T:System.ArgumentException"><lang><zh-CN>无效参数异常。</zh-CN><en>Invalid argument exception.</en></lang></exception></member></members></doc>');
/** 输入原摘要用于证明生成/恢复未修改原代码或目标框架。 @lang en Original input digests prove generation/recovery did not modify source or target frameworks. */
const inputDigests = fs.readdirSync('samples').map(name => ({ path: `samples/${name}`, sha256: sha(fs.readFileSync(`samples/${name}`)) }));
/** 四域显式输入与既有双语语法；地图权限保持独立。 @lang en Four explicit domain inputs with existing bilingual syntax and independent source-map authority. */
const definitions = [
  { id: 'javascript', module: '@hia-doc/jsdoc-producer', producer: jsdocProducer, inputs: [{ kind: 'javascript-source', path: 'samples/greet.js' }], options: { mode: 'both', hia: { docSourceMap: { enabled: true }, i18n: { enabled: true, defaultLocale: 'en', fallbackLocale: 'en', locales: ['en', 'zh-CN'] } } }, translations: { 'zh-CN': ['问候访问者'], en: ['Greets a visitor'] } },
  { id: 'html', module: '@hia-doc/htmdoc-producer', producer: htmdocProducer, inputs: [{ kind: 'html-fragment', path: 'samples/card.html' }], options: {}, translations: { 'zh-CN': ['已记录的卡片'], en: ['A documented card'] } },
  { id: 'css', module: '@hia-doc/cssdoc-producer', producer: cssdocProducer, inputs: [{ kind: 'css', path: 'samples/card.css' }], options: {}, translations: { 'zh-CN': ['已记录的样式'], en: ['A documented style'] } },
  { id: 'dotnet', module: '@hia-doc/dotnetdoc-producer', producer: dotnetdocProducer, inputs: [{ kind: 'dotnet-xml-doc', path: 'samples/Counter.xml', projectPath: 'samples/Counter.csproj' }], options: { writeDocSourceMapArtifact: true }, translations: { 'zh-CN': ['计算输入', '保留详细备注', '参数输入值', '返回计算值', '无效参数异常'], en: ['Computes input', 'Detailed remarks retained', 'Input parameter value', 'Calculated return value', 'Invalid argument exception'] } }
];
const standalone = [];
const recovery = [];
for (const item of definitions) {
  // <lang><zh-CN>先证明缺输入失败，再以真实有效输入恢复；不改生产器或放宽断言。</zh-CN><en>First prove missing-input failure, then recover with real valid input without modifying producers or weakening assertions.</en></lang>
  const failed = await produce(item.producer, { workspaceRoot: root, outputDirectory: path.join(root, `failed-${item.id}`), inputs: [{ kind: item.inputs[0].kind, path: `samples/missing-${path.basename(item.inputs[0].path)}` }], options: item.options });
  assert.equal(failed.status, 'failed', `${item.id}: missing input was accepted`);
  const output = path.join(root, `standalone-${item.id}`);
  const result = await produce(item.producer, { workspaceRoot: root, outputDirectory: output, inputs: item.inputs, options: item.options });
  assert.equal(result.status, 'success', `${item.id}: valid recovery failed`);
  const integration = result.artifacts.find(artifact => artifact.kind === 'jsdoc-integration');
  const documentArtifact = result.artifacts.find(artifact => artifact.kind === 'hia-document');
  const document = integration ? convertJSDocIntegrationToHiaDocumentDetailed(read(path.join(output, integration.path)), { id: item.id, title: item.id }).document : read(path.join(output, documentArtifact.path));
  assert.deepEqual(validateHiaDocument(document).filter(item => item.severity === 'error'), []);
  const mapArtifact = result.artifacts.find(artifact => artifact.kind === 'doc-source-map');
  assert.ok(mapArtifact, `${item.id}: missing map`);
  const map = read(path.join(output, mapArtifact.path));
  assert.equal(map.contractVersion, '1.1.0');
  assert.deepEqual(validateDocSourceMap(map).filter(item => item.severity === 'error'), []);
  const index = createDocSourceMapIndex(map);
  assert.ok(index.entryCount > 0);
  for (const [locale, snippets] of Object.entries(item.translations)) {
    const html = renderHtmlDocument(document, { locale, uiLocale: locale }).files.find(file => file.path === 'index.html').contents;
    for (const text of snippets) assert.ok(html.includes(text), `${item.id}/${locale}: content missing`);
  }
  standalone.push({ domain: item.id, symbols: document.symbols.length, mapEntries: index.entryCount, linkedEntries: index.linkedEntryCount, preservedLocalizedSnippets: Object.values(item.translations).flat().length });
  recovery.push({ domain: item.id, missingStatus: failed.status, recoveredStatus: result.status });
}

/** CLI重新执行全部四生产器，而非只合并独立步骤已生成文件。 @lang en The CLI reexecutes all four producers rather than merely merging previously generated standalone files. */
const manifest = { schemaVersion: '1.0.0', project: { id: 'required-cohort45-rc', name: 'Four-domain candidate cohort', defaultLocale: 'zh-CN', locales: ['zh-CN', 'en'] }, producers: definitions.map(item => ({ id: item.id, module: path.relative(root, fileURLToPath(import.meta.resolve(item.module))).replaceAll('\\', '/'), inputs: item.inputs, options: item.options })) };
write('invalid.hia-project.json', { ...manifest, schemaVersion: '99.0.0' });
cli(['docs', 'build', '--project-manifest', 'invalid.hia-project.json', '--out', 'invalid-output'], 'invalid-manifest', false);
write('aggregate.hia-project.json', manifest);
const aggregated = [];
let publicFiles = 0;
for (const locale of ['zh-CN', 'en']) {
  // <lang><zh-CN>失败后有效清单必须实际成功；按成员页核完整.NET注释，不以首页摘要替代。</zh-CN><en>A valid manifest must really succeed after failure; verify complete .NET comments on entry pages, not homepage summaries.</en></lang>
  const directory = `aggregate-${locale}`;
  cli(['docs', 'build', '--project-manifest', 'aggregate.hia-project.json', '--out', directory, '--locale', locale], directory);
  const index = read(`${directory}/project-index.json`);
  const build = read(`${directory}/hia-manifest.json`);
  assert.equal(build.build.producers.length, 4);
  assert.ok(build.build.producers.every(item => item.status === 'success'));
  assert.equal(index.docSourceMaps.length, 4);
  assert.equal(build.project.presentationProfile.status, 'refused');
  assert.ok(index.entries.some(entry => entry.name === 'Card'));
  assert.ok(index.entries.some(entry => entry.name === 'CardStyle'));
  const dotnetEntry = index.entries.find(entry => entry.symbolId?.includes('counter.add'));
  assert.ok(dotnetEntry);
  const content = fs.readFileSync(path.join(directory, dotnetEntry.contentPath), 'utf8');
  for (const text of definitions[3].translations[locale]) assert.ok(content.includes(text), `aggregate/${locale}: .NET field missing`);
  const queue = [directory];
  while (queue.length) {
    const current = queue.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const file = path.join(current, entry.name);
      if (entry.isDirectory()) queue.push(file);
      else if (/\.(?:json|html|css|js)$/u.test(file)) {
        const body = fs.readFileSync(file, 'utf8');
        assert.equal(privateMarkers.some(marker => body.toLowerCase().includes(marker)), false, `Private root leaked: ${entry.name}`);
        publicFiles++;
      }
    }
  }
  aggregated.push({ locale, entries: index.entries.length, producers: build.build.producers.length, maps: index.docSourceMaps.length, sourcePresentation: build.project.presentationProfile.status, preservedDotnetFields: definitions[3].translations[locale].length });
}
for (const input of inputDigests) assert.equal(sha(fs.readFileSync(input.path)), input.sha256);
console.log(JSON.stringify({ description: '45个预发布候选同树四域安装/SDK生成/双语CLI/来源读取/四域失败恢复与公共文件隐私；无业务写入或发布。', passed: true, node: process.version, platform: process.platform, installedPackages: expected.length, checkedOriginalFiles: files, internalEdges, standalone, recovery, invalidManifestRejected: true, aggregated, publicFiles, inputsUnchanged: inputDigests.length }, null, 2));
