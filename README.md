<p align="center">
  <img src="icon.webp" alt="dvb-WarpPool logo" width="21%">
</p>

# dvb-WarpPool on StartOS

> Everything not listed in this document should behave the same as upstream
> dvb-WarpPool. If a feature, setting or behaviour is not mentioned here, the
> upstream documentation is accurate and fully applicable; see the
> Documentation section of `instructions.md` for links.

[dvb-WarpPool](https://git.warppool.org/dvb-projekt/dvb-WarpPool) is an open-source solo Bitcoin mining pool that runs on your own node. This is its StartOS package (`.s9pk`).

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

| Property      | Value                                                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Image         | `git.warppool.org/dvb-projekt/dvb-warppool`                                                                                |
| Architectures | x86_64, aarch64                                                                                                            |
| Subcontainer  | `warppool-sub` (one)                                                                                                       |
| Entrypoint    | Custom: the daemon is started directly, without the image's `tini`                                                         |
| Command       | `dvb-warppool-daemon --config … --secrets … --data-dir … --ui-dir … --stratum-listen [::]:3333 --api-listen 0.0.0.0:18334` |

Daemons in `main.ts`:

| ID        | Kind    | Purpose                                               |
| --------- | ------- | ----------------------------------------------------- |
| `prepare` | oneshot | Creates `config/` and `data/` on the volume           |
| `primary` | daemon  | The pool: Stratum V1, V1 over TLS, V2, Web UI and API |

The daemon gets 60 seconds to stop (it flushes its database and closes the miner connections).

Environment the package sets (the variables the Umbrel app uses, plus the platform and the advertised ports):

| Variable                                   | Value                 | Purpose                                                            |
| ------------------------------------------ | --------------------- | ------------------------------------------------------------------ |
| `DVB_WARPPOOL_DEPLOY`                      | `docker`              | Container deploy: the admin pages hide the `bitcoin.conf` editor   |
| `DVB_WARPPOOL_PLATFORM`                    | `startos`             | Which platform: the Web UI words its hints for StartOS (see below) |
| `DVB_WARPPOOL_TEMPLATE_SOURCE`             | `gbt` or `ipc`        | Template source selected in StartOS, overriding the TOML field     |
| `DVB_WARPPOOL_STRATUM_TLS_LISTEN`          | `[::]:3334`           | Stratum V1 over TLS; certificate self-signed under `data/tls/`     |
| `DVB_WARPPOOL_SV2_LISTEN`                  | `[::]:18336`          | Stratum V2; the authority key is created on first start            |
| `DVB_WARPPOOL_API_READONLY_LISTEN`         | `0.0.0.0:18339`       | GET-only API without login and admin routes                        |
| `DVB_WARPPOOL_ADVERTISED_STRATUM_PORT`     | assigned host port    | What the Web UI's Connect dialog shows (see below)                 |
| `DVB_WARPPOOL_ADVERTISED_STRATUM_TLS_PORT` | assigned host port    | as above, TLS                                                      |
| `DVB_WARPPOOL_ADVERTISED_SV2_PORT`         | assigned host port    | as above, Stratum V2                                               |
| `DVB_WARPPOOL_LAN_HOSTS`                   | Stratum LAN hostnames | The server's own LAN addresses (see below)                         |
| `DVB_WARPPOOL_BITCOIN_DATA_MOUNT`          | `/mnt/bitcoind-ipc`   | Only with Bitcoin IPC switched on                                  |
| `APP_BITCOIN_IPC_SOCKET_RELATIVE_PATH`     | `bitcoin-core.sock`   | Only with Bitcoin IPC switched on                                  |
| `RUST_LOG`                                 | `info,warppool=info`  | Log level                                                          |

An image that does not support `DVB_WARPPOOL_PLATFORM` ignores it and behaves like any Docker install. See [What the Web UI hides or words differently](#what-the-web-ui-hides-or-words-differently).

The three `ADVERTISED` variables use the bindings' assigned ports even when no LAN address is available.

## Volume and Data Layout

The package keeps WarpPool's state on `main` and the StartOS IPC selection on `startos`. It mounts two parts of Bitcoin's volumes read-only.

| Volume                             | Mount Point         | Purpose                                                              |
| ---------------------------------- | ------------------- | -------------------------------------------------------------------- |
| `main`                             | `/warppool`         | `config/config.toml`, `config/secrets.toml`, `data/` (database, TLS) |
| `startos`                          | Not mounted         | `store.json` with the StartOS IPC selection                          |
| `bitcoind` / `public`              | `/mnt/bitcoind`     | Read-only. Bitcoin's RPC `.cookie`                                   |
| `bitcoind` / `main`, subpath `ipc` | `/mnt/bitcoind-ipc` | Read-only, **only** with Bitcoin IPC switched on. The IPC socket     |

Bitcoin's `public` volume holds only what Bitcoin publishes for dependents. The `ipc` subpath of its data volume holds nothing but the IPC socket; the rest of that volume (wallets, chain data) is never mounted.

## File Models

The package and WarpPool's admin pages both write the two TOML files on `main`. Only the package writes `store.json` on `startos`.

| File                  | Written by                         | Keys the package touches                                                                                                                                                                                                        |
| --------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/config.toml`  | package and WarpPool (admin pages) | `mining.payout_mode`, `mining.payout_address`, `node.rpc_url`, `node.rpc_cookie_path`, `node.zmq_*`, `node.ipc_socket_path`, `stratum.single_port`; once: `profile.kind`, `vardiff.*`; during downgrade: `node.template_source` |
| `config/secrets.toml` | package and WarpPool               | `admin_username`, `admin_password_hash`, `jwt_secret`; seed when missing: `vapid_public_key`, `vapid_private_key`                                                                                                               |
| `store.json`          | package                            | `useIpc`                                                                                                                                                                                                                        |

Both TOML models are loose: every key the package does not name belongs to WarpPool and passes through untouched. Ownership, key by key:

- **Re-asserted on every start:** the `node` connection fields. RPC and ZMQ reach Bitcoin over `startos.internal` using the ports StartOS assigns.
- **Written only by an action:** `mining.payout_mode` and `mining.payout_address` (Set Payout Address), `stratum.single_port` (One Stratum Port; the admin pages write the same key), and `admin_username`, `admin_password_hash` and `jwt_secret` (Create Admin Login / Reset Admin Password). An edit in the admin pages survives until the action runs again.
- **Seeded once, then WarpPool's:** `profile.kind` and the three `vardiff` values, written by the first Set Payout Address only when no profile is set; and the web push key pair, made at install with `dvb-warppool-cli gen-vapid-keys` because the daemon does not create one.
- `store.json` owns the IPC selection and defaults to GBT. The package uses that selection for the Bitcoin task, the socket mount, and the daemon's template source. The admin page can save a fee delta without changing the selection.

## Dependencies

The pool needs Bitcoin on the same server for block templates, block submission and new-block notices.

| Dependency | Required | Kind    | Health checks | Why                                                  |
| ---------- | -------- | ------- | ------------- | ---------------------------------------------------- |
| `bitcoind` | yes      | running | `bitcoind`    | Block templates, block submission, new-block notices |

- **RPC**: over the LXC bridge (`sdk.host.getBridgeAddress`), authenticated with Bitcoin's `.cookie` from its `public` volume. WarpPool re-reads the cookie on every request, so a Bitcoin restart needs no pool restart.
- **ZMQ**: over the bridge, block notifications (port 28332). A critical task on Bitcoin's Auto-Configure action enables it.
- **IPC (optional)**: On compatible Bitcoin packages, "Enable IPC" starts `bitcoin-node` with `-ipcbind` and creates `ipc/bitcoin-core.sock` on its data volume. With `template_source = ipc` the pool mounts that directory read-only, at the path `node.ipc_socket_path` names, and has no GBT fallback for block templates; RPC stays in use for everything else (health, `submitblock` fallback). The Block Templates health check shows when IPC stops delivering. A critical task prompts for the missing setting or for switching back to GBT if the installed Bitcoin package lacks IPC.
- **Bitcoin stopped or updated**: a running pool keeps running. It logs RPC and ZMQ errors, hands out no new work, and picks up again by itself when Bitcoin is back. A pool that is started while Bitcoin is down fails at once: `main.ts` throws "Bitcoin is not running", and StartOS tries again every 5 to 10 seconds until Bitcoin's health check passes (seen during a Bitcoin update on a test server: the pool was listening 12 seconds after Bitcoin had started).
- `sync-progress` is deliberately not required: with Bitcoin still syncing the Web UI runs and miners get no work; mining starts by itself.

## Network Access and Interfaces

The package declares one host (`main`) with five bindings: two HTTP bindings for the Web UI and the read-only API, and three raw TCP bindings for Stratum.

| Interface ID  | Internal port | Preferred external | Protocol                   | Notes                                           |
| ------------- | ------------- | ------------------ | -------------------------- | ----------------------------------------------- |
| `ui`          | 18334         | (assigned)         | HTTP, StartOS adds HTTPS   | Web UI and full API; WarpPool's own admin login |
| `stratum`     | 3333          | 3333               | raw TCP, `stratum+tcp://`  | Stratum V1                                      |
| `stratum-tls` | 3334          | 3334               | raw TCP, `stratum+ssl://`  | TLS terminated by WarpPool (passthrough)        |
| `stratum-v2`  | 18336         | 18336              | raw TCP, `stratum2+tcp://` | Noise-encrypted by the protocol                 |
| `api`         | 18339         | 18335              | HTTP, StartOS adds HTTPS   | GET-only API, no login, no admin routes         |

The three Stratum bindings declare `transport: 'tcp'`, so StartOS forwards no UDP for them. Their listeners are bound to `[::]`, so they take IPv4 and IPv6 clients alike; WarpPool shows an IPv4 client reaching the dual-stack socket as IPv4 and counts it that way for its per-address limits and bans. The two HTTP listeners stay on `0.0.0.0`, because StartOS's proxy reaches them over IPv4.

**The server's own LAN addresses.** WarpPool cannot see the server's LAN addresses from its container. The package passes the addresses that StartOS publishes on all Stratum interfaces as `DVB_WARPPOOL_LAN_HOSTS`. When the list is nonempty, the Devices page and the "miner mines elsewhere" alert distinguish the pool's addresses from other LAN addresses. The same names go into the pool's self-signed TLS certificate (an existing certificate is issued again with the same key, so a pinned key stays valid). The list is read when the pool starts: an address that disappears for a while does not restart the pool, and only an address the pool does not know yet restarts it once.

**One port for all protocols.** With `[stratum] single_port = true` the plain Stratum port also takes V1 over TLS and Stratum V2; the daemon tells them apart by the first bytes of a connection. The switch is the action **One Stratum Port** or **Admin → Profile → One port for all protocols** in the Web UI; both write the same key. `main.ts` watches the key and restarts the pool when it changes (the daemon reads it only at start), and `interfaces.ts` watches it as well: the `stratum` interface is then named "Stratum (one port)" and says which URL schemes it takes. The TLS and V2 bindings stay in place, so miners set up for their ports keep working. Tested on a test server against port 3333: a V1 subscribe is answered, the TLS handshake shows the pool's own certificate (same SPKI as on port 3334), and a Noise Act 1 gets the 234-byte Act 2.

StartOS serves an HTTP binding to the LAN over HTTPS only, on a port it assigns (certificate from the server's own root CA); the plain HTTP port is reachable from other services on the server. So the Web UI and the read-only API are `https://<server>:<assigned port>` for a browser or a tool on the LAN (the Interfaces page shows the addresses), and a tool such as dvb-WarpTune has to trust the server's root CA. The three Stratum bindings are raw TCP on their own ports.

**Client addresses (`trust_proxy_headers` stays off).** The StartOS proxy in front of the two HTTP bindings replaces `X-Forwarded-For` with the address of the client it saw and drops `X-Real-IP`, `Forwarded` and `X-Forwarded-Host` (tested: forged headers sent from the LAN never arrive). A client on the LAN therefore cannot forge the header. Another service on the same server can, though: the services share the internal bridge and reach the pool's container port directly, past the proxy (tested: Bitcoin's container port answers from the pool's container). WarpPool trusts the header from any peer once `server.trust_proxy_headers` is on, so the package leaves it off. The consequence: the pool sees every browser as the proxy's address (`10.0.3.1`), which is what the audit log records, and the login throttle counts all clients together instead of per address.

**TLS passthrough, not `addSsl`.** The TLS Stratum port is forwarded as a plain TCP stream and WarpPool terminates TLS itself with its own self-signed certificate (`data/tls/`). Reasons: a miner firmware that pins the pool's public key (dvb-WarpAxe pins the SPKI SHA-256) keeps seeing the same key as on any other WarpPool install; the key is part of the backup and survives a restore to another server; and it does not change when StartOS rotates its own certificates. The fingerprint is shown in the Web UI under Connect.

**Reassigned ports.** StartOS gives each binding its preferred external port unless another service already holds it. `main.ts` reads the ports assigned to the bindings and passes them to the daemon as `DVB_WARPPOOL_ADVERTISED_*_PORT`; the Connect dialog then shows those instead of the listen ports. An older image that does not support these variables shows 3333 / 3334 / 18336, which is only wrong where a port was reassigned. The StartOS Interfaces page is always right.

## Installation and First-Run Flow

WarpPool's own browser wizard is **not** used on StartOS. On Umbrel the wizard sits behind the Umbrel login; a StartOS interface has no such login in front of it, so the wizard (which writes the configuration) would be open to everyone on the LAN until it is finished. The wizard's two steps (payout address and admin login) are done with StartOS actions instead, which only the server's owner can run:

1. Install → two critical tasks, **Set Payout Address** and **Create Admin Login**, plus **Auto-Configure** on Bitcoin when ZMQ is off there. Init also makes the web push key pair.
2. **Set Payout Address** writes `mining.payout_address` and, the first time, the home profile the wizard would choose for up to five miners (`profile.kind = "klein"`, VarDiff 4096 / 1024 / 262144).
3. **Create Admin Login** creates the admin user with a random password (hashed by the image's own `dvb-warppool-cli hash-password`, so the format is exactly the daemon's). Without it the first visitor of the Web UI could claim the admin login.
4. Start. `main.ts` writes the node connection into `config.toml` and starts the daemon.

Everything else is configured in the admin pages of the Web UI, as on every other install.

## Actions

Five actions replace WarpPool's browser wizard and cover the settings the package manages itself. Every one can run whether the pool is running or stopped.

- **Set Payout Address** (`setup`). Run it at install (a task asks for it) and whenever the reward should go to another address. It writes `mining.payout_address` and `payout_mode = "single"` to `config.toml`, plus the home profile on its first run. A running pool restarts only when the address actually changed, taking a few seconds; miners reconnect by themselves. Safe to repeat.
- **Create Admin Login / Reset Admin Password** (`admin-login`). Run it at install (a task asks for it), or when the admin password is lost. It hashes a new random password with the image's own `dvb-warppool-cli hash-password`, writes it with a new session secret to `secrets.toml`, and returns the username and password once. A running pool restarts. Every run replaces the password and signs out every open admin session, so it is safe to repeat but never a way to read the current password.
- **Reset Two-Factor Login** (`reset-two-factor`). Shown once an admin login exists. Run it when the authenticator app and the recovery codes are both lost. It writes the file `data/reset-2fa`; at its next start WarpPool switches the admin's two-factor login off (secret and recovery codes), keeps the password and deletes the file. A running pool restarts.
- **Bitcoin IPC (experimental)** (`bitcoin-ipc`). Run it to select Bitcoin's IPC mining interface or return to GBT. It refuses to enable IPC without a compatible Bitcoin package. Changing the choice restarts the pool with or without the IPC mount.
- **One Stratum Port** (`single-port`). Run it when miners should reach every protocol on one port number. It writes `[stratum] single_port` to `config.toml`; the pool restarts and the `stratum` interface changes its name and description. An unchanged choice writes nothing and restarts nothing.

## Tasks

An open critical task keeps the pool stopped.

- **Set Payout Address** (own action, critical). Raised while `config.toml` holds no payout address. Adding back the address clears it, even if it was restored outside the action.
- **Create Admin Login** (own action, critical). Raised while `secrets.toml` holds no admin password hash. Restoring the hash clears it.
- **Auto-Configure** on Bitcoin (critical). Raised whenever ZMQ is off in Bitcoin. It is listed among dvb-WarpPool's tasks and opens Bitcoin's Auto-Configure action with ZMQ pre-filled. Running Bitcoin's Auto-Configure with ZMQ on clears it; switching ZMQ off in Bitcoin later raises it again.
- **Enable IPC** on Bitcoin (critical). Raised when IPC is selected and the installed Bitcoin package supports IPC but has it off. Switching IPC off in Bitcoin raises the task again.
- **Bitcoin IPC (experimental)** (own action, critical). Replaces **Enable IPC** when a restore or dependency change leaves IPC selected without a compatible Bitcoin package. Switching to GBT clears either task.

## Health Checks

Two health checks report whether the pool's own ports are listening, and a third whether block templates arrive. The rest of the pool's view of the node (connection, ZMQ) is in the Web UI under **Admin → Health**.

- **Stratum Server** (`primary`): the Stratum V1 port, 3333 inside the container, is listening. Grace period 30 seconds. It fails while the daemon is starting (opening its database takes a few seconds) and when the daemon has exited; the service log says why. A pool already running when Bitcoin stops keeps listening and passes, but hands out no work until Bitcoin is back (see [Dependencies](#dependencies)).
- **Web UI** (`ui`): the Web UI port, 18334 inside the container, is listening. It runs only after Stratum Server passes, so a failure with Stratum Server passing points at the HTTP listener itself; check the log for a bind error.
- **Block Templates** (`templates`): reads WarpPool's own node gate from `/api/overview`. It fails while the gate is closed: no template from the source (GBT or IPC) for `max(node_unhealthy_grace_secs, 3 × job_refresh_secs)`, 10 minutes by default, and the pool is refusing miners. It reads disabled when the gate is turned off in `config.toml` (`[server] node_unhealthy_disconnect = false`), and starting until the first template.

## Backups and Restore

The backup copies `main` in full: configuration, secrets (admin login, Stratum V2 authority key, web push keys), the TLS certificate and key, and the database with shares, workers and found blocks. It also copies `startos` to preserve the IPC selection. Bitcoin's volumes are not included. After a restore neither setup task appears (the Bitcoin ZMQ task only if ZMQ is off there); the pool starts with the restored payout address and admin login.

Tested on a test server (backup to a CIFS share, uninstall, restore): the TLS key (SPKI), the Stratum V2 authority key, the admin login and the database came back, and a setting changed after the backup was back at its old value. Two things to know: StartOS leaves a restored service **stopped** until it is started, and it assigns the HTTPS ports of the Web UI and the read-only API anew (the Stratum ports keep their preferred numbers). Bookmarks to the old Web UI port stop working; the Interfaces page shows the new one.

## Limitations and Differences

These are the places where the pool on StartOS behaves differently from a native install, and why.

1. **No setup wizard**; see [Installation and First-Run Flow](#installation-and-first-run-flow).
2. **Solo mode only** out of the box (`payout_mode = "single"`). The public per-worker mode can be set by hand in `config.toml`; the Set Payout Address action switches back to `single`.
3. **The daemon runs as root inside its subcontainer** (the image's `warppool` user is not used): Bitcoin's cookie on its `public` volume is readable by root only (tested: as uid 1000 every RPC call fails with "Permission denied"), and the package's file models write the configuration as root. The service's container itself is unprivileged.
4. **Miner discovery** by mDNS or the ARP cache does not cross the container bridge: the container's neighbour table holds only the bridge (`10.0.3.0/24`), never the LAN. In the Web UI, scan the LAN's address range (the HTTP sweep reaches the LAN from the container) or add miners by IP address. The image ships no `arp` command, and one would not help here.
5. **Bitcoin's block filter index on a pruned node.** The Bitcoin package switches `blockfilterindex` on at install and prunes on disks below roughly 900 GB. Bitcoin deletes no old blocks until the index is complete, which after a UTXO snapshot is only once the background validation is done; a small disk fills up before that (seen twice on a test server). WarpPool does not use block filters. The package does not switch the index off by itself, because another service may need it; `instructions.md` tells the user to switch it off.
6. **Connect dialog host name**: the dialog uses the host name the browser opened the Web UI with. Opened over Tor, it shows the `.onion` name, which miners cannot use; take a LAN address from the Interfaces page.
7. **Built-in updater and UPnP** have no use on StartOS; updates come as package updates.
8. **Browser addresses**: every browser request arrives from the StartOS proxy (`10.0.3.1` on a test server), and the pool does not trust forwarded headers. The audit log shows that one address, and the login throttle (10 tries in 5 minutes per address) is one bucket for all browsers. Stratum connections keep the miner's own address, so bans and per-address limits work.
9. **Web push**: the browser registers the push service only when it trusts the server's Root CA. The key pair is made at install (see [File Models](#file-models)).
10. **Time zone**: the container runs in UTC. The slots of a time-of-use tariff are read in `[mining.electricity] timezone`, which the admin page shows under the tariff and offers from the browser there ("Use … now", "Change"; while there are no slots yet, the first saved tariff writes it by itself); without the key they are read as UTC. The package sets no zone itself.
11. **Settings that need environment variables** cannot be made: the solar provider "Home Assistant" (URL and token) and the secret of a signed outbound webhook. The Web UI does not offer Home Assistant on StartOS.
12. **`.local` names of miners** do not resolve in the container (no mDNS); miners are registered by IP address.
13. **The read-only API** (for WarpTune and other tools on the LAN) is reachable only over HTTPS with a certificate from the server's Root CA. dvb-WarpTune on another computer cannot read it: it does not accept a certificate from the server's own root CA.
14. **Bitcoin IPC** needs a Bitcoin build that offers the mining interface, and is experimental there.

### What the Web UI hides or words differently

With `DVB_WARPPOOL_PLATFORM=startos` the daemon reports `platform: "startos"` in `/api/overview`, and the Web UI adapts:

| Page                  | On StartOS                                                                                                                                                                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin → Update        | Installed version and a note that the platform installs updates; no "Latest", no update check, no CLI rollback card (as in every container deployment that sets `DVB_WARPPOOL_DEPLOY`). The "Auto-update off" badge in the admin navigation is gone. |
| Admin → Bitcoin Core  | No `bitcoin.conf` editor or template-source picker. The fee-delta push (IPC only) can still be set here without changing the StartOS IPC selection.                                                                                                  |
| Admin → Profile       | The uninstall card says to uninstall the service in StartOS. The solar provider "Home Assistant" is not offered.                                                                                                                                     |
| Admin → Mining        | The payout hint names the action "Set Payout Address" instead of `config.toml`.                                                                                                                                                                      |
| Admin → Notifications | Instead of the shell commands for the push keys: the keys exist, the browser must trust the Root CA.                                                                                                                                                 |
| Devices               | The host field's example is an IP address only.                                                                                                                                                                                                      |
| Hardware              | The badge reads `startos` instead of `bare`, which is what the hardware probe sees in a StartOS subcontainer.                                                                                                                                        |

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
  startos: not mounted
  bitcoind/public: /mnt/bitcoind (ro)
  bitcoind/main subpath ipc: /mnt/bitcoind-ipc (ro, only with Bitcoin IPC on)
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
actions: [setup, admin-login, reset-two-factor, bitcoin-ipc, single-port]
tasks:
  - { action: bitcoind/autoconfig, severity: critical }
  - { action: setup, severity: critical }
  - { action: admin-login, severity: critical }
  - { action: bitcoind/ipc, severity: critical }
  - { action: bitcoin-ipc, severity: critical }
health_checks: [primary, ui, templates]
```
