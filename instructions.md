# dvb-WarpPool

dvb-WarpPool is a solo Bitcoin mining pool that runs on your own node. A block found by one of your miners pays its full reward to your own address; the pool never holds funds.

## First steps

1. Install **Bitcoin** and let it start. If ZMQ is switched off in Bitcoin, a task to enable it appears among dvb-WarpPool's tasks; run it.
2. Run the task **Set Payout Address** and enter a Bitcoin address of a wallet you control.
3. Run the task **Create Admin Login**. It shows the username and a random password for the admin pages of the Web UI. Save the password; it is shown only once.
4. Start dvb-WarpPool and open the **Web UI** from the service's **Interfaces** page.

While Bitcoin is still syncing, the Web UI is up but miners get no work. Mining starts by itself once the node has caught up.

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

## Actions

- **Set Payout Address**: change the address that receives the block reward. The pool restarts.
- **Create Admin Login / Reset Admin Password**: create the admin login or replace its password with a new random one. The pool restarts and open admin sessions are signed out.
- **Bitcoin IPC (experimental)**: let the pool get block templates over Bitcoin Core's IPC interface. This needs IPC enabled in Bitcoin (a task for it appears among dvb-WarpPool's tasks) and a Bitcoin Core version that offers the mining interface. If the socket does not answer, the pool uses RPC and ZMQ as before. Switching it on or off restarts the pool.

Everything else (difficulty, notifications, miners, electricity price, appearance) is set in the admin pages of the Web UI.

## Backups

A StartOS backup of dvb-WarpPool contains its configuration, its secrets (admin login, Stratum V2 key), the TLS certificate and key, and its database with the share and block history.

## Documentation

- Manual and source: <https://git.warppool.org/dvb-projekt/dvb-WarpPool>
- Website: <https://warppool.org>
