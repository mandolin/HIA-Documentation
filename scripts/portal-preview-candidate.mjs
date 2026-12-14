/**
 * @file
 * @lang zh-CN 从正式站的已验 npm 运行归档准备 Python Portal 维护候选，并验证发布者身份。
 * @lang en Prepare the Python Portal maintenance cohort from verified site runtime archives and audit publisher identity.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { checkArchive } from "./npm-prerelease-candidate.mjs";
import { verifySiteRuntimeBytes } from "./formal-site-runtime.mjs";
import { probeOidc } from "./publish-npm-candidate.mjs";

const repository = "mandolin/HIA-Documentation";
const branch = "refs/heads/release/wp178-portal-1.2.0";
const version = "1.2.0";
const siteVersion = "1.0.0";
const scope = new Map([
  ["@hia-doc/theme-default", "packages/theme-default"],
  ["@hia-doc/renderer-html", "packages/renderer-html"],
  ["@hia-doc/cli", "apps/cli"]
]);
const sha256 = /^[a-f0-9]{64}$/u;
const sri = /^sha512-[A-Za-z0-9+/]{86}==$/u;
const read = file => JSON.parse(readFileSync(file, "utf8"));

/**
 * @lang zh-CN 锁定共同版本、三个包、原归档及标签基线；审计前必须补齐候选摘要。
 * @lang en Bind the common version, three packages, original archives, and current tags. Audit requires candidate digests.
 */
export function validatePlan(plan, requireFrozen) {
  assert.equal(plan.repository, repository);
  assert.equal(plan.version, version);
  assert.equal(plan.publicationApproved, false);
  assert.match(plan.sourceCommit, /^[a-f0-9]{40}$/u);
  assert(Number.isSafeInteger(plan.runtimeRun) && plan.runtimeRun > 0);
  assert.deepEqual(plan.packages.map(pkg => pkg.name), [...scope.keys()]);
  for (const pkg of plan.packages) {
    assert.equal(pkg.upstream, pkg.name.slice(1).replace("/", "-") + "-" + siteVersion + ".tgz");
    assert.match(pkg.upstreamSha256, sha256);
    assert.match(pkg.upstreamIntegrity, sri);
    assert.deepEqual(Object.keys(pkg.baseline).sort(), ["latest", "next"]);
    assert.equal(pkg.baseline.latest.version, "1.1.0");
    assert.equal(pkg.baseline.next.version, "1.0.0-rc.2");
    for (const tag of Object.values(pkg.baseline)) assert.match(tag.integrity, sri);
    if (requireFrozen || pkg.candidate) {
      assert(pkg.candidate, "Missing frozen candidate for " + pkg.name);
      assert.match(pkg.candidate.sha256, sha256);
      assert.match(pkg.candidate.integrity, sri);
    }
  }
}

/**
 * @lang zh-CN 仅改写候选版本以及同行的三个精确依赖；材料必须来自原维护仓。
 * @lang en Change only the candidate version and exact intra-cohort dependencies from the original owner.
 */
export function prepareManifest(original) {
  assert.equal(original.version, siteVersion);
  assert(original.publishConfig?.access === "public");
  assert.equal(original.repository?.url, "git+https://github.com/" + repository + ".git");
  assert.equal(original.repository.directory, scope.get(original.name));
  assert.deepEqual(original.files.filter(file => file !== "USAGE.md"), ["dist", "README.md", "LICENSE"]);
  const dependencies = Object.fromEntries(Object.entries(original.dependencies ?? {}).map(([name, range]) => {
    assert(name.startsWith("@hia-doc/") && range === siteVersion, "Unexpected existing runtime edge: " + name);
    return [name, scope.has(name) ? version : range];
  }));
  return { ...original, version, ...(original.dependencies ? { dependencies } : {}) };
}

/**
 * @lang zh-CN 核验 Registry 上的空闲槽位及两个既有标签，防止意外覆盖或标签漂移。
 * @lang en Check the unused registry slot and both existing tags, rejecting overrides or tag drift.
 */
export function verifyRegistryBaseline(pkg, registry) {
  assert.equal(registry.name, pkg.name);
  assert(!Object.hasOwn(registry.versions, version), "Version already exists: " + pkg.name);
  for (const [tag, expected] of Object.entries(pkg.baseline)) {
    assert.equal(registry["dist-tags"][tag], expected.version, "Tag drift: " + pkg.name + " " + tag);
    assert.equal(registry.versions[expected.version]?.dist?.integrity, expected.integrity, "Tag integrity drift: " + pkg.name + " " + tag);
  }
}

/**
 * @lang zh-CN 在独立临时目录重打包；原工件只读，通过成员检查后才提取。
 * @lang en Repack in an isolated temporary directory. Extract original files only after digest and member checks.
 */
function packOne(pkg, upstream, output, npm) {
  const archive = path.join(upstream, pkg.upstream);
  const work = mkdtempSync(path.join(tmpdir(), "hia-portal120-"));
  try {
    const original = JSON.parse(execFileSync("tar", ["-xOzf", archive, "package/package.json"], { encoding: "utf8" }));
    assert.equal(original.name, pkg.name);
    const observed = checkArchive(archive, original, { version: siteVersion }, work);
    assert.equal(observed.sha256, pkg.upstreamSha256);
    assert.equal(observed.integrity, pkg.upstreamIntegrity);
    // <lang><zh-CN>除了许可证、README、CLI 使用说明和 dist，归档其余成员均拒绝，避免发布无关内容。</zh-CN><en>Permit only the license, README, CLI usage notes and dist. Reject other members before repacking.</en></lang>
    const members = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" }).trim().split(/\r?\n/u);
    const allowed = new Set(["package/package.json", ...original.files.filter(file => file !== "dist").map(file => "package/" + file)]);
    assert(members.every(file => allowed.has(file) || file.startsWith("package/dist/")));
    execFileSync("tar", ["-xzf", archive, "-C", work]);
    const root = path.join(work, "package");
    const manifest = prepareManifest(original);
    writeFileSync(path.join(root, "package.json"), JSON.stringify(manifest, null, 2) + "\n");
    const [packed] = JSON.parse(execFileSync(process.execPath, [npm, "pack", "--ignore-scripts", "--json", "--pack-destination", output], {
      cwd: root, encoding: "utf8", timeout: 30000
    }));
    const result = path.join(output, packed.filename);
    const digest = checkArchive(result, manifest, { version }, root);
    assert.equal(digest.integrity, packed.integrity);
    assert.deepEqual(JSON.parse(execFileSync("tar", ["-xOzf", result, "package/package.json"], { encoding: "utf8" })), manifest);
    if (pkg.candidate) {
      assert.equal(digest.sha256, pkg.candidate.sha256, "Frozen SHA-256 changed: " + pkg.name);
      assert.equal(digest.integrity, pkg.candidate.integrity, "Frozen integrity changed: " + pkg.name);
    }
    return { name: pkg.name, version, ...digest, runtimeFiles: verifySiteRuntimeBytes(root, result), dependencies: manifest.dependencies ?? {} };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const [mode, planFile, input, destination, npm] = process.argv.slice(2);
  assert(["prepare", "audit"].includes(mode));
  assert(path.isAbsolute(npm));
  const plan = read(planFile);
  validatePlan(plan, mode === "audit");
  const output = path.resolve(destination);
  mkdirSync(output);
  const archives = plan.packages.map(pkg => packOne(pkg, path.resolve(input), output, npm));
  const publishers = [];
  if (mode === "audit") {
    assert.equal(process.env.GITHUB_REPOSITORY, repository);
    assert.equal(process.env.GITHUB_REF, branch);
    assert.equal(process.env.GITHUB_WORKFLOW_REF, repository + "/.github/workflows/npm-trusted-publish.yml@" + branch);
    for (const pkg of plan.packages) {
      const response = await fetch("https://registry.npmjs.org/" + encodeURIComponent(pkg.name), { signal: AbortSignal.timeout(15000) });
      assert.equal(response.status, 200);
      verifyRegistryBaseline(pkg, await response.json());
      publishers.push({ name: pkg.name, ...await probeOidc(pkg.name, process.env) });
    }
  }
  const receipt = { mode, version, publicationApproved: false, sourceCommit: plan.sourceCommit, runtimeRun: plan.runtimeRun, archives, publishers };
  writeFileSync(path.join(output, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
  console.log(JSON.stringify(receipt));
  assert(publishers.every(item => item.verified), "A trusted publisher requires attention.");
}
