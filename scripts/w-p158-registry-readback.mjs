/**
 * @file
 * @lang zh-CN 比较发行前序包的公开 npm 出处响应与已验摘要。
 * @lang en Compare the prerequisite packages' public npm provenance responses with their verified digests.
 */
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

const registry = "https://registry.npmjs.org";
const approvalUrl = "https://raw.githubusercontent.com/mandolin/HIA-Documentation/08c55b7b2d76036bd41327fe679702db2a037953/release/stable-authorization.json";

/** @lang zh-CN 使用与发行检查相同的匿名请求条件。 @lang en Use the same anonymous request conditions as the publication check. */
async function read(url, accept = "application/json") {
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(25000),
    headers: { Accept: accept, "Cache-Control": "no-cache" },
  });
  assert.equal(response.status, 200, url);
  return { body: Buffer.from(await response.arrayBuffer()), headers: response.headers };
}

const frozen = JSON.parse((await read(approvalUrl)).body);
assert.equal(frozen.verified.length, 27);
await mkdir("wp158-readback", { recursive: true });
for (const row of frozen.verified) {
  // <lang lang="zh-CN">先读相同包清单及 tarball，保留发行检查的请求顺序。</lang><lang lang="en">Read the same packument and tarball in publication-check order.</lang>
  const pkg = JSON.parse((await read(registry + "/" + encodeURIComponent(row.name))).body);
  const dist = pkg.versions["1.0.0"].dist;
  const archive = await read(dist.tarball, "application/octet-stream");
  assert.equal("sha512-" + createHash("sha512").update(archive.body).digest("base64"), row.integrity);
  const url = new URL(dist.attestations.url);
  assert.equal(url.origin, registry);
  const proof = await read(url.href);
  // <lang lang="zh-CN">记录可区分缓存与表示的公开头及签名包类型。</lang><lang lang="en">Retain public headers and bundle types that distinguish caching and representation.</lang>
  const report = {
    package: row.name,
    path: url.pathname,
    expected: row.attestationsSha256,
    actual: createHash("sha256").update(proof.body).digest("hex"),
    types: JSON.parse(proof.body).attestations.map((item) => item.predicateType),
    headers: Object.fromEntries(["age", "cf-cache-status", "cf-ray", "etag", "last-modified", "content-encoding", "content-type"].map((key) => [key, proof.headers.get(key)])),
  };
  if (row.name === "@hia-doc/html-doc-adapter" || report.expected !== report.actual) {
    // <lang lang="zh-CN">以独立请求键读取同一官方资源，记录原始摘要和两种证明。</lang><lang lang="en">Read the same official resource with a separate request key and capture both proof types and the exact digest.</lang>
    url.searchParams.set("hia-attestation-refresh", randomUUID());
    const fresh = await read(url.href);
    report.refreshed = {
      digest: createHash("sha256").update(fresh.body).digest("hex"),
      types: JSON.parse(fresh.body).attestations.map((item) => item.predicateType),
      cache: fresh.headers.get("cf-cache-status"),
    };
    assert.deepEqual(new Set(report.refreshed.types), new Set(["https://slsa.dev/provenance/v1", "https://github.com/npm/attestation/tree/main/specs/publish/v0.1"]));
    assert.equal(report.refreshed.digest, report.expected, row.name);
  }
  console.log(JSON.stringify(report));
  // <lang lang="zh-CN">只保存有差异的公开响应，供逐字段比较。</lang><lang lang="en">Keep only differing public responses for field-by-field comparison.</lang>
  if (report.expected !== report.actual) {
    await writeFile("wp158-readback/" + row.name.split("/").at(-1) + ".json", proof.body);
  }
  await writeFile("wp158-readback/summary.ndjson", JSON.stringify(report) + "\n", { flag: "a" });
}
