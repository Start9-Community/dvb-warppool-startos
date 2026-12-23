# dvb-WarpPool

## Documentation

- [User manual for StartOS](https://docs.warppool.org/startos-guide.html) — setup, actions, interfaces and backups on StartOS, step by step
- [User manual](https://docs.warppool.org/general-guide.html) ([source](https://git.warppool.org/dvb-projekt/dvb-WarpPool/src/branch/main/docs/manual-src/general-manual-en.html)) — the operator's manual for the Web UI: dashboard, devices, admin pages
- [Configuration reference](https://docs.warppool.org/configuration-reference.html) ([source](https://git.warppool.org/dvb-projekt/dvb-WarpPool/src/branch/main/docs/book/src/configuration-reference.md)) — every setting the admin pages write
- [Setup health checks](https://docs.warppool.org/health-checks.html) ([source](https://git.warppool.org/dvb-projekt/dvb-WarpPool/src/branch/main/docs/book/src/health-checks.md)) — what each warning under Admin → Health means
- [Notifications](https://docs.warppool.org/notifications.html) ([source](https://git.warppool.org/dvb-projekt/dvb-WarpPool/src/branch/main/docs/book/src/notifications.md)) — push, ntfy, Telegram and webhook alerts
- [Troubleshooting](https://docs.warppool.org/troubleshooting.html) ([source](https://git.warppool.org/dvb-projekt/dvb-WarpPool/src/branch/main/docs/book/src/troubleshooting.md)) — common problems and their fixes

## First steps

1. Install **Bitcoin** and let it start. On a small disk, read "Small disks" below first. If ZMQ is switched off in Bitcoin, a task to enable it appears among dvb-WarpPool's tasks; run it.
2. Run the task **Set Payout Address** and enter a Bitcoin address of a wallet you control.
3. Run the task **Create Admin Login**. It shows the username and a random password for the admin pages of the Web UI. Save the password; it is shown only once.
4. Start dvb-WarpPool and open the **Web UI** from the service's **Interfaces** page.

While Bitcoin is still syncing, the Web UI is up but miners get no work. Mining starts by itself once the node has caught up.

### Small disks: switch off block filters in Bitcoin first

On a disk too small for the whole blockchain (below roughly 900 GB) Bitcoin runs pruned. Its package also computes compact block filters by default, and Bitcoin deletes no old blocks until that index is complete. After loading a UTXO snapshot the index is complete only once Bitcoin has finished validating the whole chain in the background. Until then Bitcoin keeps every block it downloads, and a small disk fills up.

Unless another service of yours needs block filters, switch off **Compute Compact Block Filters (BIP158)** under **Other Settings** in Bitcoin before the first sync. dvb-WarpPool does not use them.

## Connecting miners

Copy miner URLs from the service's **Interfaces** page. If StartOS assigns a port other than the default below, use the port shown there. **How to connect your miner** in the Web UI uses the browser's hostname, which may not be a Stratum address.

| Protocol            | URL                                  |
| ------------------- | ------------------------------------ |
| Stratum V1          | `stratum+tcp://<your-server>:3333`   |
| Stratum V1 over TLS | `stratum+ssl://<your-server>:3334`   |
| Stratum V2          | `stratum2+tcp://<your-server>:18336` |

- **Username**: a Bitcoin address of yours, optionally followed by a dot and a worker name (`bc1q…xyz.garage`). It names the miner in the Web UI; a found block always pays to the payout address you set in StartOS.
- **Password**: anything (`x`).
- **Stratum V2** miners also need the pool's authority public key. The Web UI shows it under **How to connect your miner**.
- **TLS**: the pool uses its own self-signed certificate, which names your server's `.local` name and LAN addresses. Firmware that pins the pool's key (such as dvb-WarpAxe) shows a fingerprint you can compare with the one in the Web UI under **How to connect your miner**. Firmware with a custom-CA option needs the certificate file from the same place. Firmware that only trusts its built-in CAs cannot use this port.

Use a LAN address of your server (its `.local` name or IP address) for miners.

### Your home IP and outside services

The pool itself reaches out to mempool.space every few minutes for the Bitcoin price and the difficulty forecast, and to any notification service, webhook or energy provider you set up in the admin pages. Each of them sees the address your server's traffic leaves from. If you publish dvb-WarpPool through a tunnel to keep your home IP private, send its outbound traffic through that tunnel too. If you use a tunnel for another reason, such as a port your router cannot forward, there is nothing to change.

## Miner cards in the Web UI

The pool runs on the server's internal network, so it cannot find the miners on your LAN by itself. On the **Devices** page of the Web UI (signed in as admin), open **Auto Scan**, enter your LAN's address range under **Network range** (for example `192.168.1.0/24`) and scan. You can also add each miner by its IP address.

## Actions

- **Set Payout Address**: change the address that receives the block reward. The pool restarts.
- **Create Admin Login / Reset Admin Password**: create the admin login or replace its password with a new random one. The pool restarts and open admin sessions are signed out.
- **Reset Two-Factor Login**: switch off two-factor authentication for the admin pages when the authenticator app and the recovery codes are both lost. The password stays the same and the pool restarts. Turn 2FA on again under **Admin → 2FA**.
- **One Stratum Port**: let the Stratum V1 port (3333) also take Stratum V1 over TLS and Stratum V2, so every miner can use the same port number, whatever protocol it speaks (`stratum+tcp://`, `stratum+ssl://` or `stratum2+tcp://`). The TLS and V2 ports stay open as well. The same switch is in the Web UI under **Admin → Profile → One port for all protocols**. Switching it restarts the pool.
- **Bitcoin IPC (experimental)**: get block templates over IPC instead of RPC. It is off after installation, and the pool then uses GBT + ZMQ. With IPC on, fresh work reaches your miners a few milliseconds sooner after each new block. You can switch it on only with a compatible Bitcoin package. If IPC is off in Bitcoin, run **Enable IPC** from dvb-WarpPool's tasks. That restarts Bitcoin. If you restore the pool or switch to a Bitcoin package that does not support IPC, use **Bitcoin IPC (experimental)** in the pool's tasks to turn it off, or install a compatible Bitcoin package. With IPC on, the pool never falls back to GBT for block templates. If IPC stops delivering long enough for WarpPool to disconnect miners, **Block Templates** reports that in StartOS. Miners can switch to a fallback pool if they have one configured. **Admin → Health** in the Web UI shows which source the pool is using.

Everything else (difficulty, notifications, miners, electricity price, appearance) is set in the admin pages of the Web UI.

## What is different on StartOS

The manual describes dvb-WarpPool for every platform. On StartOS nearly all of it applies as written; these points differ:

| In the manual                                                                 | On StartOS                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Updates (**Admin → Update**)                                                  | Update the service in StartOS. The page shows only the installed version.                                                                                                                                                                                                                       |
| Uninstalling the pool (**Admin → Profile**)                                   | Use **Uninstall** on the service in StartOS.                                                                                                                                                                                                                                                    |
| Payout address in `config.toml`                                               | The action **Set Payout Address**.                                                                                                                                                                                                                                                              |
| Resetting the admin password on the command line                              | The action **Reset Admin Password**.                                                                                                                                                                                                                                                            |
| Editing `bitcoin.conf` and restarting Bitcoin (**Admin → Bitcoin Core**)      | Not available. Bitcoin's settings are in the Bitcoin service.                                                                                                                                                                                                                                   |
| Choosing the template source, GBT or IPC (**Admin → Bitcoin Core**)           | The action **Bitcoin IPC (experimental)** is the switch.                                                                                                                                                                                                                                        |
| Finding miners without an address range; adding miners by their `.local` name | Not available. Scan an address range or add miners by IP address (see "Miner cards in the Web UI").                                                                                                                                                                                             |
| Keys for background push (**Admin → Notifications**)                          | The service creates them. The browser must trust your server's Root CA, as for every StartOS service.                                                                                                                                                                                           |
| Solar provider **Home Assistant**                                             | Not available. **Generic HTTP** reads a source on your LAN.                                                                                                                                                                                                                                     |
| Audit log and login lock by browser address                                   | Every browser reaches the pool through StartOS and arrives with the same internal address. The audit log cannot tell browsers apart, and after ten login attempts within five minutes the login is locked for every browser until those five minutes are over. Miners keep their own addresses. |
| Times of a time-of-use electricity tariff                                     | Read in the time zone shown under the tariff (**Admin → Profile**). Take your browser's zone there with **Use … now**; times you had entered in UTC then need changing to local time.                                                                                                           |

Some hints in the Web UI name commands or files of an installation without StartOS (`systemctl`, `dvb-warppool-cli`, `config.toml`). On StartOS they do not apply; where an action above covers the setting, use the action.

## Backups

A StartOS backup of dvb-WarpPool contains its configuration, the Bitcoin IPC selection, its secrets (admin login, Stratum V2 key), the TLS certificate and key, and its database with the share and block history.

After a restore:

- **Start** dvb-WarpPool: StartOS leaves a restored service stopped.
- Open the Web UI again from the **Interfaces** page. StartOS may assign it a new port, so an old bookmark can stop working. The Stratum ports stay the same, and so do the TLS fingerprint and the Stratum V2 key, so your miners need no changes.
- Sign in with the admin password you had at the time of the backup (the one from the action **Create Admin Login** or **Reset Admin Password**).
