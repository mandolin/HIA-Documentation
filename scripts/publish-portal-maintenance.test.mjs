/**
 * @lang zh-CN 核验 1.2.0 单包授权和公开标签状态。
 * @lang en Verify single-package authorization and registry tags for the 1.2.0 cohort.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { authorizePortalPackage, classifyPortalPackage } from "./publish-portal-maintenance.mjs";

const planBytes = readFileSync(new URL("../release/wp178-portal-1.2.0.json", import.meta.url));
const plan = JSON.parse(planBytes);
const approval = JSON.parse(readFileSync(new URL("../release/wp178-portal-1.2.0-authorization.json", import.meta.url), "utf8"));
const digest = createHash("sha256").update(planBytes).digest("hex");
const branch = "refs/heads/release/wp178-portal-1.2.0";
const theme = { ...plan.packages[0], ...plan.packages[0].candidate };
const request = {
  GITHUB_REPOSITORY: plan.repository,
  GITHUB_REF: branch,
  GITHUB_WORKFLOW_REF: plan.repository + "/.github/workflows/npm-trusted-publish.yml@" + branch,
  GITHUB_EVENT_NAME: "workflow_dispatch",
  GITHUB_ACTOR_ID: "8800124",
  PORTAL_TRIGGERING_ACTOR: "mandolin",
  PORTAL_PACKAGE: theme.name,
  PORTAL_CONFIRMATION: "publish " + theme.name + "@1.2.0 via latest",
  PORTAL_MODE: "publish",
};

test("requires the exact approved archive and the owner dispatch", () => {
  // <lang><zh-CN>对照已启用的授权形态，再独立证明关闭状态永远拒绝写入。</zh-CN><en>Check the approved shape and independently prove that a closed window rejects publication.</en></lang>
  const open = { ...approval, publicationApproved: true };
  assert.equal(authorizePortalPackage(plan, open, digest, request), 0);
  assert.throws(() => authorizePortalPackage(plan, { ...open, publicationApproved: false }, digest, request), /closed/u);
  assert.throws(() => authorizePortalPackage(plan, open, digest, { ...request, GITHUB_EVENT_NAME: "push" }));
  assert.throws(() => authorizePortalPackage(plan, open, digest, { ...request, PORTAL_TRIGGERING_ACTOR: "another-actor" }));
  assert.throws(() => authorizePortalPackage(plan, open, digest, { ...request, PORTAL_PACKAGE: "@hia-doc/core" }));
  assert.throws(() => authorizePortalPackage(plan, open, digest, { ...request, PORTAL_CONFIRMATION: request.PORTAL_CONFIRMATION.replace("latest", "next") }));
});

test("keeps next while distinguishing a pending slot and a published package", () => {
  const packument = {
    name: theme.name,
    "dist-tags": Object.fromEntries(Object.entries(theme.baseline).map(([label, tag]) => [label, tag.version])),
    versions: Object.fromEntries(Object.values(theme.baseline).map(tag => [tag.version, { dist: { integrity: tag.integrity } }])),
  };
  assert.equal(classifyPortalPackage(theme, plan.version, packument).state, "pending");
  packument.versions[plan.version] = { name: theme.name, version: plan.version, dist: { integrity: theme.integrity } };
  assert.equal(classifyPortalPackage(theme, plan.version, packument).state, "propagating");
  packument["dist-tags"].latest = plan.version;
  assert.equal(classifyPortalPackage(theme, plan.version, packument).state, "public");
  packument["dist-tags"].next = plan.version;
  assert.throws(() => classifyPortalPackage(theme, plan.version, packument), /next tag drift/u);
});
