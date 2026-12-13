/**
 * @file
 * @lang zh-CN 为正式参考站绑定已发行 npm 包和实际构建的授权源码树。
 * @lang en Bind the formal reference site to published npm packages and the admitted source trees actually built.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

/**
 * @lang zh-CN 检查正式锁的全部第一方包均采用冻结版本、官方地址与原归档完整性。
 * @lang en Require every first-party package in the formal lock to match the pinned version, registry URL and original archive integrity.
 * @returns {Map<string,object>} <lang lang="zh-CN">以完整包名索引的冻结归档及归属。</lang><lang lang="en">Pinned archives with repository and source identity, indexed by full package name.</lang>
 */
export function verifyFormalPackageLock(custody, manifest, lock) {
  const packages = new Map(custody.owners.flatMap(owner => owner.archives.map(archive => [
    archive.name, { ...archive, repository: owner.repository, commit: owner.sourceCommit, version: custody.version },
  ])));
  assert.equal(packages.size, 45, "Unexpected formal package coverage.");
  assert.deepEqual(Object.keys(manifest.dependencies).sort(), [...packages.keys()].sort());
  assert.deepEqual(lock.packages[""].dependencies, manifest.dependencies);
  for (const [name, archive] of packages) {
    const entry = lock.packages["node_modules/" + name];
    const tarball = "https://registry.npmjs.org/" + name + "/-/" + name.split("/").at(-1) + "-" + archive.version + ".tgz";
    assert.equal(manifest.dependencies[name], archive.version, "Formal dependencies require an exact version: " + name);
    assert.equal(entry?.version, archive.version, "Formal lock version differs: " + name);
    assert.equal(entry.resolved, tarball, "Formal lock Registry archive differs: " + name);
    assert.equal(entry.integrity, archive.integrity, "Formal lock integrity differs: " + name);
  }
  return packages;
}

/**
 * @lang zh-CN 核验实际签入的包目录与发行源相同，保留原参考构建的来源记录。
 * @lang en Verify the checked-out package tree against the release source while retaining normal reference provenance.
 * @param {Function} readTree <lang lang="zh-CN">输入来源 ID 和相对包目录所对应的 Git 树。</lang><lang lang="en">Read the Git tree for a source ID and a relative package directory.</lang>
 * @param {{trees: Record<string,string>, readReleaseTree: Function}} [portalRuntime] <lang lang="zh-CN">两项独立固定的站点运行树与原发行树读取器。</lang><lang lang="en">Two independently pinned site runtime trees and a reader for the original release trees.</lang>
 * @returns {number} <lang lang="zh-CN">已绑定到同一正式批次的包目录数。</lang><lang lang="en">Number of source package directories bound to the release cohort.</lang>
 */
export function verifyFormalSourceTrees(plan, definition, trees, readTree, portalRuntime) {
  // <lang><zh-CN>只允许发布端渲染器和默认主题使用独立固定的运行树。这两个包不能充当当前参考内容的包级来源。</zh-CN><en>Only the publishing renderer and default theme may use separately pinned runtime trees, and neither may supply package-level reference content.</en></lang>
  const runtimeTrees = portalRuntime?.trees ?? {};
  if (portalRuntime) {
    assert.deepEqual(Object.keys(runtimeTrees).sort(), ["@hia-doc/renderer-html", "@hia-doc/theme-default"], "Portal runtime package scope differs.");
    assert(Object.values(runtimeTrees).every(tree => typeof tree === "string" && /^[a-f0-9]{40}$/u.test(tree)), "Invalid Portal runtime tree.");
    const documentedPackages = [...(definition.packageApis ?? []), ...(definition.packageResources ?? [])];
    assert(documentedPackages.every(name => !Object.hasOwn(runtimeTrees, name)), "Portal runtime cannot be adopted as a formal content source.");
  }
  const sources = new Map(definition.sources.map(source => [source.repository, source.id]));
  const expected = new Map(plan.owners.filter(owner => sources.has(owner.repository)).flatMap(owner =>
    owner.packages.map(pkg => [pkg.name, { source: sources.get(owner.repository), path: pkg.path }])
  ));
  assert.equal(expected.size, 43, "Unexpected formal reference package coverage.");
  assert.deepEqual(trees.map(row => row.package).sort(), [...expected.keys()].sort(), "Frozen source tree coverage differs.");
  for (const row of trees) {
    const binding = expected.get(row.package);
    assert(row.source === binding.source && row.path === binding.path && /^[a-f0-9]{40}$/u.test(row.tree), "Frozen source binding differs: " + row.package);
    // <lang><zh-CN>分开验证已发行目录与本次站点运行目录，避免将站点修复记为原发行源码。</zh-CN><en>Verify the released package tree and the current site runtime tree independently so a site fix is never recorded as released source.</en></lang>
    if (Object.hasOwn(runtimeTrees, row.package)) {
      assert.equal(row.source, "main-repo", "Portal runtime must belong to the main repository.");
      assert.equal(portalRuntime.readReleaseTree(row.path), row.tree, "Frozen release package tree changed: " + row.package);
      assert.equal(readTree(row.source, row.path), runtimeTrees[row.package], "Pinned Portal runtime tree changed: " + row.package);
    } else {
      assert.equal(readTree(row.source, row.path), row.tree, "Frozen package tree changed: " + row.package);
    }
  }
  return trees.length;
}

/**
 * @lang zh-CN 在生成正式内容前检查正式锁、安装结果及本次 Git 包目录。
 * @lang en Check the formal lock, installed cohort and current Git package trees before rendering stable content.
 * @returns {{packages: Map<string,object>, require: NodeRequire, consumer: string}} <lang lang="zh-CN">正式示例可用的消费目录和模块解析器。</lang><lang lang="en">The consumer root and module resolver used by the formal example.</lang>
 */
export function readFormalReferenceInputs(root, definition, sourceRoots, version) {
  const read = file => JSON.parse(readFileSync(path.join(root, file), "utf8"));
  const consumer = path.join(root, "reference/formal-pages");
  const custody = read("release/stable-publication.json");
  assert.equal(custody.version, version, "Formal documentation version differs from the release cohort.");
  const packages = verifyFormalPackageLock(custody, read("reference/formal-pages/package.json"), read("reference/formal-pages/package-lock.json"));
  // <lang><zh-CN>冻结提交取自同一发行保管清单。两个 Git 树均用确定的对象与包路径读取。</zh-CN><en>Use the formal custody record for the release revision, resolving both Git trees against explicit objects and package paths.</en></lang>
  const releaseCommit = packages.get("@hia-doc/renderer-html").commit;
  assert(/^[a-f0-9]{40}$/u.test(releaseCommit) && releaseCommit === packages.get("@hia-doc/theme-default").commit, "Portal runtime packages must share the frozen release revision.");
  const gitTree = (source, revision, directory) => execFileSync("git", ["-C", sourceRoots.get(source), "rev-parse", revision + ":" + directory], { encoding: "utf8" }).trim();
  verifyFormalSourceTrees(read("release/prerelease-candidate.json"), definition, read("reference/formal-pages/source-trees.json"),
    (source, directory) => gitTree(source, "HEAD", directory), {
      trees: read("reference/formal-pages/portal-runtime-trees.json"),
      readReleaseTree: directory => gitTree("main-repo", releaseCommit, directory)
    });
  // <lang lang="zh-CN">npm ci 已按锁核 tarball，组件仍须来自本次独占消费目录且版本与发布记录一致。</lang><lang lang="en">npm ci verifies archive integrity. Package manifests must still come from this dedicated consumer and match their release identities.</lang>
  for (const [name, pkg] of packages) {
    const installed = read("reference/formal-pages/node_modules/" + name + "/package.json");
    assert(installed.name === name && installed.version === pkg.version, "Formal dependency installation differs: " + name);
  }
  return { packages, require: createRequire(path.join(consumer, "package.json")), consumer };
}
