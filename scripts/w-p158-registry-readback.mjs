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
    // <lang lang="zh-CN">测试同一资源的编码和表示选项。只接受精确原摘要。</lang><lang lang="en">Try encoding and representation variants of the same official resource. Preserve the exact pinned digest.</lang>
    const reference = url.pathname;
    const upper = reference.replace(/%2f/giu, "%2F");
    const variants = {
      query: reference + "?hia-attestation-refresh=" + randomUUID(),
      upper,
      unpacked: reference.replace(/%2f/giu, "/"),
      escaped: upper.replaceAll("@", "%40"),
      rawAccept: reference,
      noStore: reference,
      uppercaseNoStore: upper,
    };
    report.variants = {};
    for (const [kind, route] of Object.entries(variants)) {
      try {
        const reply = await fetch(registry + route, {
          redirect: "error",
          signal: AbortSignal.timeout(15000),
          cache: kind.endsWith("Store") ? "no-store" : "no-cache",
          headers: { Accept: kind === "rawAccept" ? "*/*" : "application/json", "Cache-Control": "no-cache" },
        });
        const body = Buffer.from(await reply.arrayBuffer());
        const digest = createHash("sha256").update(body).digest("hex");
        report.variants[kind] = [reply.status, digest, reply.headers.get("cf-cache-status"), reply.headers.get("cf-ray")];
      } catch (error) {
        report.variants[kind] = [error.name];
      }
    }
  }
  console.log(JSON.stringify(report));
  // <lang lang="zh-CN">只保存有差异的公开响应，供逐字段比较。</lang><lang lang="en">Keep only differing public responses for field-by-field comparison.</lang>
  if (report.expected !== report.actual) {
    await writeFile("wp158-readback/" + row.name.split("/").at(-1) + ".json", proof.body);
  }
  await writeFile("wp158-readback/summary.ndjson", JSON.stringify(report) + "\n", { flag: "a" });
}
