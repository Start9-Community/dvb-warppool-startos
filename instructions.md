# dvb-WarpPool

dvb-WarpPool is a solo Bitcoin mining pool that runs on your own node. A block found by one of your miners pays its full reward to your own address; the pool never holds funds.

## First steps

1. Install **Bitcoin** and let it start. On a small disk, read "Small disks" below first. If ZMQ is switched off in Bitcoin, a task to enable it appears among dvb-WarpPool's tasks; run it.
2. Run the task **Set Payout Address** and enter a Bitcoin address of a wallet you control.
3. Run the task **Create Admin Login**. It shows the username and a random password for the admin pages of the Web UI. Save the password; it is shown only once.
4. Start dvb-WarpPool and open the **Web UI** from the service's **Interfaces** page.

While Bitcoin is still syncing, the Web UI is up but miners get no work. Mining starts by itself once the node has caught up.

dvb-WarpPool needs StartOS 0.4.3 or later.

### Small disks: switch off block filters in Bitcoin first

On a disk too small for the whole blockchain (below roughly 900 GB) Bitcoin runs pruned. Its package also computes compact block filters by default, and Bitcoin deletes no old blocks until that index is complete. After loading a UTXO snapshot the index is complete only once Bitcoin has finished validating the whole chain in the background. Until then Bitcoin keeps every block it downloads, and a small disk fills up.

Unless another service of yours needs block filters, switch off **Compute Compact Block Filters (BIP158)** under **Other Settings** in Bitcoin before the first sync. dvb-WarpPool does not use them.

## Connecting miners

Open the service's **Interfaces** page for the exact addresses. The ports are these unless another service on your server already uses one, in which case StartOS assigns a different port and shows it there. (**Connect** in the Web UI shows the same addresses, except where StartOS had to assign a different port.)

| Protocol               | URL                                 |
| ---------------------- | ----------------------------------- |
| Stratum V1             | `stratum+tcp://<your-server>:3333`  |
| Stratum V1 over TLS    | `stratum+ssl://<your-server>:3334`  |
| Stratum V2             | `stratum2+tcp://<your-server>:18336` |

- **Username**: a Bitcoin address of yours, optionally followed by a dot and a worker name (`bc1q…xyz.garage`). It names the miner in the Web UI; a found block always pays to the payout address you set in StartOS.
- **Password**: anything (`x`).
- **Stratum V2** miners also need the pool's authority public key. The Web UI shows it under **Connect**.
- **TLS**: the pool uses its own self-signed certificate. Most miner firmware accepts it without further steps; firmware that pins the pool's key (such as dvb-WarpAxe) shows a fingerprint you can compare with the one under **Connect**.

Use a LAN address of your server (its `.local` name or IP address) for miners.

## Miner cards in the Web UI

The pool runs on the server's internal network, so it cannot find the miners on your LAN by itself. On the **Devices** page of the Web UI (signed in as admin), open **Auto Scan**, enter your LAN's address range under **Network range** (for example `192.168.1.0/24`) and scan. You can also add each miner by its IP address.

## Actions

- **Set Payout Address**: change the address that receives the block reward. The pool restarts.
- **Create Admin Login / Reset Admin Password**: create the admin login or replace its password with a new random one. The pool restarts and open admin sessions are signed out.
- **One Stratum Port**: let the Stratum V1 port (3333) also take Stratum V1 over TLS and Stratum V2, so every miner can use the same port number, whatever protocol it speaks (`stratum+tcp://`, `stratum+ssl://` or `stratum2+tcp://`). The TLS and V2 ports stay open as well. The same switch is in the Web UI under **Admin → Profile → One port for all protocols**. Switching it restarts the pool.
- **Bitcoin IPC (experimental)**: let the pool get block templates over Bitcoin Core's IPC interface. This needs IPC enabled in Bitcoin (a task for it appears among dvb-WarpPool's tasks; running it restarts Bitcoin) and a Bitcoin Core version that offers the mining interface. Until IPC is enabled in Bitcoin, and whenever Bitcoin does not answer over IPC, the pool uses RPC and ZMQ as before. Switching the option on or off restarts the pool. As long as the option is on and Bitcoin has never run with IPC enabled, the pool also restarts each time Bitcoin has restarted, to look for IPC again. **Admin → Health** in the Web UI shows under **Template source** which one is in use: GBT (RPC and ZMQ) or IPC. If it still shows GBT a few minutes after you have enabled IPC in Bitcoin, restart dvb-WarpPool once.

Everything else (difficulty, notifications, miners, electricity price, appearance) is set in the admin pages of the Web UI.

## What is different on StartOS

The manual describes dvb-WarpPool for every platform. On StartOS nearly all of it applies as written; these points differ:

| In the manual | On StartOS |
| --- | --- |
| Updates (**Admin → Update**) | Update the service in StartOS. The page shows only the installed version. |
| Uninstalling the pool (**Admin → Profile**) | Use **Uninstall** on the service in StartOS. |
| Payout address in `config.toml` | The action **Set Payout Address**. |
| Resetting the admin password on the command line | The action **Reset Admin Password**. |
| Editing `bitcoin.conf` and restarting Bitcoin Core (**Admin → Bitcoin Core**) | Not available. Bitcoin's settings are in the Bitcoin service. |
| Choosing the template source, GBT or IPC (**Admin → Bitcoin Core**) | The pool chooses by itself. The action **Bitcoin IPC (experimental)** is the switch. |
| Finding miners without an address range; adding miners by their `.local` name | Not available. Scan an address range or add miners by IP address (see "Miner cards in the Web UI"). |
| Keys for background push (**Admin → Notifications**) | The service creates them. The browser must trust your server's Root CA, as for every StartOS service. |
| Solar provider **Home Assistant** | Not available. **Generic HTTP** reads a source on your LAN. |
| Audit log and login lock by browser address | Every browser reaches the pool through StartOS and arrives with the same internal address. The audit log cannot tell browsers apart, and after ten login attempts within five minutes the login is locked for every browser until those five minutes are over. Miners keep their own addresses. |
| Times of a time-of-use electricity tariff | Enter them in UTC. |

Some hints in the Web UI name commands or files of an installation without StartOS (`systemctl`, `dvb-warppool-cli`, `config.toml`). On StartOS they do not apply; where an action above covers the setting, use the action.

## Backups

A StartOS backup of dvb-WarpPool contains its configuration, its secrets (admin login, Stratum V2 key), the TLS certificate and key, and its database with the share and block history.

After a restore:

- **Start** dvb-WarpPool: StartOS leaves a restored service stopped.
- Open the Web UI again from the **Interfaces** page. StartOS may assign it a new port, so an old bookmark can stop working. The Stratum ports stay the same, and so do the TLS fingerprint and the Stratum V2 key, so your miners need no changes.
- Sign in with the admin password you had at the time of the backup (the one from the action **Create Admin Login** or **Reset Admin Password**).

## Documentation

- Manual and source: <https://git.warppool.org/dvb-projekt/dvb-WarpPool>
- Website: <https://warppool.org>
