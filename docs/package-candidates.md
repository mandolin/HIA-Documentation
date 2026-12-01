# Published packages, development candidates and runtime support

The main repository packages in the published 1.0.0 cohort and the current checkout declare Node.js **`^22.23.4 || ^24.22.1`** for its private
workspace root and all fourteen npm packages. These floors are the tested patches
on the supported Node.js 22 and 24 lines. CI tests their latest patches on Linux
and Windows; publishing continues to use Node.js 24. Other major versions and
earlier patches are outside the verified integrated support range. The six .NET packages declare broader 22.x/24.x engine ranges for standalone installs. The integrated release uses the patch floors above.

The [formal 1.0.0 release manifest](../release/stable-publication.json) records
45 published archives from seven repositories with their source commits and digests.
Install those exact versions for a released build. Historical tarballs keep their
original engines and contents. Local packs from newer source require their own qualification.

中文：系统 1.0.0 已发行，七仓 45 份归档以正式清单中的版本和摘要为准。主仓根与包含独立语言服务器的14个npm包在源码上声明相同的 Node.js 22/24 补丁下限。旧归档保留原引擎声明。

## Checked-in identities

The [source plan](../release/public-packages.json) supplies the table and records
13 required core packages with 1.0.0 build targets. Its `candidate` values are
source-plan inputs. The [formal 1.0.0 release manifest](../release/stable-publication.json) records
the corresponding published archives. The language server is separately versioned.

The previous column records the plan's prior published identity, not a fresh registry query or permission to replace that archive.

| Package | Current version | Status | Previous release-plan identity |
| --- | --- | --- | --- |
| `@hia-doc/core` | `1.0.0` | candidate | `0.1.2` |
| `@hia-doc/config` | `1.0.0` | candidate | `0.1.6` |
| `@hia-doc/profile` | `1.0.0` | candidate | `0.1.0` |
| `@hia-doc/parser-jsdoc` | `1.0.0` | candidate | `0.1.0` |
| `@hia-doc/jsondoc` | `1.0.0` | candidate | — |
| `@hia-doc/plugin-sdk` | `1.0.0` | candidate | `0.1.2` |
| `@hia-doc/source-linkage` | `1.0.0` | candidate | `0.1.1` |
| `@hia-doc/theme-default` | `1.0.0` | candidate | `0.1.4` |
| `@hia-doc/browser-panel` | `1.0.0` | candidate | `0.1.0` |
| `@hia-doc/profiles` | `1.0.0` | candidate | `0.1.0` |
| `@hia-doc/renderer-html` | `1.0.0` | candidate | `0.1.8` |
| `@hia-doc/schemas` | `1.0.0` | candidate | `0.1.4` |
| `@hia-doc/lsp` | `0.1.0` | published | Separately versioned tooling |
| `@hia-doc/cli` | `1.0.0` | candidate | `0.1.11` |

中文：表中 candidate 是源码计划字段。核对已发布归档时使用正式清单，核对本地打包时使用源码计划。

## Reproduce candidate checks

From the repository root on a supported runtime:

```sh
pnpm install --frozen-lockfile
pnpm run release:gate
pnpm --filter @hia-doc/source-linkage pack --pack-destination <candidate-directory>
```

`pnpm pack` rewrites `workspace:*` references to local package versions. For a
clean local candidate install, provide the complete required set of matching
tarballs in an independent directory and use `npm install --engine-strict
--ignore-scripts`. Installing one archive can resolve a dependency with the same
version from npm whose contents differ from this checkout.

Check each archive's manifest, exact rewritten dependencies and installed contents.
A successful local candidate install does not prove registry contents, provenance,
cross-repository compatibility or release approval. Before a real release, verify target versions remain unused, retain the completed
API/contract qualification evidence and repeat relevant registry,
provenance and consumer checks under [release governance](release-governance.md).

VSIX runtime staging checks the deployed LSP engine against the current release
manifest. Historical Visual Studio captures, prerequisite labels and helper
evidence retain their original scope; staging/build success does not establish
fresh host UI or runtime acceptance for this candidate.
