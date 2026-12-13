/**
 * @file
 * @lang zh-CN 正式站点包锁和已冻结参考源码的通过及拒绝验收。
 * @lang en Acceptance and rejection coverage for the formal package lock and frozen reference sources.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { verifyFormalPackageLock, verifyFormalSourceTrees } from "./formal-reference-inputs.mjs";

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

test("every retained package tree belongs to its frozen source and exact package path", () => {
  assert.equal(verifyFormalSourceTrees(plan, definition, trees, observedTree), 43);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees.slice(1), observedTree), /coverage/u);
  const moved = structuredClone(trees);
  moved[0].path = "packages/unrelated";
  assert.throws(() => verifyFormalSourceTrees(plan, definition, moved, observedTree), /binding/u);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, () => "0".repeat(40)), /tree changed/u);
});

// <lang><zh-CN>运行树只用于站点绘制，原发行树和其余包仍独立闭合。</zh-CN><en>The runtime trees only render the site; the original release trees and all other packages remain independently verified.</en></lang>
test("pins the two Portal runtime trees independently of the release trees", () => {
  const runtimeTrees = read("reference/formal-pages/portal-runtime-trees.json");
  const runtime = { trees: runtimeTrees, readReleaseTree: directory => observedTree("main-repo", directory) };
  const current = (source, directory) => {
    const row = trees.find(item => item.source === source && item.path === directory);
    return runtimeTrees[row.package] ?? row.tree;
  };
  assert.equal(verifyFormalSourceTrees(plan, definition, trees, current, runtime), 43);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, observedTree, runtime), /Pinned Portal runtime tree changed/u);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, current, {...runtime, readReleaseTree: () => "0".repeat(40)}), /Frozen release package tree changed/u);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, current, {...runtime, trees: {...runtimeTrees, "@hia-doc/cli": "0".repeat(40)}}), /runtime package scope/u);
  assert.throws(() => verifyFormalSourceTrees(plan, {...definition, packageApis: ["@hia-doc/renderer-html"]}, trees, current, runtime), /formal content source/u);
  const changedOther = (source, directory) => directory==="apps/cli" ? "0".repeat(40) : current(source,directory);
  assert.throws(() => verifyFormalSourceTrees(plan, definition, trees, changedOther, runtime), /Frozen package tree changed/u);
});
