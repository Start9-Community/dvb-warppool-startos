import {
  ExtendedVersion,
  type healthFns,
  type T,
  z,
} from '@start9labs/start-sdk'
import {
  rpcHostId as btcRpcHostId,
  rpcPort as btcRpcPort,
  zmqHostId as btcZmqHostId,
  zmqPortBlock as btcZmqPortBlock,
} from 'bitcoin-core-startos/startos/utils'
import { i18n } from './i18n'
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
export const bitcoindIpcSocketPath = `${bitcoindIpcMountpoint}/${bitcoindIpcSocketName}`

export const templateSourceForIpc = (useIpc: boolean | null) =>
  useIpc ? 'ipc' : 'gbt'

const minBitcoindIpcVersion = ExtendedVersion.parse('31.2:4')
export const bitcoindIpcUnsupported =
  'Bitcoin IPC requires a compatible Bitcoin package. Install one or turn off Bitcoin IPC.'

/** Whether the installed Bitcoin package supports mining over IPC. */
export const getBitcoindIpcSupport = (effects: T.Effects) =>
  sdk.getServiceManifest(
    effects,
    'bitcoind',
    (manifest) =>
      manifest !== null &&
      ExtendedVersion.parse(manifest.version).greaterThanOrEqual(
        minBitcoindIpcVersion,
      ),
  )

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

const templateStatus = z.object({
  network: z.object({
    miner_gate_enabled: z.boolean(),
    miner_gate_closed: z.boolean(),
    last_template_seen_at: z.string().nullable(),
  }),
})

/** Reports WarpPool's own stale-template verdict. */
export async function checkBlockTemplates(
  signal: AbortSignal,
): Promise<healthFns.HealthCheckResult> {
  const unavailable = {
    result: 'failure',
    message: i18n('Could not read block template status from WarpPool'),
  } as const
  try {
    const response = await fetch(`http://127.0.0.1:${uiPort}/api/overview`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(5_000)]),
    })
    if (!response.ok) {
      await response.body?.cancel()
      return unavailable
    }
    const { network } = templateStatus.parse(await response.json())
    if (!network.miner_gate_enabled)
      return {
        result: 'disabled',
        message: i18n('WarpPool’s miner gate is off'),
      }
    if (network.miner_gate_closed)
      return {
        result: 'failure',
        message: i18n(
          'No fresh block template from Bitcoin for too long. Miners are refused until templates arrive again.',
        ),
      }
    if (network.last_template_seen_at === null)
      return {
        result: 'starting',
        message: i18n('Waiting for the first block template'),
      }
    return { result: 'success', message: i18n('Block templates are arriving') }
  } catch {
    return unavailable
  }
}
