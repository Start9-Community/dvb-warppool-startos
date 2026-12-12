import { utils } from '@start9labs/start-sdk'
import { manifest as bitcoinManifest } from 'bitcoin-core-startos/startos/manifest'
import { rpcCookieName, rpcVolumeId } from 'bitcoin-core-startos/startos/utils'
import { dependencies } from './dependencies'
import { configToml } from './fileModels/config.toml'
import { secretsToml } from './fileModels/secrets.toml'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import {
  mainHostId,
  stratumInterfaceId,
  stratumTlsInterfaceId,
  sv2InterfaceId,
} from './interfaces'
import { sdk } from './sdk'
import {
  apiPort,
  bitcoindIpcMountpoint,
  bitcoindIpcSocketName,
  bitcoindIpcSubpath,
  bitcoindMountpoint,
  configDir,
  configPath,
  dataDir,
  getBitcoindBridge,
  secretsPath,
  stratumPort,
  stratumTlsPort,
  sv2Port,
  uiPort,
  volumeMountpoint,
} from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting dvb-WarpPool!'))

  const depResult = await dependencies.check(effects)
  depResult.throwIfNotSatisfied()

  const bitcoind = await getBitcoindBridge(effects)
  if (!bitcoind)
    throw new Error(
      i18n(
        'Bitcoin is not yet reachable on the internal network. Ensure it is installed and running.',
      ),
    )

  // restart the pool when the payout address is set or changed
  const payoutAddress = await configToml
    .read((c) => c.mining?.payout_address)
    .const(effects)
  if (!payoutAddress)
    throw new Error(
      i18n('No payout address yet. Run the action "Set Payout Address".'),
    )

  // restart the pool (with or without the IPC mount) when the choice changes
  const useIpc = (await storeJson.read((s) => s.useIpc).const(effects)) ?? false

  // restart the pool when "one port for all protocols" is switched, by the
  // action or in the admin pages (both write [stratum] single_port); the
  // daemon reads the switch only when it starts
  await configToml.read((c) => c.stratum?.single_port ?? false).const(effects)

  // Where the node is. Written on every start, because StartOS may assign
  // Bitcoin other bridge ports; the rest of config.toml is left alone.
  const node = {
    rpc_url: `http://${bitcoind.rpc}`,
    rpc_cookie_path: `${bitcoindMountpoint}/${rpcCookieName}`,
    zmq_hashblock_addr: `tcp://${bitcoind.zmq}`,
    zmq_rawblock_addr: `tcp://${bitcoind.zmq}`,
  }
  const currentNode = await configToml.read((c) => c.node).once()
  if (
    (Object.keys(node) as (keyof typeof node)[]).some(
      (k) => currentNode?.[k] !== node[k],
    )
  )
    await configToml.merge(effects, { node })

  // The ports miners really have to use. StartOS hands out the preferred
  // port (3333, 3334, 18336) unless another service holds it; the pool shows
  // these in its "Connect" dialog instead of its own listen ports. A change
  // restarts the pool, which is rare and re-reads everything.
  const advertised = await sdk.host
    .getOwn(effects, mainHostId, (host) => {
      const lanPort = (internalPort: number, interfaceId: string) =>
        host?.bindings[internalPort]?.interfaces[
          interfaceId
        ]?.addressInfo?.nonLocal
          .filter({ visibility: 'private' })
          .format('hostname-info')
          .find(({ port }) => port !== null)?.port ?? null
      // The server's own LAN addresses (IPv4 and .local name): the pool
      // cannot see them from its container. A string, so that an unchanged
      // set compares equal and does not restart the pool. IPv6 stays out:
      // temporary IPv6 addresses rotate and would restart the pool each
      // time (audit S2).
      const lanHosts = [
        ...new Set(
          (
            host?.bindings[stratumPort]?.interfaces[
              stratumInterfaceId
            ]?.addressInfo?.nonLocal
              .filter({ visibility: 'private', kind: ['ipv4', 'mdns'] })
              .format('hostname-info') ?? []
          ).map(({ hostname }) => hostname),
        ),
      ]
        .sort()
        .join(',')
      return {
        stratum: lanPort(stratumPort, stratumInterfaceId),
        stratumTls: lanPort(stratumTlsPort, stratumTlsInterfaceId),
        sv2: lanPort(sv2Port, sv2InterfaceId),
        lanHosts,
      }
    })
    .const()

  const mounts = sdk.Mounts.of()
    .mountVolume({
      volume: sdk.volumes.main,
      subpath: null,
      mountpoint: volumeMountpoint,
      readonly: false,
    })
    // Bitcoin's `public` volume holds only what it publishes for dependents
    // (the RPC cookie). WarpPool re-reads the cookie on every request, so a
    // Bitcoin restart needs no pool restart.
    .mountDependency<typeof bitcoinManifest>({
      dependencyId: 'bitcoind',
      volumeId: rpcVolumeId,
      subpath: null,
      mountpoint: bitcoindMountpoint,
      readonly: true,
    })

  const sub = await sdk.SubContainer.of(
    effects,
    { imageId: 'warppool' },
    mounts,
    'warppool-sub',
  )

  // Only on request: the `ipc` directory of Bitcoin's data volume, read-only.
  // It holds nothing but the IPC socket; the rest of the volume stays out.
  // Bitcoin creates the directory the first time it runs with IPC enabled,
  // and StartOS refuses to mount a directory that is not there. The pool then
  // starts without it and works over RPC and ZMQ.
  let ipcMounted = false
  if (useIpc) {
    // Create the subcontainer first, so that the try below covers nothing
    // but the IPC mount.
    const ready = await sub.eager()
    try {
      await ready.mount(
        sdk.Mounts.of().mountDependency<typeof bitcoinManifest>({
          dependencyId: 'bitcoind',
          volumeId: 'main',
          subpath: bitcoindIpcSubpath,
          mountpoint: bitcoindIpcMountpoint,
          readonly: true,
        }),
      )
      ipcMounted = true
    } catch (e) {
      console.warn(
        `${bitcoindIpcSubpath}: ${e instanceof Error ? e.message : String(e)}`,
      )
      console.warn(
        i18n(
          'Bitcoin has no IPC directory yet, so the pool uses RPC and ZMQ. Run the action "Enable IPC" in Bitcoin; once Bitcoin has restarted, the pool restarts and uses IPC from then on.',
        ),
      )
      // Look again when Bitcoin has come back from a restart: the value is
      // the start time of a Bitcoin whose RPC health check passes, and a
      // Bitcoin that is down in between (null) counts as no change. Should
      // the check not pass at this very moment, the first pass re-runs main
      // once without a Bitcoin restart, which is harmless. Only while the
      // mount is missing; with it in place a Bitcoin restart does not restart
      // the pool.
      await utils.Watchable.combine(
        effects,
        [sdk.getStatus(effects, { packageId: 'bitcoind' })],
        ([status]) =>
          status?.health.bitcoind?.result === 'success' ? status.started : null,
        (prev, next) => next === null || prev === next,
      ).const()
    }
  }

  // Background push in the browser needs a key pair in secrets.toml, and the
  // daemon does not create one. Made once, with WarpPool's own tool; later
  // starts keep it, because browsers subscribe against the public key.
  const pushKeys = await secretsToml
    .read((s) => [s.vapid_public_key, s.vapid_private_key])
    .once()
  if (!pushKeys?.[0] || !pushKeys?.[1]) {
    try {
      const out = (
        await sub.execFail(['dvb-warppool-cli', 'gen-vapid-keys'])
      ).stdout.toString()
      const publicKey = /^vapid_public_key = "([\w-]+)"$/m.exec(out)?.[1]
      const privateKey = /^vapid_private_key = "([\w-]+)"$/m.exec(out)?.[1]
      if (!publicKey || !privateKey) throw new Error('unexpected output')
      await secretsToml.merge(effects, {
        vapid_public_key: publicKey,
        vapid_private_key: privateKey,
      })
    } catch (e) {
      console.warn(
        i18n(
          'Could not create the keys for background push. Push stays off until the next start.',
        ),
        e instanceof Error ? e.message : String(e),
      )
    }
  }

  const env: Record<string, string> = {
    // A container deployment, for every image; and which platform, for
    // images that know the variable (the Web UI then words its hints for
    // StartOS and hides what StartOS does itself).
    DVB_WARPPOOL_DEPLOY: 'docker',
    DVB_WARPPOOL_PLATFORM: 'startos',
    // `auto` uses the IPC socket when it is there and answers, GBT + ZMQ
    // otherwise, and switches between them while running
    DVB_WARPPOOL_TEMPLATE_SOURCE: 'auto',
    DVB_WARPPOOL_STRATUM_TLS_LISTEN: `0.0.0.0:${stratumTlsPort}`,
    DVB_WARPPOOL_SV2_LISTEN: `0.0.0.0:${sv2Port}`,
    DVB_WARPPOOL_API_READONLY_LISTEN: `0.0.0.0:${apiPort}`,
    RUST_LOG: 'info,warppool=info',
  }
  if (ipcMounted) {
    env.DVB_WARPPOOL_BITCOIN_DATA_MOUNT = bitcoindIpcMountpoint
    env.APP_BITCOIN_IPC_SOCKET_RELATIVE_PATH = bitcoindIpcSocketName
  }
  if (advertised?.stratum)
    env.DVB_WARPPOOL_ADVERTISED_STRATUM_PORT = `${advertised.stratum}`
  if (advertised?.stratumTls)
    env.DVB_WARPPOOL_ADVERTISED_STRATUM_TLS_PORT = `${advertised.stratumTls}`
  if (advertised?.sv2)
    env.DVB_WARPPOOL_ADVERTISED_SV2_PORT = `${advertised.sv2}`
  // images that know the variable tell another pool in the LAN from this one
  if (advertised?.lanHosts) {
    env.DVB_WARPPOOL_LAN_HOSTS = advertised.lanHosts
    console.info(`DVB_WARPPOOL_LAN_HOSTS=${advertised.lanHosts}`)
  }

  return sdk.Daemons.of(effects)
    .addOneshot('prepare', {
      subcontainer: sub,
      exec: {
        command: ['mkdir', '-p', configDir, dataDir],
        user: 'root',
      },
      requires: [],
    })
    .addDaemon('primary', {
      subcontainer: sub,
      exec: {
        command: [
          'dvb-warppool-daemon',
          '--config',
          configPath,
          '--secrets',
          secretsPath,
          '--data-dir',
          dataDir,
          '--ui-dir',
          '/opt/dvb-warppool/ui',
          '--stratum-listen',
          `0.0.0.0:${stratumPort}`,
          '--api-listen',
          `0.0.0.0:${uiPort}`,
        ],
        env,
        // Not the image's `warppool` user: Bitcoin's RPC cookie on its
        // `public` volume is readable by root only, and the package's file
        // models write config.toml and secrets.toml as root. The service's
        // container is unprivileged, so this root is not the server's.
        user: 'root',
        // the daemon flushes its database and says goodbye to the miners
        sigtermTimeout: 60_000,
      },
      ready: {
        display: i18n('Stratum Server'),
        gracePeriod: 30_000,
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, stratumPort, {
            successMessage: i18n('Miners can connect'),
            errorMessage: i18n('The Stratum server is not ready'),
          }),
      },
      requires: ['prepare'],
    })
    .addHealthCheck('ui', {
      ready: {
        display: i18n('Web UI'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, uiPort, {
            successMessage: i18n('The Web UI is ready'),
            errorMessage: i18n('The Web UI is not ready'),
          }),
      },
      requires: ['primary'],
    })
})
