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
import { pathToFileURL } from "node:url";

/**
 * @lang zh-CN 用已登记包源码的归属和发行回执决定卫星仓检出提交。主仓仍由运行工作流检出。
 * @lang en Resolve satellite checkouts from release custody and the declared frozen source owners. The workflow still chooses its own main-repo checkout.
 * @param {object} custody <lang lang="zh-CN">当前正式版发行记录。</lang><lang lang="en">The formal edition's release receipt.</lang>
 * @param {object} definition <lang lang="zh-CN">参考站来源定义。</lang><lang lang="en">Reference site source definition.</lang>
 * @param {Array<{source: string}>} trees <lang lang="zh-CN">仍由原门禁逐包校验的冻结 Git 树。</lang><lang lang="en">Frozen Git trees still checked individually by the original gate.</lang>
 * @returns {Record<string, string>} <lang lang="zh-CN">安全的工作流输出名及精确提交。</lang><lang lang="en">Safe workflow output names and exact revisions.</lang>
 */
export function resolveFormalSatelliteCheckouts(custody, definition, trees) {
  // <lang><zh-CN>只固定正式包来源，普通示例和辅助提取仓保留各自规则。</zh-CN><en>Pin only formal package owners; example and auxiliary extractor repositories keep their existing source policy.</en></lang>
  const sources = new Set(trees.map(row => row.source));
  sources.delete("main-repo");
  return Object.fromEntries([...sources].sort().map(id => {
    assert.match(id, /^[a-z][a-z0-9-]*$/u, "Invalid frozen reference source ID.");
    const source = definition.sources.filter(source => source.id === id);
    assert.equal(source.length, 1, "Expected one frozen reference source definition: " + id);
    const owners = custody.owners.filter(owner => owner.repository === source[0].repository);
    assert.equal(owners.length, 1, "Expected one release owner for frozen reference source: " + id);
    const commit = owners[0].sourceCommit;
    assert.match(commit, /^[a-f0-9]{40}$/u, "Invalid frozen reference checkout revision: " + id);
    return [id, commit];
  }));
}

// <lang><zh-CN>两个工作流共享这一只读入口。输出仅含经过校验的源 ID 和 Git 提交。</zh-CN><en>Both workflows share this read-only entry point. Output contains only validated source IDs and Git revisions.</en></lang>
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.equal(process.argv[2], "--github-outputs", "Expected the formal reference workflow output mode.");
  const read = file => JSON.parse(readFileSync(new URL("../" + file, import.meta.url), "utf8"));
  const checkouts = resolveFormalSatelliteCheckouts(
    read("release/stable-publication.json"),
    read("reference/public-reference-build.definition.json"),
    read("reference/formal-pages/source-trees.json")
  );
  for (const [id, commit] of Object.entries(checkouts)) console.log(id + "=" + commit);
}

/** 负责站点生成的三个固定包目录。The three fixed package directories that generate the site. */
export const FORMAL_SITE_RUNTIME = Object.freeze({
  "@hia-doc/cli": "apps/cli",
  "@hia-doc/renderer-html": "packages/renderer-html",
  "@hia-doc/theme-default": "packages/theme-default"
});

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
 * @param {{trees: Record<string,string>, readReleaseTree: Function}} [portalRuntime] <lang lang="zh-CN">三项独立固定的站点运行树与原发行树读取器。</lang><lang lang="en">Three independently pinned site runtime trees and a reader for the original release trees.</lang>
 * @returns {number} <lang lang="zh-CN">已绑定到同一正式批次的包目录数。</lang><lang lang="en">Number of source package directories bound to the release cohort.</lang>
 */
export function verifyFormalSourceTrees(plan, definition, trees, readTree, portalRuntime) {
  // <lang><zh-CN>站点生成仅允许 CLI、HTML 渲染器和默认主题独立固定；这些运行树不能充当同版包级内容来源。</zh-CN><en>Pin only the CLI, HTML renderer and default theme for site generation. Runtime trees cannot supply same-edition package-level content.</en></lang>
  const runtimeTrees = portalRuntime?.trees ?? {};
  if (portalRuntime) {
    assert.deepEqual(Object.keys(runtimeTrees).sort(), Object.keys(FORMAL_SITE_RUNTIME).sort(), "Portal runtime package scope differs.");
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
      assert.equal(row.path, FORMAL_SITE_RUNTIME[row.package], "Portal runtime package path differs.");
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
 * @returns {{packages: Map<string,object>, require: NodeRequire, consumer: string, runtimeTrees: Record<string,string>, releaseCommit: string}} <lang lang="zh-CN">正式示例可用的消费目录和模块解析器。</lang><lang lang="en">The consumer root and module resolver used by the formal example.</lang>
 */
export function readFormalReferenceInputs(root, definition, sourceRoots, version) {
  const read = file => JSON.parse(readFileSync(path.join(root, file), "utf8"));
  const consumer = path.join(root, "reference/formal-pages");
  const custody = read("release/stable-publication.json");
  assert.equal(custody.version, version, "Formal documentation version differs from the release cohort.");
  const packages = verifyFormalPackageLock(custody, read("reference/formal-pages/package.json"), read("reference/formal-pages/package-lock.json"));
  // <lang><zh-CN>三包从同一次冻结提交读取原发行树，现站运行树按独立锁读取。</zh-CN><en>Read the three original release trees at the frozen revision, checking current runtime trees against their separate lock.</en></lang>
  const releaseCommit = packages.get("@hia-doc/cli").commit;
  const runtimeTrees = read("reference/formal-pages/portal-runtime-trees.json");
  assert(/^[a-f0-9]{40}$/u.test(releaseCommit)
    && Object.keys(FORMAL_SITE_RUNTIME).every(name => packages.get(name)?.commit === releaseCommit),
  "Portal runtime packages must share the frozen release revision.");
  const gitTree = (source, revision, directory) => execFileSync("git", ["-C", sourceRoots.get(source), "rev-parse", revision + ":" + directory], { encoding: "utf8" }).trim();
  verifyFormalSourceTrees(read("release/prerelease-candidate.json"), definition, read("reference/formal-pages/source-trees.json"),
    (source, directory) => gitTree(source, "HEAD", directory), {
      trees: runtimeTrees,
      readReleaseTree: directory => gitTree("main-repo", releaseCommit, directory)
    });
  // <lang lang="zh-CN">npm ci 已按锁核 tarball，组件仍须来自本次独占消费目录且版本与发布记录一致。</lang><lang lang="en">npm ci verifies archive integrity. Package manifests must still come from this dedicated consumer and match their release identities.</lang>
  for (const [name, pkg] of packages) {
    const installed = read("reference/formal-pages/node_modules/" + name + "/package.json");
    assert(installed.name === name && installed.version === pkg.version, "Formal dependency installation differs: " + name);
  }
  return { packages, require: createRequire(path.join(consumer, "package.json")), consumer, runtimeTrees, releaseCommit };
}
