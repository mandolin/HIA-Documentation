/**
 * @file
 * @lang zh-CN 从固定源码复制本站三项运行包，构建独立维护归档并只读检查发布身份。
 * @lang en Assemble three maintenance archives from pinned runtime sources and audit their publishing identities without registry writes.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { verifySiteRuntimeBytes } from "./formal-site-runtime.mjs";
import { probeOidc } from "./publish-npm-candidate.mjs";

const repository = "mandolin/HIA-Documentation";
const scope = new Map([
  ["@hia-doc/theme-default", "packages/theme-default"],
  ["@hia-doc/renderer-html", "packages/renderer-html"],
  ["@hia-doc/cli", "apps/cli"]
]);
const registry = "https://registry.npmjs.org/";
const version = "1.1.0";
const sha512 = /^sha512-[A-Za-z0-9+/]{86}==$/u;
const read = file => JSON.parse(readFileSync(file, "utf8"));

/**
 * @lang zh-CN 固定维护范围、依赖波次、历史标签与原运行源码。
 * @lang en Bind release scope, dependency waves, baseline tags and the runtime source commit.
 */
export function validatePortalMaintenance(plan) {
  assert.equal(plan.repository, repository);
  assert.equal(plan.version, version);
  assert.equal(plan.publicationApproved, false);
  assert.match(plan.sourceCommit, /^[a-f0-9]{40}$/u);
  assert.deepEqual(plan.packages.map(entry => entry.name), [...scope.keys()]);
  for (const item of plan.packages) {
    assert.equal(item.directory, scope.get(item.name));
    assert.equal(item.baseline.latest.version, "1.0.0");
    assert.equal(item.baseline.next.version, "1.0.0-rc.2");
    assert.match(item.integrity, sha512);
    assert.match(item.sha256, /^[a-f0-9]{64}$/u);
    assert.match(item.baseline.latest.integrity, sha512);
    assert.match(item.baseline.next.integrity, sha512);
  }
  return plan;
}

/**
 * @lang zh-CN 把工作区精确依赖转换成归档版本，只有三项同行包升级。
 * @lang en Resolve exact workspace links against the release cohort, advancing only the three runtime packages.
 */
export function resolvePortalManifest(manifest) {
  assert(scope.has(manifest.name));
  assert.equal(manifest.version, "1.0.0");
  assert.equal(manifest.publishConfig.access, "public");
  const dependencies = Object.fromEntries(Object.entries(manifest.dependencies ?? {}).map(([name, range]) => {
    assert(name.startsWith("@hia-doc/"));
    assert.equal(range, "workspace:*");
    return [name, scope.has(name) ? version : "1.0.0"];
  }));
  return { ...manifest, version, ...(manifest.dependencies ? { dependencies } : {}) };
}

/**
 * @lang zh-CN 确认目标版本空闲并逐一核对现有标签及其摘要。
 * @lang en Require a free version slot and verify each existing tag and its integrity.
 */
export function verifyPublishedPortalBaseline(item, packument) {
  assert.equal(packument.name, item.name);
  assert(!Object.hasOwn(packument.versions, version), "Maintenance version already exists: " + item.name);
  for (const [name, baseline] of Object.entries(item.baseline)) {
    assert.equal(packument["dist-tags"][name], baseline.version, "Tag drift: " + item.name + " " + name);
    assert.equal(packument.versions[baseline.version]?.dist?.integrity, baseline.integrity);
  }
}

/**
 * @lang zh-CN 仅在隔离副本改写包级版本，逐字节验证归档内运行文件来自已固定的构建。
 * @lang en Change package manifests in isolated copies and verify packed runtime bytes against their pinned build.
 */
function packArchives(plan, source, output, npm) {
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: source, encoding: "utf8" }).trim();
  assert.equal(commit, plan.sourceCommit);
  execFileSync("git", ["diff", "--exit-code", "HEAD", "--", ...scope.values()], { cwd: source, stdio: "inherit" });
  mkdirSync(output, { recursive: true });
  const temporary = mkdtempSync(path.join(tmpdir(), "hia-portal-maintenance-"));
  return plan.packages.map(item => {
    const original = path.join(source, item.directory);
    const prepared = path.join(temporary, item.name.split("/")[1]);
    mkdirSync(prepared);
    const declared = read(path.join(original, "package.json"));
    // <lang><zh-CN>只复制该包已声明的发行文件，锁定原有二进制入口和导出。</zh-CN><en>Copy only declared distribution files and preserve the binary and export map.</en></lang>
    assert.deepEqual(declared.files.filter(file => file !== "USAGE.md"), ["dist", "README.md", "LICENSE"]);
    for (const member of declared.files) cpSync(path.join(original, member), path.join(prepared, member), { recursive: true });
    const expected = resolvePortalManifest(declared);
    writeFileSync(path.join(prepared, "package.json"), JSON.stringify(expected, null, 2) + "\n");
    const packed = JSON.parse(execFileSync(process.execPath, [npm, "pack", "--ignore-scripts", "--json", "--pack-destination", output], {
      cwd: prepared, encoding: "utf8", timeout: 30000
    }))[0];
    assert.equal(packed.name, item.name);
    assert.equal(packed.version, version);
    const archive = path.join(output, packed.filename);
    const bytes = readFileSync(archive);
    const integrity = "sha512-" + createHash("sha512").update(bytes).digest("base64");
    assert.equal(integrity, packed.integrity);
    assert.equal(integrity, item.integrity, "Frozen archive SRI mismatch: " + item.name);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    assert.equal(sha256, item.sha256, "Frozen archive SHA-256 mismatch: " + item.name);
    assert.deepEqual(JSON.parse(execFileSync("tar", ["-xOzf", archive, "package/package.json"], { encoding: "utf8" })), expected);
    return { name: item.name, version, filename: packed.filename, sha256,
      integrity, files: verifySiteRuntimeBytes(original, archive), dependencies: expected.dependencies ?? {} };
  });
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const [mode, planFile, source, out, npm] = process.argv.slice(2);
  assert(["local", "audit"].includes(mode));
  assert(path.isAbsolute(npm), "Pass the installed npm CLI entry path.");
  const plan = validatePortalMaintenance(read(planFile));
  const output = path.resolve(out);
  const archives = packArchives(plan, path.resolve(source), output, npm);
  const checks = [];
  if (mode === "audit") {
    assert.equal(process.env.GITHUB_REPOSITORY, repository);
    assert.equal(process.env.GITHUB_WORKFLOW_REF, repository + "/.github/workflows/npm-trusted-publish.yml@" + process.env.GITHUB_REF);
    for (const item of plan.packages) {
      const response = await fetch(registry + encodeURIComponent(item.name), { signal: AbortSignal.timeout(15000) });
      assert.equal(response.status, 200);
      verifyPublishedPortalBaseline(item, await response.json());
      checks.push({ name: item.name, ...await probeOidc(item.name, process.env) });
    }
  }
  const receipt = { mode, publicationApproved: false, sourceCommit: plan.sourceCommit, version, archives, checks };
  writeFileSync(path.join(output, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
  console.log(JSON.stringify(receipt));
  if (mode === "audit") assert(checks.every(item => item.verified), "Some trusted-publisher bindings need attention.");
}
