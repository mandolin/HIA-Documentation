/**
 * @file
 * @lang zh-CN 逐包发布已验的 Portal 归档，并复核公开出处、内容及干净安装。
 * @lang en Publishes one verified Portal archive per dispatch and reconciles public provenance, integrity, and a clean installation.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { getArtifact, probeOidc, zipMember } from "./publish-npm-candidate.mjs";
import { stablePublishArgs } from "./publish-npm-stable.mjs";
import { validatePlan } from "./portal-preview-candidate.mjs";

const repository = "mandolin/HIA-Documentation";
const repositoryUrl = "https://github.com/" + repository;
const branch = "release/wp178-portal-1.2.0";
const ref = "refs/heads/" + branch;
const workflow = ".github/workflows/npm-trusted-publish.yml";
const registry = "https://registry.npmjs.org";
const root = fileURLToPath(new URL("../", import.meta.url));
const read = file => JSON.parse(readFileSync(file, "utf8"));
const hash = (bytes, algorithm = "sha256", encoding = "hex") => createHash(algorithm).update(bytes).digest(encoding);
const integrity = bytes => "sha512-" + hash(bytes, "sha512", "base64");

/**
 * @lang zh-CN 同时核对独立批准、版本、归档来源、工作流身份和精确包名。
 * @lang en Require independent approval, pinned custody, the workflow identity and the exact requested package.
 */
export function authorizePortalPackage(plan, approval, planDigest, env) {
  validatePlan(plan, true);
  assert.equal(approval.publicationApproved, true, "The maintenance write window is closed.");
  assert.equal(approval.planSha256, planDigest);
  assert.equal(approval.version, plan.version);
  assert.equal(approval.tag, "latest");
  assert.deepEqual(approval.waves, plan.packages.map(item => item.name));
  assert.equal(approval.build.repository, repository);
  assert.equal(approval.build.runId, 49374135984);
  assert.equal(approval.build.artifactId, 16800159190);
  assert.equal(approval.build.artifactSha256, "61b4d41099e9621ecdb6094f7052b7e9aa76397b1e44bae08e233b6f5f7fb9d3");
  assert.match(approval.build.buildCommit, /^[0-9a-f]{40}$/u);
  assert.equal(env.GITHUB_REPOSITORY, repository);
  assert.equal(env.GITHUB_REF, ref);
  assert.equal(env.GITHUB_WORKFLOW_REF, repository + "/" + workflow + "@" + ref);
  assert.equal(env.GITHUB_EVENT_NAME, "workflow_dispatch");
  assert.equal(env.GITHUB_ACTOR_ID, "8800124");
  assert.equal(env.PORTAL_TRIGGERING_ACTOR, "mandolin");
  const index = plan.packages.findIndex(item => item.name === env.PORTAL_PACKAGE);
  assert(index >= 0, "Package is outside the approved Portal batch.");
  assert.equal(env.PORTAL_CONFIRMATION, "publish " + plan.packages[index].name + "@" + plan.version + " via latest");
  assert(["publish", "reconcile"].includes(env.PORTAL_MODE));
  return index;
}

/**
 * @lang zh-CN 核对旧版本与 next，然后区分空闲、传播中和完整公开三种状态。
 * @lang en Check the old versions and next, then distinguish a free slot, propagation and public state.
 */
export function classifyPortalPackage(item, version, packument) {
  assert.equal(packument.name, item.name);
  const tags = packument["dist-tags"];
  const baseline = item.baseline;
  assert.equal(tags.next, baseline.next.version, "next tag drift: " + item.name);
  assert.equal(packument.versions[baseline.next.version]?.dist?.integrity, baseline.next.integrity);
  assert.equal(packument.versions[baseline.latest.version]?.dist?.integrity, baseline.latest.integrity);
  const current = packument.versions[version];
  if (current) {
    assert.equal(current.name, item.name);
    assert.equal(current.version, version);
    assert.equal(current.dist?.integrity, item.integrity);
  }
  assert([baseline.latest.version, version].includes(tags.latest), "latest tag drift: " + item.name);
  if (!current && tags.latest === baseline.latest.version) return { state: "pending" };
  if (!current || tags.latest !== version) return { state: "propagating" };
  return { state: "public", dist: current.dist };
}

/**
 * @lang zh-CN 仅匿名读取公共 npm，允许重试短暂传输故障。
 * @lang en Reads public npm anonymously, allowing only transient transport retries.
 */
async function registryBytes(url, accept = "application/json", allowLag = false) {
  assert.equal(new URL(url).origin, registry);
  for (let attempt = 0; attempt < 4; attempt++) {
    let response;
    try {
      response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(25000),
        headers: { Accept: accept, "Cache-Control": "no-cache" } });
    } catch (error) {
      if (attempt === 3) throw error;
    }
    if (response?.status === 200) return Buffer.from(await response.arrayBuffer());
    if (response) {
      await response.body?.cancel();
      if (allowLag && response.status === 404) return undefined;
      assert([429, 502, 503, 504].includes(response.status) && attempt < 3, "Registry status " + response.status + ": " + new URL(url).pathname);
    }
    await sleep(3500);
  }
  throw new Error("Could not read the registry.");
}

async function observe(item, version) {
  return classifyPortalPackage(item, version, JSON.parse(await registryBytes(registry + "/" + encodeURIComponent(item.name))));
}

/**
 * @lang zh-CN 等待公开状态、签名和出处同时可读。写入结果未知时继续只读对账。
 * @lang en Waits for public metadata, signatures and provenance. An uncertain write is reconciled through reads.
 */
async function waitForPublished(item, version) {
  for (let attempt = 0; attempt < 49; attempt++) {
    const status = await observe(item, version);
    if (status.state === "public" && status.dist.attestations?.url && status.dist.signatures?.length) {
      const url = new URL(status.dist.attestations.url);
      assert(url.pathname.startsWith("/-/npm/v1/attestations/") && !url.search && !url.hash);
      const attestation = await registryBytes(url.href, "application/json", true);
      if (attestation) return { dist: status.dist, attestation };
    }
    if (attempt < 48) await sleep(10000);
  }
  throw new Error("Publication or signatures not yet public for " + item.name + ". Reconcile before repeating a write.");
}

/**
 * @lang zh-CN 核实签名声明对应实际 tarball、分支、工作流和 GitHub 调度记录。
 * @lang en Matches the signed statement, actual tarball, workflow branch and GitHub dispatch.
 */
async function verifyPublicPackage(item, version, observed, expectedCommit, apiToken) {
  const { dist, attestation } = observed;
  const filename = item.name.split("/")[1] + "-" + version + ".tgz";
  assert.equal(dist.tarball, registry + "/" + item.name + "/-/" + filename);
  const bytes = await registryBytes(dist.tarball, "application/octet-stream");
  assert.equal(hash(bytes), item.sha256);
  assert.equal(integrity(bytes), item.integrity);
  const signed = JSON.parse(attestation).attestations.find(entry => entry.predicateType === "https://slsa.dev/provenance/v1");
  assert(signed, "Missing SLSA provenance statement");
  const statement = JSON.parse(Buffer.from(signed.bundle.dsseEnvelope.payload, "base64"));
  assert.equal(statement.predicateType, "https://slsa.dev/provenance/v1");
  assert(statement.subject.some(subject => subject.name === "pkg:npm/" + item.name.replace("@", "%40") + "@" + version
    && subject.digest.sha512 === hash(bytes, "sha512")));
  const definition = statement.predicate.buildDefinition;
  assert.deepEqual(definition.externalParameters.workflow, { ref, repository: repositoryUrl, path: workflow });
  assert.equal(definition.internalParameters.github.event_name, "workflow_dispatch");
  const commit = definition.resolvedDependencies.find(entry => entry.uri === "git+" + repositoryUrl + "@" + ref)?.digest?.gitCommit;
  assert.match(commit, /^[0-9a-f]{40}$/u);
  if (expectedCommit) assert.equal(commit, expectedCommit);
  const invocation = statement.predicate.runDetails.metadata.invocationId;
  const match = /^https:\/\/github\.com\/mandolin\/HIA-Documentation\/actions\/runs\/(\d+)\/attempts\/(\d+)$/u.exec(invocation);
  assert(match, "Unexpected provenance invocation");
  assert(apiToken);
  const run = await fetch("https://api.github.com/repos/" + repository + "/actions/runs/" + match[1], {
    signal: AbortSignal.timeout(25000), headers: { Authorization: "Bearer " + apiToken, Accept: "application/vnd.github+json" }
  });
  assert.equal(run.status, 200);
  const record = await run.json();
  assert.equal(record.head_branch, branch);
  assert.equal(record.head_sha, commit);
  assert.equal(record.event, "workflow_dispatch");
  assert([workflow, workflow + "@" + branch].includes(record.path));
  return { name: item.name, version, latest: version, next: item.baseline.next, bytes: bytes.length,
    sha256: item.sha256, integrity: item.integrity, attestationSha256: hash(attestation), commit, invocation };
}

/**
 * @lang zh-CN 通过新目录和缓存安装实际公开版本，验证锁文件、签名与正常入口。
 * @lang en Installs public packages in a fresh directory and cache and verifies lock entries, signatures and normal entry points.
 */
function verifyCleanInstall(directory, items, version, npmEnv, userConfig, globalConfig) {
  const consumer = path.join(directory, "clean-consumer");
  mkdirSync(consumer);
  writeFileSync(path.join(consumer, "package.json"), JSON.stringify({
    name: "hia-portal-120-consumer", private: true,
    dependencies: Object.fromEntries(items.map(item => [item.name, version]))
  }));
  const config = ["--registry=" + registry + "/", "--userconfig", userConfig, "--globalconfig", globalConfig, "--cache", path.join(consumer, "cache")];
  const run = args => execFileSync("npm", [...args, ...config], { cwd: consumer, env: npmEnv, encoding: "utf8", timeout: 180000 });
  const flags = ["--ignore-scripts", "--engine-strict", "--strict-peer-deps", "--no-audit", "--no-fund"];
  run(["install", "--package-lock-only", ...flags]);
  run(["ci", ...flags]);
  const lockBytes = readFileSync(path.join(consumer, "package-lock.json"));
  const lock = JSON.parse(lockBytes);
  for (const item of items) {
    const location = "node_modules/" + item.name;
    assert.equal(lock.packages[location]?.version, version);
    assert.equal(lock.packages[location].integrity, item.integrity);
    assert.equal(lock.packages[location].resolved, registry + "/" + item.name + "/-/" + item.name.split("/")[1] + "-" + version + ".tgz");
    const manifest = read(path.join(consumer, location, "package.json"));
    assert.equal(manifest.name, item.name);
    assert.equal(manifest.version, version);
  }
  for (const [location, record] of Object.entries(lock.packages)) {
    if (!location) continue;
    assert.equal(new URL(record.resolved).origin, registry);
    assert.match(record.integrity, /^sha512-/u);
    assert(!record.link);
  }
  const signatures = run(["audit", "signatures", "--json"]);
  const audit = JSON.parse(signatures);
  assert.equal(audit.invalid?.length ?? 0, 0);
  assert.equal(audit.missing?.length ?? 0, 0);
  const runNode = args => execFileSync(process.execPath, args, { cwd: consumer, env: npmEnv, encoding: "utf8", timeout: 30000 });
  runNode(["--input-type=module", "-e", 'import assert from "node:assert/strict"; import {getDefaultThemeAssets} from "@hia-doc/theme-default"; const css=getDefaultThemeAssets().find(a=>a.path.endsWith(".css")); assert.match(css.contents,/--hia-tree-indent/u);']);
  if (items.length >= 2) runNode(["--input-type=module", "-e", 'import assert from "node:assert/strict"; import {renderProjectHtmlDocument} from "@hia-doc/renderer-html"; const result=renderProjectHtmlDocument({project:{name:"Public maintenance smoke"},entries:[{id:"java-demo",name:"Java smoke",kind:"java-type",view:"other",symbolId:"java:Demo:Demo",javaReading:{}}]}); assert.ok(result.files.some(f=>f.path==="project-index.json"));']);
  if (items.length === 3) assert.match(runNode(["node_modules/@hia-doc/cli/dist/index.js", "docs", "--help"]), /build/u);
  return { installed: Object.keys(lock.packages).length - 1, npmSignatureVerification: true,
    signatureReceiptSha256: hash(signatures), lockSha256: hash(lockBytes) };
}

/**
 * @lang zh-CN 绑定已批准的托管 ZIP，只有所选包可以写入。
 * @lang en Bind the approved hosted ZIP and permit a write only for the selected package.
 */
async function main(env, output) {
  const planBytes = readFileSync(path.join(root, "release/wp178-portal-1.2.0.json"));
  const plan = JSON.parse(planBytes);
  const approval = read(path.join(root, "release/wp178-portal-1.2.0-authorization.json"));
  const index = authorizePortalPackage(plan, approval, hash(planBytes), env);
  // <lang><zh-CN>审计清单的摘要格式保持不变，发行检查使用同一冻结候选的双摘要。</zh-CN><en>Retain the audit manifest shape while using its exact digest pair for publication.</en></lang>
  const items = plan.packages.map(record => ({ ...record, ...record.candidate }));
  const item = items[index];
  const directory = mkdtempSync(path.join(tmpdir(), "hia-portal-publication-"));
  const zip = path.join(directory, "frozen.zip");
  await getArtifact(approval.build, zip, env.GH_TOKEN, { event: "workflow_dispatch", workflow, branch, name: "portal-preview-1.2.0" });
  const custody = JSON.parse(zipMember(zip, "receipt.json"));
  assert.equal(custody.sourceCommit, plan.sourceCommit);
  assert.equal(custody.version, plan.version);
  assert.deepEqual(custody.archives.map(archive => archive.name), approval.waves);
  assert.equal(custody.mode, "audit");
  assert.equal(custody.publicationApproved, false);
  assert.deepEqual(custody.publishers.map(publisher => publisher.name), approval.waves);
  assert(custody.publishers.every(publisher => publisher.verified && publisher.status === 201));
  const paths = new Map();
  for (const record of items) {
    const filename = record.name.slice(1).replace("/", "-") + "-" + plan.version + ".tgz";
    assert.equal(custody.archives.find(archive => archive.name === record.name).file, filename);
    const bytes = zipMember(zip, filename);
    assert.equal(hash(bytes), record.sha256);
    assert.equal(integrity(bytes), record.integrity);
    const destination = path.join(directory, filename);
    writeFileSync(destination, bytes, { flag: "wx", mode: 0o600 });
    paths.set(record.name, destination);
  }
  const completed = [];
  let selectedState;
  for (const [position, record] of items.entries()) {
    const state = await observe(record, plan.version);
    if (position < index) {
      assert.equal(state.state, "public", "An earlier wave is not public.");
      completed.push(record);
    } else if (position > index) {
      assert.equal(state.state, "pending", "A later wave is already occupied.");
    } else {
      selectedState = state.state;
    }
  }
  const userConfig = path.join(directory, "user.npmrc");
  const globalConfig = path.join(directory, "global.npmrc");
  for (const file of [userConfig, globalConfig]) writeFileSync(file, "", { flag: "wx", mode: 0o600 });
  const npmEnv = Object.fromEntries(Object.entries(env).filter(([name]) => !/^(npm_config_|npm_token$|node_auth_token$|gh_token$|github_token$)/iu.test(name)));
  for (const prior of completed) await verifyPublicPackage(prior, plan.version, await waitForPublished(prior, plan.version), env.GITHUB_SHA, env.GH_TOKEN);
  let writtenInThisInvocation = false;
  if (selectedState === "pending" && env.PORTAL_MODE === "publish") {
    const authority = await probeOidc(item.name, env);
    assert(authority.verified, "npm trusted publishing denied the selected package.");
    const result = spawnSync("npm", stablePublishArgs(paths.get(item.name), userConfig, globalConfig),
      { cwd: directory, env: npmEnv, timeout: 180000, stdio: "inherit" });
    console.log(JSON.stringify({ event: "npm-write-returned", package: item.name, status: result.status }));
    writtenInThisInvocation = result.status === 0;
  }
  const observed = await waitForPublished(item, plan.version);
  const receipt = await verifyPublicPackage(item, plan.version, observed, env.GITHUB_SHA, env.GH_TOKEN);
  const install = verifyCleanInstall(directory, [...completed, item], plan.version, npmEnv, userConfig, globalConfig);
  for (const [position, record] of items.entries()) {
    assert.equal((await observe(record, plan.version)).state, position <= index ? "public" : "pending");
  }
  mkdirSync(output, { recursive: true });
  writeFileSync(path.join(output, "receipt.json"), JSON.stringify({ ...receipt, ...install, writtenInThisInvocation }, null, 2) + "\n", { flag: "wx" });
  console.log(JSON.stringify({ event: "wave-verified", ...receipt, ...install }));
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  assert.equal(process.argv.length, 3);
  await main(process.env, path.resolve(process.argv[2]));
}
