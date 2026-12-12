# Working on the dvb-WarpPool StartOS package

Notes for whoever builds or changes this package, human or agent. What the
package does for users is in `README.md`; what users read inside StartOS is
`instructions.md`.

## Source of truth

The package is developed in the main repository,
[dvb-WarpPool](https://git.warppool.org/dvb-projekt/dvb-WarpPool), under
`packaging/startos/`. A repository that holds only this folder is a copy of
it; changes go to the main repository first.

## Building

Requires Docker, Node ≥ 22, `jq`, and `start-cli` 3.0 or later (`curl -fsSL https://start9.com/start-cli/install.sh | sh`).

`start-cli` only packs inside a _packaging workspace_: some parent directory must contain a `.startos/` folder with the developer's build key. Either check this folder out inside a workspace made with `start-cli s9pk init-workspace`, or link an existing workspace's marker next to it:

```sh
start-cli s9pk init-workspace ~/code/startos-workspace
ln -s ~/code/startos-workspace/.startos ../.startos
```

Then:

```sh
npm ci
make            # dvb-warppool_x86_64.s9pk and dvb-warppool_aarch64.s9pk
make universal  # dvb-warppool.s9pk, both architectures in one file
make arm        # only aarch64
make install    # build and sideload to the server set in the workspace's config.yaml
```

Pinned on purpose in `package.json`: `@start9labs/start-sdk` 5.0.1 and the commits of `bitcoin-core-startos` and `tor-startos` that use the same SDK; their TypeScript is compiled into the package for the dependency's types and actions. SDK 5 sets the package's minimum OS version to StartOS 0.4.3 (`osVersion` in the built manifest). `assets/` is empty and only there because the packer needs the directory.

For a new WarpPool release: change the image tag in `startos/manifest/index.ts`, the version and release notes in `startos/versions/current.ts`, and build.

## Version tags

A package version `X.Y.Z:R` (upstream version, then the package revision)
is tagged `vX.Y.Z_R`; push each tag on its own, not with `--tags`.

## Before a release

- `npx tsc --noEmit`, the pack step and the tests pass.
- `README.md` matches the code (every action, volume, port, dependency and
  limitation) and contains no version numbers.
- Tested on StartOS: clean install, start, Web UI, health checks, uninstall
  and reinstall, backup and restore.
- Pull requests written with an AI agent state `harness:`, `model:` and
  `effort:` in their description, one line each.
