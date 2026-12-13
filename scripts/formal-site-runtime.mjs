/**
 * @file
 * @lang zh-CN 打包正式站实际运行的三项工具，并验证工作区执行文件与归档内容一致。
 * @lang en Packs the three tools used by the formal site and binds executed workspace files to archive contents.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { FORMAL_SITE_RUNTIME } from "./formal-reference-inputs.mjs";
import { checkArchive } from "./npm-prerelease-candidate.mjs";

/**
 * @lang zh-CN 逐文件核对已构建的运行目录与归档中的执行及资源文件。拒绝遗漏、替换、额外文件和链接。
 * @lang en Compares each built runtime file with its archived executable or resource bytes, rejecting omissions, substitutions, extras and links.
 * @param {string} directory <lang><zh-CN>已固定的运行包目录。</zh-CN><en>Pinned runtime package directory.</en></lang>
 * @param {string} archive <lang><zh-CN>已核归档边界的本次打包文件。</zh-CN><en>Archive from this build whose member boundaries have been checked.</en></lang>
 * @returns {number} <lang><zh-CN>已核运行文件数。</zh-CN><en>Number of verified runtime files.</en></lang>
 */
export function verifySiteRuntimeBytes(directory, archive) {
  // <lang><zh-CN>用归档成员列表核全集，单文件分别比较以免字节跨文件重排混过。</zh-CN><en>Compare the full member set, then compare each file separately so bytes cannot shift between files.</en></lang>
  const members = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" }).trim().split(/\r?\n/u)
    .filter(member => member.startsWith("package/dist/")).sort();
  const files = readdirSync(path.join(directory, "dist"), { recursive: true, withFileTypes: true });
  assert(files.every(file => file.isFile() || file.isDirectory()), "Site runtime dist contains a non-regular file.");
  const entries = files.filter(file => file.isFile()).map(file =>
    path.relative(directory, path.join(file.parentPath, file.name)).split(path.sep).join("/")).sort();
  assert(entries.length > 0 && entries.includes("dist/index.js"), "Site runtime entry is missing.");
  assert.deepEqual(members, entries.map(file => "package/" + file), "Site runtime dist file inventory differs.");
  for (const file of entries) {
    const packed = execFileSync("tar", ["-xOzf", archive, "package/" + file], { maxBuffer: 32 * 1024 * 1024 });
    assert(readFileSync(path.join(directory, file)).equals(packed), "Site runtime dist bytes differ: " + file);
  }
  return entries.length;
}

/**
 * @lang zh-CN 生成站点工作流归档及回执。原 npm 归档保持冻结，运行包的清单版本不表示 npm 发布。
 * @lang en Produces site-workflow archives and a receipt. The npm cohort remains frozen, and runtime manifest versions do not imply npm publication.
 * @param {string} root <lang><zh-CN>本次正式站的受信主仓根。</zh-CN><en>Trusted main repository root for this build.</en></lang>
 * @param {object} formal <lang><zh-CN>已通过正式安装及发行/运行树校验的输入。</zh-CN><en>Inputs validated against formal installation and release/runtime trees.</en></lang>
 * @returns {object} <lang><zh-CN>去路径的归档和源码证据，工件保留在 Pages 目录之外。</zh-CN><en>Path-free archive and source evidence, with archives retained outside the Pages directory.</en></lang>
 */
export function packageFormalSiteRuntime(root, formal) {
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  assert.match(commit, /^[a-f0-9]{40}$/u);
  // <lang><zh-CN>校验工作目录也匹配 Git 锁，以免在已固定提交上打包未提交的运行改动。</zh-CN><en>Bind the workspace to Git as well, preventing uncommitted runtime edits from entering an archive attributed to a pinned commit.</en></lang>
  const directories = Object.values(FORMAL_SITE_RUNTIME);
  const status = spawnSync("git", ["status", "--porcelain", "--untracked-files=normal", "--", ...directories], {
    cwd: root, encoding: "utf8"
  });
  assert(status.status === 0 && status.stdout.trim() === "", "Site runtime source directories must match the checkout.");
  // <lang><zh-CN>校验两条实际工作区加载边，防止打包的渲染器或主题和 CLI 解析到的版本分离。</zh-CN><en>Bind both workspace loading edges so the CLI cannot resolve a renderer or theme different from the archived packages.</en></lang>
  for (const [consumer, dependency] of [["@hia-doc/cli", "@hia-doc/renderer-html"], ["@hia-doc/renderer-html", "@hia-doc/theme-default"]]) {
    const linked = realpathSync(path.join(root, FORMAL_SITE_RUNTIME[consumer], "node_modules", dependency));
    assert.equal(linked, realpathSync(path.join(root, FORMAL_SITE_RUNTIME[dependency])), "Site runtime dependency resolution differs: " + dependency);
  }
  mkdirSync(path.join(root, "dist"), { recursive: true });
  const output = mkdtempSync(path.join(root, "dist", "formal-site-runtime-"));
  // <lang><zh-CN>正式入口通过仓库固定的 pnpm 调用；工作区依赖由同一打包器写为确定版本。</zh-CN><en>The formal entry runs under the repository's pinned pnpm, which packs workspace dependencies as exact versions.</en></lang>
  const pnpm = process.env.npm_execpath;
  assert(pnpm && /^pnpm\.(?:cjs|mjs|js)$/u.test(path.basename(pnpm)), "Run the formal reference build using pnpm.");
  const packages = Object.entries(FORMAL_SITE_RUNTIME).map(([name, relative]) => {
    const directory = path.join(root, relative);
    const manifest = JSON.parse(readFileSync(path.join(directory, "package.json"), "utf8"));
    const release = formal.packages.get(name);
    assert.equal(manifest.name, name);
    assert.equal(manifest.version, release.version, "Site runtime must retain its checked manifest version.");
    const tree = execFileSync("git", ["rev-parse", commit + ":" + relative], { cwd: root, encoding: "utf8" }).trim();
    assert.equal(tree, formal.runtimeTrees[name], "Changed site runtime tree.");
    execFileSync(process.execPath, [pnpm, "--dir", directory, "pack", "--pack-destination", output], {
      cwd: root, stdio: "inherit"
    });
    const archive = path.join(output, name.slice(1).replace("/", "-") + "-" + manifest.version + ".tgz");
    const packed = checkArchive(archive, manifest, { version: manifest.version }, root);
    const runtimeFiles = verifySiteRuntimeBytes(directory, archive);
    return { name, packageManifestVersion: manifest.version, tree, releasedIntegrity: release.integrity, ...packed, runtimeFiles };
  });
  const receipt = { role: "formal-site-build-runtime", sourceCommit: commit, releasedSourceCommit: formal.releaseCommit, packages };
  writeFileSync(path.join(output, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
  return receipt;
}
