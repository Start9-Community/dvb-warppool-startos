<p align="center">
  <img src="icon.png" alt="dvb-WarpPool logo" width="21%">
</p>

# dvb-WarpPool on StartOS

> Everything not listed in this document behaves the same as on any other
> dvb-WarpPool install. If a feature, setting or behaviour is not mentioned
> here, the [WarpPool manual](../../docs) is accurate and fully applicable.

[dvb-WarpPool](https://git.warppool.org/dvb-projekt/dvb-WarpPool) is an open-source solo Bitcoin mining pool that runs on your own node. This folder is the StartOS 0.4 package (`.s9pk`). It is self-contained, so it can be split out into a repository of its own.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Building](#building)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The package runs the unmodified release image, the same one the Umbrel app and Docker installs use.

| Property      | Value                                                     |
| ------------- | --------------------------------------------------------- |
| Image         | `git.warppool.org/dvb-projekt/dvb-warppool:<version>`     |
| Architectures | x86_64, aarch64                                           |
| Subcontainer  | `warppool-sub` (one)                                      |
| Command       | `dvb-warppool-daemon --config … --secrets … --data-dir … --ui-dir … --stratum-listen 0.0.0.0:3333 --api-listen 0.0.0.0:18334` |

Daemons in `main.ts`:

| ID        | Kind    | Purpose                                                |
| --------- | ------- | ------------------------------------------------------ |
| `prepare` | oneshot | Creates `config/` and `data/` on the volume            |
| `primary` | daemon  | The pool: Stratum V1, V1 over TLS, V2, Web UI and API  |

The daemon gets 60 seconds to stop (it flushes its database and closes the miner connections).

Environment the package sets (the same variables the Umbrel app uses, plus the advertised ports):

| Variable                                   | Value                 | Purpose                                                            |
| ------------------------------------------ | --------------------- | ------------------------------------------------------------------ |
| `DVB_WARPPOOL_DEPLOY`                      | `docker`              | Container deploy: the admin pages hide the `bitcoin.conf` editor   |
| `DVB_WARPPOOL_TEMPLATE_SOURCE`             | `auto`                | Use Bitcoin's IPC socket when it answers, else GBT + ZMQ           |
| `DVB_WARPPOOL_STRATUM_TLS_LISTEN`          | `0.0.0.0:3334`        | Stratum V1 over TLS; certificate self-signed under `data/tls/`     |
| `DVB_WARPPOOL_SV2_LISTEN`                  | `0.0.0.0:18336`       | Stratum V2; the authority key is created on first start            |
| `DVB_WARPPOOL_API_READONLY_LISTEN`         | `0.0.0.0:18339`       | GET-only API without login and admin routes                        |
| `DVB_WARPPOOL_ADVERTISED_STRATUM_PORT`     | assigned host port    | What the Web UI's Connect dialog shows (see below)                 |
| `DVB_WARPPOOL_ADVERTISED_STRATUM_TLS_PORT` | assigned host port    | as above, TLS                                                      |
| `DVB_WARPPOOL_ADVERTISED_SV2_PORT`         | assigned host port    | as above, Stratum V2                                               |
| `DVB_WARPPOOL_BITCOIN_DATA_MOUNT`          | `/mnt/bitcoind-ipc`   | Only with Bitcoin IPC switched on                                  |
| `APP_BITCOIN_IPC_SOCKET_RELATIVE_PATH`     | `bitcoin-core.sock`   | Only with Bitcoin IPC switched on                                  |
| `RUST_LOG`                                 | `info,warppool=info`  | Log level                                                          |

The three `ADVERTISED` variables are set only once StartOS reports a LAN port for the binding.

## Volume and Data Layout

| Volume                | Mount Point         | Purpose                                                                       |
| --------------------- | ------------------- | ----------------------------------------------------------------------------- |
| `main`                | `/warppool`         | `config/config.toml`, `config/secrets.toml`, `data/` (database, TLS), `store.json` |
| `bitcoind` / `public` | `/mnt/bitcoind`     | Read-only. Bitcoin's RPC `.cookie`                                            |
| `bitcoind` / `main`, subpath `ipc` | `/mnt/bitcoind-ipc` | Read-only, **only** with Bitcoin IPC switched on. The IPC socket  |

Bitcoin's `public` volume holds only what Bitcoin publishes for dependents. The `ipc` subpath of its data volume holds nothing but the IPC socket; the rest of that volume (wallets, chain data) is never mounted.

## File Models

| File                        | Written by                                 | Keys the package touches                                                                 |
| --------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `config/config.toml`        | package and WarpPool (admin pages)         | `mining.payout_mode`, `mining.payout_address`, `node.rpc_url`, `node.rpc_cookie_path`, `node.zmq_*`; once: `profile.kind`, `vardiff.*` |
| `config/secrets.toml`       | package and WarpPool                       | `admin_username`, `admin_password_hash`, `jwt_secret`                                    |
| `store.json`                | package                                    | `useIpc`                                                                                 |

Both TOML models are loose: every key the package does not name belongs to WarpPool and passes through untouched. The four `node` keys are checked on every start and rewritten when they differ, because StartOS may assign Bitcoin other bridge ports.

## Dependencies

| Dependency | Required | Kind    | Health checks | Why                                                   |
| ---------- | -------- | ------- | ------------- | ----------------------------------------------------- |
| `bitcoind` | yes      | running | `bitcoind`    | Block templates, block submission, new-block notices  |

- **RPC**: over the LXC bridge (`sdk.host.getBridgeAddress`), authenticated with Bitcoin's `.cookie` from its `public` volume. WarpPool re-reads the cookie on every request, so a Bitcoin restart needs no pool restart.
- **ZMQ**: over the bridge, block notifications (port 28332). A critical task on Bitcoin's Auto-Configure action enables it.
- **IPC (optional)**: Bitcoin's "Enable IPC" action makes the socket `ipc/bitcoin-core.sock` on its data volume. Only when "Bitcoin IPC" is switched on here is that `ipc` directory mounted (read-only) and a critical task created on Bitcoin's action. With `template_source = auto` the pool probes the socket once at start and falls back to GBT + ZMQ when it does not answer.
- `sync-progress` is deliberately not required: with Bitcoin still syncing the Web UI runs and miners get no work; mining starts by itself.

## Network Access and Interfaces

One host (`main`), five bindings:

| Interface ID  | Internal port | Preferred external | Protocol                    | Notes                                         |
| ------------- | ------------- | ------------------ | --------------------------- | --------------------------------------------- |
| `ui`          | 18334         | (assigned)         | HTTP, StartOS adds HTTPS    | Web UI and full API; WarpPool's own admin login |
| `stratum`     | 3333          | 3333               | raw TCP, `stratum+tcp://`   | Stratum V1                                    |
| `stratum-tls` | 3334          | 3334               | raw TCP, `stratum+ssl://`   | TLS terminated by WarpPool (passthrough)      |
| `stratum-v2`  | 18336         | 18336              | raw TCP, `stratum2+tcp://`  | Noise-encrypted by the protocol               |
| `api`         | 18339         | 18335              | HTTP, StartOS adds HTTPS    | GET-only API, no login, no admin routes       |

StartOS serves an HTTP binding to the LAN over HTTPS only, on a port it assigns (certificate from the server's own root CA); the plain HTTP port is reachable from other services on the server. So the Web UI and the read-only API are `https://<server>:<assigned port>` for a browser or a tool on the LAN (the Interfaces page shows the addresses), and a tool such as dvb-WarpTune has to trust the server's root CA. The three Stratum bindings are raw TCP on their own ports.

**TLS passthrough, not `addSsl`.** The TLS Stratum port is forwarded as a plain TCP stream and WarpPool terminates TLS itself with its own self-signed certificate (`data/tls/`). Reasons: a miner firmware that pins the pool's public key (dvb-WarpAxe pins the SPKI SHA-256) keeps seeing the same key as on any other WarpPool install; the key is part of the backup and survives a restore to another server; and it does not change when StartOS rotates its own certificates. The fingerprint is shown in the Web UI under Connect.

**Reassigned ports.** StartOS gives each binding its preferred external port unless another service already holds it. `main.ts` reads the ports actually assigned on the LAN and passes them to the daemon as `DVB_WARPPOOL_ADVERTISED_*_PORT`; the Connect dialog then shows those instead of the listen ports. This needs a WarpPool version that knows the variables (v1.55.0 or later); older images ignore them and show 3333 / 3334 / 18336, which is only wrong where a port was reassigned. The StartOS Interfaces page is always right.

## Installation and First-Run Flow

WarpPool's own browser wizard is **not** used on StartOS. On Umbrel the wizard sits behind the Umbrel login; a StartOS interface has no such login in front of it, so the wizard (which writes the configuration) would be open to everyone on the LAN until it is finished. The wizard's two steps (payout address and admin login) are done with StartOS actions instead, which only the server's owner can run:

1. Install → three critical tasks: **Auto-Configure** on Bitcoin (ZMQ), **Set Payout Address**, **Create Admin Login**.
2. **Set Payout Address** writes `mining.payout_address` and, the first time, the home profile the wizard would choose for up to five miners (`profile.kind = "klein"`, VarDiff 4096 / 1024 / 262144).
3. **Create Admin Login** creates the admin user with a random password (hashed by the image's own `dvb-warppool-cli hash-password`, so the format is exactly the daemon's). Without it the first visitor of the Web UI could claim the admin login.
4. Start. `main.ts` writes the node connection into `config.toml` and starts the daemon.

Everything else is configured in the admin pages of the Web UI, as on every other install.

## Actions

| ID            | Name                                      | Input           | Effect                                                               |
| ------------- | ----------------------------------------- | --------------- | -------------------------------------------------------------------- |
| `setup`       | Set Payout Address                        | Bitcoin address | Writes `config.toml`; a running pool restarts when the address changed |
| `admin-login` | Create Admin Login / Reset Admin Password | none            | New random password, shown once; new session secret; a running pool restarts |
| `bitcoin-ipc` | Bitcoin IPC (experimental)                | toggle          | Writes `store.json`; the pool restarts. Switched on: mounts the IPC directory and creates a task on Bitcoin |

## Tasks

| Target      | Action          | Severity | When                                             |
| ----------- | --------------- | -------- | ------------------------------------------------ |
| `bitcoind`  | `autoconfig`    | critical | ZMQ not enabled                                  |
| own package | `setup`         | critical | No payout address yet (install)                  |
| own package | `admin-login`   | critical | No admin login yet (install)                     |
| `bitcoind`  | `ipc`           | critical | Bitcoin IPC switched on here and IPC off in Bitcoin |

## Health Checks

| ID        | Shown as       | Check                           |
| --------- | -------------- | ------------------------------- |
| `primary` | Stratum Server | Port 3333 is listening          |
| `ui`      | Web UI         | Port 18334 is listening         |

The pool's own health view (node connection, template age, ZMQ) is in the Web UI.

## Backups and Restore

The `main` volume is backed up as a whole: configuration, secrets (admin login, Stratum V2 authority key, web push keys), the TLS certificate and key, and the database with shares, workers and found blocks. Bitcoin's volumes are never part of it. After a restore neither setup task appears (the Bitcoin ZMQ task only if ZMQ is off there); the pool starts with the restored payout address and admin login.

## Limitations and Differences

- **No setup wizard**; see [Installation and First-Run Flow](#installation-and-first-run-flow).
- **Solo mode only** out of the box (`payout_mode = "single"`). The public per-worker mode can be set by hand in `config.toml`; the Set Payout Address action switches back to `single`.
- **The daemon runs as root inside its subcontainer** (the image's `warppool` user is not used): Bitcoin's cookie on its `public` volume is readable by root only (tested: as uid 1000 every RPC call fails with "Permission denied"), and the package's file models write the configuration as root. The service's container itself is unprivileged.
- **Miner discovery by mDNS** does not cross the container bridge; add miners by IP address in the Web UI.
- **Connect dialog host name**: the dialog uses the host name the browser opened the Web UI with. Opened over Tor, it shows the `.onion` name, which miners cannot use; take a LAN address from the Interfaces page.
- **Built-in updater and UPnP** have no use on StartOS; updates come as package updates.
- **Bitcoin IPC** needs a Bitcoin Core version with the mining interface and is experimental in Bitcoin Core.

## Building

Needs Docker, Node ≥ 22, `jq`, and `start-cli` (`curl -fsSL https://start9.com/start-cli/install.sh | sh`).

`start-cli` only packs inside a _packaging workspace_: some parent directory must contain a `.startos/` folder with the developer's build key. Either check this folder out inside a workspace made with `start-cli s9pk init-workspace`, or link an existing workspace's marker next to it:

```sh
start-cli s9pk init-workspace ~/code/startos-workspace
ln -s ~/code/startos-workspace/.startos ../.startos    # ignored by ../.gitignore
```

Then:

```sh
npm ci
make            # dvb-warppool_x86_64.s9pk and dvb-warppool_aarch64.s9pk
make universal  # dvb-warppool.s9pk, both architectures in one file
make arm        # only aarch64
make install    # build and sideload to the server set in the workspace's config.yaml
```

Pinned on purpose in `package.json`: `@start9labs/start-sdk` 4.1.0 (needs StartOS 0.4.2 or later) and the matching commits of `bitcoin-core-startos` and `tor-startos`, whose TypeScript is compiled into the package for the dependency's types and actions.

For a new WarpPool release: change the image tag in `startos/manifest/index.ts`, the version and release notes in `startos/versions/current.ts`, and build.

## Quick Reference for AI Consumers

```yaml
package_id: dvb-warppool
image: git.warppool.org/dvb-projekt/dvb-warppool
architectures: [x86_64, aarch64]
volumes:
  main: /warppool
dependency_mounts:
  bitcoind/public: /mnt/bitcoind (ro)
  bitcoind/main subpath ipc: /mnt/bitcoind-ipc (ro, only with Bitcoin IPC on)
ports:
  ui: 18334
  stratum: 3333
  stratum-tls: 3334
  stratum-v2: 18336
  api: 18339 (preferred external 18335)
dependencies:
  bitcoind: required, running, health check bitcoind
actions: [setup, admin-login, bitcoin-ipc]
health_checks: [primary, ui]
backup_volumes: [main]
tls: passthrough (pool's own self-signed certificate)
first_run: StartOS actions, no browser wizard
```
