/**
 * @file
 * @lang zh-CN 覆盖独立维护批的旧标签、精确依赖及审批拒绝门禁。
 * @lang en Exercise frozen tags, exact dependencies and the closed release approval gate.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { resolvePortalManifest, validatePortalMaintenance, verifyPublishedPortalBaseline } from "./portal-maintenance-candidate.mjs";

const plan = JSON.parse(readFileSync(new URL("../release/portal-maintenance-1.1.0.json", import.meta.url), "utf8"));

test("only frozen runtime packages advance and the audit cannot claim approval", () => {
  assert.equal(validatePortalMaintenance(plan), plan);
  assert.throws(() => validatePortalMaintenance({ ...plan, publicationApproved: true }));
  assert.throws(() => validatePortalMaintenance({ ...plan, packages: plan.packages.slice(1) }));
  const render = { name: "@hia-doc/renderer-html", version: "1.0.0", publishConfig: { access: "public" },
    dependencies: { "@hia-doc/core": "workspace:*", "@hia-doc/theme-default": "workspace:*" } };
  assert.deepEqual(resolvePortalManifest(render).dependencies, { "@hia-doc/core": "1.0.0", "@hia-doc/theme-default": "1.1.0" });
  assert.throws(() => resolvePortalManifest({ ...render, dependencies: { "@hia-doc/core": "*" } }));
});

test("the existing version, existing tags and occupied target slot are distinguished", () => {
  const [item] = plan.packages;
  const info = { name: item.name, "dist-tags": {}, versions: {} };
  for (const [tag, record] of Object.entries(item.baseline)) {
    info["dist-tags"][tag] = record.version;
    info.versions[record.version] = { dist: { integrity: record.integrity } };
  }
  verifyPublishedPortalBaseline(item, info);
  assert.throws(() => verifyPublishedPortalBaseline(item, { ...info, versions: { ...info.versions, "1.1.0": {} } }));
  assert.throws(() => verifyPublishedPortalBaseline(item, { ...info, "dist-tags": { ...info["dist-tags"], next: "other" } }));
});
