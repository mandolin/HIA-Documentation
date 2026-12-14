/**
 * @file
 * @lang zh-CN 正式站点包锁和已冻结参考源码的通过及拒绝验收。
 * @lang en Acceptance and rejection coverage for the formal package lock and frozen reference sources.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { verifySiteRuntimeBytes } from "./formal-site-runtime.mjs";
import test from "node:test";
import { resolveFormalSatelliteCheckouts, verifyFormalPackageLock, verifyFormalSourceTrees } from "./formal-reference-inputs.mjs";

/**
 * @lang zh-CN 核心回归覆盖已打包 JavaScript 的实际字节、遗漏和额外执行文件。
 * @lang en Regresses actual packaged JavaScript bytes, missing members and unexpected executable files.
 */
test("binds the runtime distribution to the archived files", t => {
  // <lang><zh-CN>只写本用例创建的临时目录，归档成员名单使用公开合成文件。</zh-CN><en>Write only the test-owned temporary directory and archive a public synthetic fixture.</en></lang>
  const root = mkdtempSync(path.join(os.tmpdir(), "hia-runtime-bytes-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const directory = path.join(root, "package");
  const dist = path.join(directory, "dist");
  const archive = path.join(root, "runtime.tgz");
  const entry = path.join(dist, "index.js");
  mkdirSync(dist, { recursive: true });
  writeFileSync(entry, "export default 1;\n");
  execFileSync("tar", ["-czf", archive, "package/dist/index.js"], { cwd: root });
  assert.equal(verifySiteRuntimeBytes(directory, archive), 1);
  writeFileSync(entry, "export default 2;\n");
  assert.throws(() => verifySiteRuntimeBytes(directory, archive), /dist bytes differ/u);
  writeFileSync(path.join(dist, "extra.js"), "export default 3;\n");
  assert.throws(() => verifySiteRuntimeBytes(directory, archive), /file inventory differs/u);
});

const read = name => JSON.parse(readFileSync(new URL("../" + name, import.meta.url)));
const custody = read("release/stable-publication.json");
const plan = read("release/prerelease-candidate.json");
const definition = read("reference/public-reference-build.definition.json");
const lock = read("reference/formal-pages/package-lock.json");
const manifest = read("reference/formal-pages/package.json");
const trees = read("reference/formal-pages/source-trees.json");
const observedTree = (source, path) => trees.find(row => row.source === source && row.path === path)?.tree;

test("the official npm lock binds all 45 published packages to the frozen integrity", () => {
  assert.equal(verifyFormalPackageLock(custody, manifest, lock).size, 45);
  const bad = structuredClone(lock);
  const key = Object.keys(manifest.dependencies)[0];
  const row = bad.packages["node_modules/" + key];
  row.resolved = row.resolved.replace("registry.npmjs.org", "example.test");
  assert.throws(() => verifyFormalPackageLock(custody, manifest, bad), /Registry archive/u);
  row.resolved = lock.packages["node_modules/" + key].resolved;
  row.integrity = "sha512-" + "x".repeat(86) + "==";
  assert.throws(() => verifyFormalPackageLock(custody, manifest, bad), /integrity/u);
  const old = structuredClone(manifest);
  old.dependencies[key] = "^1.0.0";
  const matchingLock = structuredClone(lock);
  matchingLock.packages[""].dependencies[key] = old.dependencies[key];
  assert.throws(() => verifyFormalPackageLock(custody, old, matchingLock), /exact version/u);
});

/**
 * @lang zh-CN 防止正式站的来源检出再次随维护分支漂移。
 * @lang en Prevent the formal site checkout from following moving maintenance branches.
 */
test("resolves formal satellite checkouts from the approved release revisions", () => {
  const refs = resolveFormalSatelliteCheckouts(custody, definition, trees);
  assert.deepEqual(Object.keys(refs), ["hia-cssdoc", "hia-dotnetdoc", "hia-htmdoc", "hia-jsdoc"]);
  for (const [id, ref] of Object.entries(refs)) {
    const repository = definition.sources.find(source => source.id === id).repository;
    assert.equal(ref, custody.owners.find(owner => owner.repository === repository).sourceCommit);
  }
  const missing = structuredClone(custody);
  const dotnet = missing.owners.find(owner => owner.repository === "mandolin/hia-dotnetdoc");
  dotnet.sourceCommit = "main";
  assert.throws(() => resolveFormalSatelliteCheckouts(missing, definition, trees), /Invalid frozen reference checkout revision: hia-dotnetdoc/u);
  missing.owners = missing.owners.filter(owner => owner !== dotnet);
  assert.throws(() => resolveFormalSatelliteCheckouts(missing, definition, trees), /Expected one release owner for frozen reference source: hia-dotnetdoc/u);
});

test("every retained package tree belongs to its frozen source and exact package path", () => {
  assert.equal(verifyFormalSourceTrees(plan, definition, trees, observedTree), 43);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees.slice(1), observedTree), /coverage/u);
  const moved = structuredClone(trees);
  moved[0].path = "packages/unrelated";
  assert.throws(() => verifyFormalSourceTrees(plan, definition, moved, observedTree), /binding/u);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, () => "0".repeat(40)), /tree changed/u);
});

// <lang><zh-CN>运行树只用于站点绘制，原发行树和其余包仍独立闭合。</zh-CN><en>The runtime trees only render the site; the original release trees and all other packages remain independently verified.</en></lang>
test("pins the three Portal runtime trees independently of the release trees", () => {
  const runtimeTrees = read("reference/formal-pages/portal-runtime-trees.json");
  const runtime = { trees: runtimeTrees, readReleaseTree: directory => observedTree("main-repo", directory) };
  const current = (source, directory) => {
    const row = trees.find(item => item.source === source && item.path === directory);
    return runtimeTrees[row.package] ?? row.tree;
  };
  assert.equal(verifyFormalSourceTrees(plan, definition, trees, current, runtime), 43);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, observedTree, runtime), /Pinned Portal runtime tree changed/u);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, current, {...runtime, readReleaseTree: () => "0".repeat(40)}), /Frozen release package tree changed/u);
  const missingCli = {...runtimeTrees};
  delete missingCli["@hia-doc/cli"];
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, current, {...runtime, trees: missingCli}), /runtime package scope/u);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, current, {...runtime, trees: {...runtimeTrees, "@hia-doc/core": "0".repeat(40)}}), /runtime package scope/u);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, current, {...runtime, trees: {...runtimeTrees, "@hia-doc/cli": "0".repeat(40)}}), /Pinned Portal runtime tree changed: @hia-doc\/cli/u);
  assert.throws(() => verifyFormalSourceTrees(plan, {...definition, packageResources: ["@hia-doc/cli"]}, trees, current, runtime), /formal content source/u);
  assert.throws(() => verifyFormalSourceTrees(plan, {...definition, packageApis: ["@hia-doc/renderer-html"]}, trees, current, runtime), /formal content source/u);
  const changedOther = (source, directory) => directory==="packages/core" ? "0".repeat(40) : current(source,directory);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, changedOther, runtime), /Frozen package tree changed/u);
});
