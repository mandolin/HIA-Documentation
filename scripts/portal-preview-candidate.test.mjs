/**
 * @file
 * @lang zh-CN 校验 Python Portal 维护候选的版本、依赖和只读发布边界。
 * @lang en Verify the Python Portal cohort version, dependency graph and read-only publication boundary.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { prepareManifest, validatePlan, verifyRegistryBaseline } from "./portal-preview-candidate.mjs";

const plan = JSON.parse(readFileSync(new URL("../release/wp178-portal-1.2.0.json", import.meta.url)));

test("binds the three archives and refuses publication approval during audit", () => {
  validatePlan(plan, false);
  assert.throws(() => validatePlan({ ...plan, publicationApproved: true }, false));
  const unpinned = structuredClone(plan);
  delete unpinned.packages[0].candidate;
  assert.throws(() => validatePlan(unpinned, true), /Missing frozen candidate/u);
  assert.throws(() => validatePlan({ ...plan, packages: plan.packages.slice(1) }, false));
});

test("advances only the three Portal package versions", () => {
  const cli = JSON.parse(readFileSync(new URL("../apps/cli/package.json", import.meta.url)));
  cli.dependencies = Object.fromEntries(Object.keys(cli.dependencies).map(name => [name, "1.0.0"]));
  const packed = prepareManifest(cli);
  assert.equal(packed.version, "1.2.0");
  assert.equal(packed.dependencies["@hia-doc/renderer-html"], "1.2.0");
  assert.equal(packed.dependencies["@hia-doc/core"], "1.0.0");
  assert.deepEqual(packed.bin, cli.bin);
  assert.throws(() => prepareManifest({ ...cli, repository: { ...cli.repository, directory: "packages/other" } }));
});

test("accepts unchanged tags and refuses a write or public drift", () => {
  const pkg = plan.packages[0];
  const registry = { name: pkg.name, "dist-tags": {}, versions: {} };
  for (const [tag, value] of Object.entries(pkg.baseline)) {
    registry["dist-tags"][tag] = value.version;
    registry.versions[value.version] = { dist: { integrity: value.integrity } };
  }
  verifyRegistryBaseline(pkg, registry);
  registry["dist-tags"].next = "1.2.0-rc.1";
  assert.throws(() => verifyRegistryBaseline(pkg, registry), /Tag drift/u);
  registry["dist-tags"].next = pkg.baseline.next.version;
  registry.versions["1.2.0"] = {};
  assert.throws(() => verifyRegistryBaseline(pkg, registry), /Version already exists/u);
});
