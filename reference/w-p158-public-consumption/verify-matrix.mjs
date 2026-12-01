/** @file @lang zh-CN 核对正式公开包的安装、签名和领域实链。 @lang en Verify installed public packages, cryptographic proofs and four-domain generation. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = file => JSON.parse(readFileSync(file, "utf8"));
const lock = read("package-lock.json");
const names = Object.keys(lock.packages[""].dependencies);
assert.equal(names.length,45);
assert.equal(Object.keys(lock.packages).length,99);
for (const [file,row] of Object.entries(lock.packages)) {
  if (file) assert.equal(read(file+"/package.json").version,row.version);
}
const audit = read(process.argv[2]);
assert(!audit.invalid?.length && !audit.missing?.length);
const verified = audit.verified.filter(item=>item.version==="1.0.0" && item.attestationBundles?.length).map(item=>item.name);
assert.deepEqual([...new Set(verified)].sort(),names.sort());
assert.equal(read("evidence/advisories.json").metadata.vulnerabilities.total,0);
const exports = read("evidence/exports.json");
const domains = read("evidence/four-domains.json");
const jsondoc = read("evidence/jsondoc.json");
assert.equal(exports.packageCount,45);
assert.equal(exports.entries,129);
assert.equal(exports.help.length,7);
assert(domains.passed && jsondoc.snapshotExact);
assert.equal(domains.checkedOriginalFiles,767);
console.log(JSON.stringify({os:process.platform,node:process.versions.node,installed:98,verified:verified.length,entries:129,commands:7,domains:true,advisories:0}));
