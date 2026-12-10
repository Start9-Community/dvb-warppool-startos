import { T } from '@start9labs/start-sdk'
import {
  rpcHostId as btcRpcHostId,
  rpcPort as btcRpcPort,
  zmqHostId as btcZmqHostId,
  zmqPortBlock as btcZmqPortBlock,
} from 'bitcoin-core-startos/startos/utils'
import { sdk } from './sdk'

/** Web UI and full API (admin login lives here). */
export const uiPort = 18334
/** Stratum V1, plain TCP. */
export const stratumPort = 3333
/** Stratum V1 over TLS, terminated by WarpPool itself (self-signed). */
export const stratumTlsPort = 3334
/** Stratum V2 (Noise-encrypted). */
export const sv2Port = 18336
/** GET-only API listener without the auth and admin routes. */
export const apiPort = 18339
/** Host port the read-only API prefers: the same one the Umbrel app publishes. */
export const apiPortExternal = 18335

/** The `main` volume inside the pool's subcontainer. */
export const volumeMountpoint = '/warppool'
export const configDir = `${volumeMountpoint}/config`
export const dataDir = `${volumeMountpoint}/data`
export const configPath = `${configDir}/config.toml`
export const secretsPath = `${configDir}/secrets.toml`

/** Bitcoin's `public` volume: only what it publishes for dependents. */
export const bitcoindMountpoint = '/mnt/bitcoind'
/** The `ipc` directory of Bitcoin's `main` volume, mounted only on request. */
export const bitcoindIpcMountpoint = '/mnt/bitcoind-ipc'
export const bitcoindIpcSubpath = 'ipc'
export const bitcoindIpcSocketName = 'bitcoin-core.sock'

export const addressPattern =
  '^((bc|tb|bcrt)1[02-9ac-hj-np-z]{8,87}|(BC|TB|BCRT)1[02-9AC-HJ-NP-Z]{8,87}|[123mn][1-9A-HJ-NP-Za-km-z]{25,34})$'

/**
 * bitcoind's RPC and ZMQ-block endpoints over the LXC bridge, as `host:port`.
 * Each subscription fires only when its own assigned port changes, so a
 * bitcoind restart alone does not restart the pool. undefined until
 * bitcoind's bindings resolve.
 */
export const getBitcoindBridge = async (effects: T.Effects) => {
  const rpc = await sdk.host
    .getBridgeAddress(effects, {
      packageId: 'bitcoind',
      hostId: btcRpcHostId,
      internalPort: btcRpcPort,
      ssl: false,
    })
    .const()
  const zmq = await sdk.host
    .getBridgeAddress(effects, {
      packageId: 'bitcoind',
      hostId: btcZmqHostId,
      internalPort: btcZmqPortBlock,
    })
    .const()
  if (!rpc || !zmq) return undefined
  return { rpc, zmq }
}
