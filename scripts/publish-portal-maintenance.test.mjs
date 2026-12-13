/**
 * @file
 * @lang zh-CN 核对维护批批准范围、标签约束与传播状态。
 * @lang en Exercises approval boundaries, tags and propagation states for the maintenance batch.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { authorizePortalPackage, classifyPortalPackage } from "./publish-portal-maintenance.mjs";

const bytes = readFileSync(new URL("../release/portal-maintenance-1.1.0.json", import.meta.url));
const plan = JSON.parse(bytes);
const digest = createHash("sha256").update(bytes).digest("hex");
const approval = JSON.parse(readFileSync(new URL("../release/portal-maintenance-1.1.0-authorization.json", import.meta.url)));
const ref = "refs/heads/release/wp174-portal-maintenance";
const env = { GITHUB_REPOSITORY: plan.repository, GITHUB_REF: ref,
  GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_WORKFLOW_REF: plan.repository + "/.github/workflows/npm-trusted-publish.yml@" + ref,
  PORTAL_MODE: "publish", PORTAL_PACKAGE: "@hia-doc/theme-default", PORTAL_CONFIRMATION: "publish @hia-doc/theme-default@1.1.0 via latest" };

test("only the exact approved maintenance package and workflow can publish", () => {
  const authorized = { ...approval, publicationApproved: true };
  assert.equal(authorizePortalPackage(plan, authorized, digest, env), 0);
  assert.throws(() => authorizePortalPackage(plan, { ...approval, publicationApproved: false }, digest, env));
  assert.throws(() => authorizePortalPackage(plan, authorized, digest, { ...env, PORTAL_PACKAGE: "@hia-doc/javadoc-spec" }));
  assert.throws(() => authorizePortalPackage(plan, authorized, digest, { ...env, GITHUB_EVENT_NAME: "push" }));
  assert.throws(() => authorizePortalPackage(plan, authorized, digest, { ...env, PORTAL_CONFIRMATION: "publish a different package" }));
});

test("next, original bytes and latest constrain transitions and resumptions", () => {
  const [item] = plan.packages;
  const model = { name: item.name, "dist-tags": { latest: item.baseline.latest.version, next: item.baseline.next.version },
    versions: { [item.baseline.latest.version]: { dist: { integrity: item.baseline.latest.integrity } },
      [item.baseline.next.version]: { dist: { integrity: item.baseline.next.integrity } } } };
  assert.equal(classifyPortalPackage(item, plan.version, model).state, "pending");
  model.versions[plan.version] = { name: item.name, version: plan.version, dist: { integrity: item.integrity } };
  assert.equal(classifyPortalPackage(item, plan.version, model).state, "propagating");
  model["dist-tags"].latest = plan.version;
  assert.equal(classifyPortalPackage(item, plan.version, model).state, "public");
  assert.throws(() => classifyPortalPackage(item, plan.version, { ...model, "dist-tags": { ...model["dist-tags"], next: plan.version } }));
  model.versions[plan.version].dist.integrity = "different";
  assert.throws(() => classifyPortalPackage(item, plan.version, model));
});
