<p align="center">
  <img src="icon.png" alt="dvb-WarpPool logo" width="21%">
</p>

# dvb-WarpPool on StartOS

> Everything not listed in this document should behave the same as upstream
> dvb-WarpPool. If a feature, setting or behaviour is not mentioned here, the
> upstream documentation is accurate and fully applicable; see the
> Documentation section of `instructions.md` for links.

[dvb-WarpPool](https://git.warppool.org/dvb-projekt/dvb-WarpPool) is an open-source solo Bitcoin mining pool that runs on your own node. This is its StartOS package (`.s9pk`). For build instructions, see [`AGENTS.md`](AGENTS.md).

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
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The package runs the unmodified release image, the same one the Umbrel app and Docker installs use.

| Property      | Value                                                     |
| ------------- | --------------------------------------------------------- |
| Image         | `git.warppool.org/dvb-projekt/dvb-warppool`               |
| Architectures | x86_64, aarch64                                           |
| Subcontainer  | `warppool-sub` (one)                                      |
| Command       | `dvb-warppool-daemon --config … --secrets … --data-dir … --ui-dir … --stratum-listen 0.0.0.0:3333 --api-listen 0.0.0.0:18334` |

Daemons in `main.ts`:

| ID        | Kind    | Purpose                                                |
| --------- | ------- | ------------------------------------------------------ |
| `prepare` | oneshot | Creates `config/` and `data/` on the volume            |
| `primary` | daemon  | The pool: Stratum V1, V1 over TLS, V2, Web UI and API  |

The daemon gets 60 seconds to stop (it flushes its database and closes the miner connections).

Environment the package sets (the variables the Umbrel app uses, plus the platform and the advertised ports):

| Variable                                   | Value                 | Purpose                                                            |
| ------------------------------------------ | --------------------- | ------------------------------------------------------------------ |
| `DVB_WARPPOOL_DEPLOY`                      | `docker`              | Container deploy: the admin pages hide the `bitcoin.conf` editor   |
| `DVB_WARPPOOL_PLATFORM`                    | `startos`             | Which platform: the Web UI words its hints for StartOS (see below) |
| `DVB_WARPPOOL_TEMPLATE_SOURCE`             | `auto`                | Use Bitcoin's IPC socket when it answers, else GBT + ZMQ           |
| `DVB_WARPPOOL_STRATUM_TLS_LISTEN`          | `0.0.0.0:3334`        | Stratum V1 over TLS; certificate self-signed under `data/tls/`     |
| `DVB_WARPPOOL_SV2_LISTEN`                  | `0.0.0.0:18336`       | Stratum V2; the authority key is created on first start            |
| `DVB_WARPPOOL_API_READONLY_LISTEN`         | `0.0.0.0:18339`       | GET-only API without login and admin routes                        |
| `DVB_WARPPOOL_ADVERTISED_STRATUM_PORT`     | assigned host port    | What the Web UI's Connect dialog shows (see below)                 |
| `DVB_WARPPOOL_ADVERTISED_STRATUM_TLS_PORT` | assigned host port    | as above, TLS                                                      |
| `DVB_WARPPOOL_ADVERTISED_SV2_PORT`         | assigned host port    | as above, Stratum V2                                               |
| `DVB_WARPPOOL_LAN_HOSTS`                   | IPv4 and `.local` names | The server's own LAN addresses (see below)                       |
| `DVB_WARPPOOL_BITCOIN_DATA_MOUNT`          | `/mnt/bitcoind-ipc`   | Only with Bitcoin IPC switched on and its directory mounted        |
| `APP_BITCOIN_IPC_SOCKET_RELATIVE_PATH`     | `bitcoin-core.sock`   | Only with Bitcoin IPC switched on and its directory mounted        |
| `RUST_LOG`                                 | `info,warppool=info`  | Log level                                                          |

An image that does not support `DVB_WARPPOOL_PLATFORM` ignores it and behaves like any Docker install. See [What the Web UI hides or words differently](#what-the-web-ui-hides-or-words-differently).

The three `ADVERTISED` variables are set only once StartOS reports a LAN port for the binding.

## Volume and Data Layout

The package keeps all of WarpPool's state on one volume and mounts two small parts of Bitcoin's volumes read-only.

| Volume                | Mount Point         | Purpose                                                                       |
| --------------------- | ------------------- | ----------------------------------------------------------------------------- |
| `main`                | `/warppool`         | `config/config.toml`, `config/secrets.toml`, `data/` (database, TLS), `store.json` |
| `bitcoind` / `public` | `/mnt/bitcoind`     | Read-only. Bitcoin's RPC `.cookie`                                            |
| `bitcoind` / `main`, subpath `ipc` | `/mnt/bitcoind-ipc` | Read-only, **only** with Bitcoin IPC switched on and once Bitcoin has created the directory. The IPC socket |

Bitcoin's `public` volume holds only what Bitcoin publishes for dependents. The `ipc` subpath of its data volume holds nothing but the IPC socket; the rest of that volume (wallets, chain data) is never mounted.

## File Models

The package reads and writes three files on its volume; WarpPool's admin pages also write the two TOML files.

| File                        | Written by                                 | Keys the package touches                                                                 |
| --------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `config/config.toml`        | package and WarpPool (admin pages)         | `mining.payout_mode`, `mining.payout_address`, `node.rpc_url`, `node.rpc_cookie_path`, `node.zmq_*`, `stratum.single_port`; once: `profile.kind`, `vardiff.*` |
| `config/secrets.toml`       | package and WarpPool                       | `admin_username`, `admin_password_hash`, `jwt_secret`; once: `vapid_public_key`, `vapid_private_key` |
| `store.json`                | package                                    | `useIpc`                                                                                 |

Both TOML models are loose: every key the package does not name belongs to WarpPool and passes through untouched. The four `node` keys are checked on every start and rewritten when they differ, because StartOS may assign Bitcoin other bridge ports. The host in them is `startos.internal`, the name the SDK hands out for the bridge.

## Dependencies

The pool needs Bitcoin Core on the same server for block templates, block submission and new-block notices.

| Dependency | Required | Kind    | Health checks | Why                                                   |
| ---------- | -------- | ------- | ------------- | ----------------------------------------------------- |
| `bitcoind` | yes      | running | `bitcoind`    | Block templates, block submission, new-block notices  |

- **RPC**: over the LXC bridge (`sdk.host.getBridgeAddress`), authenticated with Bitcoin's `.cookie` from its `public` volume. WarpPool re-reads the cookie on every request, so a Bitcoin restart needs no pool restart.
- **ZMQ**: over the bridge, block notifications (port 28332). A critical task on Bitcoin's Auto-Configure action enables it.
- **IPC (optional)**: Bitcoin's "Enable IPC" action starts `bitcoin-node` with `-ipcbind`, which creates the socket `ipc/bitcoin-core.sock` on its data volume. Only when "Bitcoin IPC" is switched on here is that `ipc` directory mounted (read-only) and a task created on Bitcoin's action. The task is not critical: the pool keeps mining over GBT + ZMQ while it is open.
  - The directory exists only after Bitcoin has run with IPC enabled once, and StartOS refuses to mount a directory that is not there (the mount call fails with "No such file or directory"). `main.ts` therefore mounts it after the subcontainer exists and, when that fails, starts the pool without it and without the two IPC variables.
  - In that state, and only in that state, `main.ts` watches Bitcoin's status and runs again (the pool restarts) when Bitcoin has come back from a restart with its RPC health check passing, so the mount is tried again without a manual restart. StartOS empties a service's health results the moment a restart begins and sets a new start time afterwards (watched on a test server), and `bitcoin-node` creates the socket within milliseconds of its start, long before its health check passes; so the second run finds the directory. With the directory mounted, a Bitcoin restart does not restart the pool.
  - With the socket mounted, `template_source = auto` does the rest inside the daemon: it uses IPC when the socket answers and GBT + ZMQ when it does not, and switches while running.
- **Bitcoin stopped or updated**: a running pool keeps running. It logs RPC and ZMQ errors, hands out no new work, and picks up again by itself when Bitcoin is back. A pool that is started while Bitcoin is down fails at once: `main.ts` throws "Bitcoin is not running", and StartOS tries again every 5 to 10 seconds until Bitcoin's health check passes (seen during a Bitcoin update on a test server: the pool was listening 12 seconds after Bitcoin had started).
- `sync-progress` is deliberately not required: with Bitcoin still syncing the Web UI runs and miners get no work; mining starts by itself.

## Network Access and Interfaces

The package declares one host (`main`) with five bindings: two HTTP bindings for the Web UI and the read-only API, and three raw TCP bindings for Stratum.

| Interface ID  | Internal port | Preferred external | Protocol                    | Notes                                         |
| ------------- | ------------- | ------------------ | --------------------------- | --------------------------------------------- |
| `ui`          | 18334         | (assigned)         | HTTP, StartOS adds HTTPS    | Web UI and full API; WarpPool's own admin login |
| `stratum`     | 3333          | 3333               | raw TCP, `stratum+tcp://`   | Stratum V1                                    |
| `stratum-tls` | 3334          | 3334               | raw TCP, `stratum+ssl://`   | TLS terminated by WarpPool (passthrough)      |
| `stratum-v2`  | 18336         | 18336              | raw TCP, `stratum2+tcp://`  | Noise-encrypted by the protocol               |
| `api`         | 18339         | 18335              | HTTP, StartOS adds HTTPS    | GET-only API, no login, no admin routes       |

The three Stratum bindings declare `transport: 'tcp'`, so StartOS forwards no UDP for them.

**The server's own LAN addresses.** From inside its container the pool sees only its container address, so it cannot tell a miner set to this server from one set to another pool on the LAN. `main.ts` passes the LAN addresses StartOS reports for the Stratum binding (IPv4 addresses and the `.local` name; IPv6 addresses are left out because temporary ones rotate and would restart the pool) as `DVB_WARPPOOL_LAN_HOSTS` and logs them at start. With them the Devices page and the "miner mines elsewhere" alert treat a miner set to another LAN address as mining elsewhere. An older image ignores the variable.

**One port for all protocols.** With `[stratum] single_port = true` the plain Stratum port also takes V1 over TLS and Stratum V2; the daemon tells them apart by the first bytes of a connection. The switch is the action **One Stratum Port** or **Admin → Profile → One port for all protocols** in the Web UI; both write the same key. `main.ts` watches the key and restarts the pool when it changes (the daemon reads it only at start), and `interfaces.ts` watches it as well: the `stratum` interface is then named "Stratum (one port)" and says which URL schemes it takes. The TLS and V2 bindings stay in place, so miners set up for their ports keep working. Tested on a test server against port 3333: a V1 subscribe is answered, the TLS handshake shows the pool's own certificate (same SPKI as on port 3334), and a Noise Act 1 gets the 234-byte Act 2.

StartOS serves an HTTP binding to the LAN over HTTPS only, on a port it assigns (certificate from the server's own root CA); the plain HTTP port is reachable from other services on the server. So the Web UI and the read-only API are `https://<server>:<assigned port>` for a browser or a tool on the LAN (the Interfaces page shows the addresses), and a tool such as dvb-WarpTune has to trust the server's root CA. The three Stratum bindings are raw TCP on their own ports.

**Client addresses (`trust_proxy_headers` stays off).** The StartOS proxy in front of the two HTTP bindings replaces `X-Forwarded-For` with the address of the client it saw and drops `X-Real-IP`, `Forwarded` and `X-Forwarded-Host` (tested: forged headers sent from the LAN never arrive). A client on the LAN therefore cannot forge the header. Another service on the same server can, though: the services share the internal bridge and reach the pool's container port directly, past the proxy (tested: Bitcoin's container port answers from the pool's container). WarpPool trusts the header from any peer once `server.trust_proxy_headers` is on, so the package leaves it off. The consequence: the pool sees every browser as the proxy's address (`10.0.3.1`), which is what the audit log records, and the login throttle counts all clients together instead of per address.

**TLS passthrough, not `addSsl`.** The TLS Stratum port is forwarded as a plain TCP stream and WarpPool terminates TLS itself with its own self-signed certificate (`data/tls/`). Reasons: a miner firmware that pins the pool's public key (dvb-WarpAxe pins the SPKI SHA-256) keeps seeing the same key as on any other WarpPool install; the key is part of the backup and survives a restore to another server; and it does not change when StartOS rotates its own certificates. The fingerprint is shown in the Web UI under Connect.

**Reassigned ports.** StartOS gives each binding its preferred external port unless another service already holds it. `main.ts` reads the ports actually assigned on the LAN and passes them to the daemon as `DVB_WARPPOOL_ADVERTISED_*_PORT`; the Connect dialog then shows those instead of the listen ports. An older image that does not support these variables shows 3333 / 3334 / 18336, which is only wrong where a port was reassigned. The StartOS Interfaces page is always right.

## Installation and First-Run Flow

WarpPool's own browser wizard is **not** used on StartOS. On Umbrel the wizard sits behind the Umbrel login; a StartOS interface has no such login in front of it, so the wizard (which writes the configuration) would be open to everyone on the LAN until it is finished. The wizard's two steps (payout address and admin login) are done with StartOS actions instead, which only the server's owner can run:

1. Install → three critical tasks: **Auto-Configure** on Bitcoin (ZMQ), **Set Payout Address**, **Create Admin Login**.
2. **Set Payout Address** writes `mining.payout_address` and, the first time, the home profile the wizard would choose for up to five miners (`profile.kind = "klein"`, VarDiff 4096 / 1024 / 262144).
3. **Create Admin Login** creates the admin user with a random password (hashed by the image's own `dvb-warppool-cli hash-password`, so the format is exactly the daemon's). Without it the first visitor of the Web UI could claim the admin login.
4. Start. `main.ts` writes the node connection into `config.toml` and starts the daemon.

Everything else is configured in the admin pages of the Web UI, as on every other install.

## Actions

Four actions replace WarpPool's browser wizard and cover the settings the package must manage itself.

| ID            | Name                                      | Input           | Effect                                                               |
| ------------- | ----------------------------------------- | --------------- | -------------------------------------------------------------------- |
| `setup`       | Set Payout Address                        | Bitcoin address | Writes `config.toml`; a running pool restarts when the address changed |
| `admin-login` | Create Admin Login / Reset Admin Password | none            | New random password, shown once; new session secret; a running pool restarts |
| `bitcoin-ipc` | Bitcoin IPC (experimental)                | toggle          | Writes `store.json`; the pool restarts. Switched on: mounts the IPC directory (once it exists) and creates a task on Bitcoin. Switched off: clears that task |
| `single-port` | One Stratum Port                          | toggle          | Writes `[stratum] single_port` in `config.toml`; the pool restarts |

## Tasks

The package creates these tasks. The first three are critical: the two setup tasks appear at install, the ZMQ task whenever ZMQ is off in Bitcoin; the IPC task appears only when Bitcoin IPC is switched on here.

| Target      | Action          | Severity | When                                             |
| ----------- | --------------- | -------- | ------------------------------------------------ |
| `bitcoind`  | `autoconfig`    | critical | ZMQ not enabled                                  |
| own package | `setup`         | critical | No payout address yet (install)                  |
| own package | `admin-login`   | critical | No admin login yet (install)                     |
| `bitcoind`  | `ipc`           | important | Bitcoin IPC switched on here and IPC off in Bitcoin |

## Health Checks

Two health checks tell StartOS whether the pool's ports are listening.

| ID        | Shown as       | Check                           |
| --------- | -------------- | ------------------------------- |
| `primary` | Stratum Server | Port 3333 is listening          |
| `ui`      | Web UI         | Port 18334 is listening         |

The pool's own health view (node connection, template age, ZMQ) is in the Web UI.

## Backups and Restore

The `main` volume is backed up as a whole: configuration, secrets (admin login, Stratum V2 authority key, web push keys), the TLS certificate and key, and the database with shares, workers and found blocks. Bitcoin's volumes are never part of it. After a restore neither setup task appears (the Bitcoin ZMQ task only if ZMQ is off there); the pool starts with the restored payout address and admin login.

Tested on a test server (backup to a CIFS share, uninstall, restore): the TLS key (SPKI), the Stratum V2 authority key, the admin login and the database came back, and a setting changed after the backup was back at its old value. Two things to know: StartOS leaves a restored service **stopped** until it is started, and it assigns the HTTPS ports of the Web UI and the read-only API anew (the Stratum ports keep their preferred numbers). Bookmarks to the old Web UI port stop working; the Interfaces page shows the new one.

## Limitations and Differences

These are the places where the pool on StartOS behaves differently from a native install, and why.

- **No setup wizard**; see [Installation and First-Run Flow](#installation-and-first-run-flow).
- **Solo mode only** out of the box (`payout_mode = "single"`). The public per-worker mode can be set by hand in `config.toml`; the Set Payout Address action switches back to `single`.
- **The daemon runs as root inside its subcontainer** (the image's `warppool` user is not used): Bitcoin's cookie on its `public` volume is readable by root only (tested: as uid 1000 every RPC call fails with "Permission denied"), and the package's file models write the configuration as root. The service's container itself is unprivileged.
- **Miner discovery** by mDNS or the ARP cache does not cross the container bridge: the container's neighbour table holds only the bridge (`10.0.3.0/24`), never the LAN. In the Web UI, scan the LAN's address range (the HTTP sweep reaches the LAN from the container) or add miners by IP address. The image ships no `arp` command, and one would not help here.
- **Bitcoin's block filter index on a pruned node.** The Bitcoin package switches `blockfilterindex` on at install and prunes on disks below roughly 900 GB. Bitcoin deletes no old blocks until the index is complete, which after a UTXO snapshot is only once the background validation is done; a small disk fills up before that (seen twice on a test server). WarpPool does not use block filters. The package does not switch the index off by itself, because another service may need it; `instructions.md` tells the user to switch it off.
- **Connect dialog host name**: the dialog uses the host name the browser opened the Web UI with. Opened over Tor, it shows the `.onion` name, which miners cannot use; take a LAN address from the Interfaces page.
- **Built-in updater and UPnP** have no use on StartOS; updates come as package updates.
- **Browser addresses**: every browser request arrives from the StartOS proxy (`10.0.3.1` on a test server), and the pool does not trust forwarded headers. The audit log shows that one address, and the login throttle (10 tries in 5 minutes per address) is one bucket for all browsers. Stratum connections keep the miner's own address, so bans and per-address limits work.
- **Web push** needs a key pair in `secrets.toml` that the daemon does not create; `main.ts` creates it once with `dvb-warppool-cli gen-vapid-keys`. The browser registers the push service only when it trusts the server's Root CA.
- **Time zone**: the container runs in UTC, so the slots of a time-of-use tariff are read as UTC.
- **Settings that need environment variables** cannot be made: the solar provider "Home Assistant" (URL and token) and the secret of a signed outbound webhook. The Web UI does not offer Home Assistant on StartOS.
- **`.local` names of miners** do not resolve in the container (no mDNS); miners are registered by IP address.
- **The read-only API** (for WarpTune and other tools on the LAN) is reachable only over HTTPS with a certificate from the server's Root CA. Whether WarpTune works against it is not tested yet.
- **Bitcoin IPC** needs a Bitcoin Core build with the mining interface and is experimental in Bitcoin Core.

### What the Web UI hides or words differently

With `DVB_WARPPOOL_PLATFORM=startos` the daemon reports `platform: "startos"` in `/api/overview`, and the Web UI adapts:

| Page | On StartOS |
| --- | --- |
| Admin → Update | Installed version and a note that the platform installs updates; no "Latest", no update check, no CLI rollback card (as in every container deployment that sets `DVB_WARPPOOL_DEPLOY`). The "Auto-update off" badge in the admin navigation is gone. |
| Admin → Bitcoin Core | No `bitcoin.conf` editor (as in every container deployment that sets `DVB_WARPPOOL_DEPLOY`). Instead of the choice between GBT and IPC, a note: the pool chooses by itself, the action "Bitcoin IPC (experimental)" is the switch (a saved choice would be overridden by `DVB_WARPPOOL_TEMPLATE_SOURCE=auto` at the next start). The fee-delta push (IPC only) can still be set there. |
| Admin → Profile | The uninstall card says to uninstall the service in StartOS. The solar provider "Home Assistant" is not offered. |
| Admin → Mining | The payout hint names the action "Set Payout Address" instead of `config.toml`. |
| Admin → Notifications | Instead of the shell commands for the push keys: the keys exist, the browser must trust the Root CA. |
| Devices | The host field's example is an IP address only. |
| Hardware | The badge reads `startos` instead of `bare`, which is what the hardware probe sees in a StartOS subcontainer. |

The daemon also refuses three admin calls on StartOS, whatever the UI shows: uninstall, writing `bitcoin.conf`, and restarting `bitcoind`. It detects a container deployment by `DVB_WARPPOOL_DEPLOY` or `DVB_WARPPOOL_PLATFORM`, both of which the package sets; the uninstall call still runs its earlier file probes (`/.dockerenv`, `/umbrel`), which find nothing on StartOS.

Left as they are: hints that name `config.toml`, `secrets.toml`, `systemctl` or CLI commands, and the health warnings that suggest `bitcoin.conf` lines. They are the same on every platform; `instructions.md` tells the user to use the actions instead.

---

## Quick Reference for AI Consumers

A machine-readable summary of this package.

```yaml
package_id: dvb-warppool
image: git.warppool.org/dvb-projekt/dvb-warppool # never a tag
architectures: [x86_64, aarch64]
subcontainers: [warppool-sub]
volumes:
  main: /warppool
  bitcoind/public: /mnt/bitcoind (ro)
  bitcoind/main subpath ipc: /mnt/bitcoind-ipc (ro, only with Bitcoin IPC on and once the directory exists)
file_models: [config/config.toml, config/secrets.toml, store.json]
startos_managed_env_vars:
  - DVB_WARPPOOL_DEPLOY
  - DVB_WARPPOOL_PLATFORM
  - DVB_WARPPOOL_TEMPLATE_SOURCE
  - DVB_WARPPOOL_STRATUM_TLS_LISTEN
  - DVB_WARPPOOL_SV2_LISTEN
  - DVB_WARPPOOL_API_READONLY_LISTEN
  - DVB_WARPPOOL_ADVERTISED_STRATUM_PORT
  - DVB_WARPPOOL_ADVERTISED_STRATUM_TLS_PORT
  - DVB_WARPPOOL_ADVERTISED_SV2_PORT
  - DVB_WARPPOOL_LAN_HOSTS
  - DVB_WARPPOOL_BITCOIN_DATA_MOUNT
  - APP_BITCOIN_IPC_SOCKET_RELATIVE_PATH
  - RUST_LOG
dependencies:
  bitcoind: { required: true, kind: running, health_checks: [bitcoind] }
interfaces:
  ui: { type: ui, port: 18334 }
  stratum: { type: api, port: 3333 }
  stratum-tls: { type: api, port: 3334 }
  stratum-v2: { type: api, port: 18336 }
  api: { type: api, port: 18339 }
actions: [setup, admin-login, bitcoin-ipc, single-port]
tasks:
  - { action: bitcoind/autoconfig, severity: critical }
  - { action: setup, severity: critical }
  - { action: admin-login, severity: critical }
  - { action: bitcoind/ipc, severity: important }
health_checks: [primary, ui]
```
