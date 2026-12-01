# Required packages: 1.0.0 migration

Twelve core packages with a prior version are listed below. Their published
1.0.0 archives are part of the [45-package, seven-repository release](../release/stable-publication.json),
which also includes JSONdoc and the domain tools. Use exact npm versions and the
published archive digests when upgrading. For the main command-line entry point
use the [published CLI](https://www.npmjs.com/package/@hia-doc/cli/v/1.0.0).

中文摘要：下表涵盖有旧版本的十二个核心包。系统 1.0.0 的 45 个包已经发布，
还包括 JSONdoc 和各领域工具。升级时核对实际使用的包、正式版本与归档摘要。

| Package | Previous manifest version | Published version |
| --- | --- | --- |
| `@hia-doc/core` | `0.1.2` | `1.0.0` |
| `@hia-doc/config` | `0.1.6` | `1.0.0` |
| `@hia-doc/profile` | `0.1.0` | `1.0.0` |
| `@hia-doc/parser-jsdoc` | `0.1.0` | `1.0.0` |
| `@hia-doc/plugin-sdk` | `0.1.2` | `1.0.0` |
| `@hia-doc/source-linkage` | `0.1.1` | `1.0.0` |
| `@hia-doc/theme-default` | `0.1.4` | `1.0.0` |
| `@hia-doc/browser-panel` | `0.1.0` | `1.0.0` |
| `@hia-doc/profiles` | `0.1.0` | `1.0.0` |
| `@hia-doc/renderer-html` | `0.1.8` | `1.0.0` |
| `@hia-doc/schemas` | `0.1.4` | `1.0.0` |
| `@hia-doc/cli` | `0.1.11` | `1.0.0` |

This is a package boundary. The system release, documentation website, independent
language server and other tools have separate release decisions. The language
server retains its `0.1.0` source identity; rebuilding it against new dependencies
does not authorize republishing its already used npm version.

## Upgrade together and validate actual archives

The twelve packages retain existing `workspace:*` source dependencies. The pack
step rewrites their eighteen runtime and five development dependency edges to the
matching package versions. Applications should consume a verified matching set;
workspace links alone do not prove that an npm installation works. The dependency
order remains in [the release manifest](../release/public-packages.json).
Pin the HIA packages that your project directly uses to 1.0.0 and regenerate
the project's lockfile. Verify signatures with npm and test the original input
before replacing existing documentation.

Supported runtimes remain `^22.23.4 || ^24.22.1`. This migration adds no runtime
dependency and makes no new Node.js major-version promise.

## Artifact and TypeScript compatibility

Use the [contract index](contract-index.md) for exact writable/readable artifact
versions. Package `1.0.0` does not mean that all artifact versions equal `1.0.0`:
the current documentation source-map candidate is `1.1.0`; generated binding,
coordinate evidence and other documented extensions retain their draft identities.

Review the applicable migrations before upgrading:

- [Core document](core-document-migration.md),
  [project manifest](project-manifest-migration.md) and
  [profile distribution](profile-distribution.md).
- [Presentation profile](presentation-profile-migration.md): explicit migration
  and exact historical readers; valid assets may yield pure request plans, while
  the host still owns execution permission.
- [Source ranges](doc-source-map-range-conventions.md): per-reference endpoint and
  column units, unknown precision and explicit migrations; ordinary map navigation
  does not by itself prove cross-map character equality.
- [Generated-binding TypeScript migration](generated-binding-typescript-migration.md):
  host projection exposes the true three-version union. Old exhaustive assignments
  need source changes even when their old artifacts remain readable at runtime.
- [UI locale migration](documentation-ui-locale-completeness-contract.md): rebuild a current
  report from actual message inputs; changing only its version is invalid.

Input validation, safe diagnostics, source publication authorization and host
message authorization remain required. A successful parse or render never grants
permission to read a local source file or execute an editor command.

The [public API inventory](public-api-surface.md) records the API structure reviewed for this release. When upgrading, exercise
your application's existing inputs and new output on a supported runtime.

十二个核心包的工件身份、旧版读取、TypeScript 源码迁移、隐私及宿主授权分别遵循上文
对应文档。独立语言服务器及其它试验工具各自维护发布版本。
