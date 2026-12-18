import { manifest as bitcoinManifest } from 'bitcoin-core-startos/startos/manifest'
import { rpcCookieName, rpcVolumeId } from 'bitcoin-core-startos/startos/utils'
import { checkBitcoind } from './dependencies'
import { configToml } from './fileModels/config.toml'
import { ipcEnabled } from './fileModels/store.json'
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
  bitcoindIpcSocketPath,
  bitcoindIpcSubpath,
  bitcoindMountpoint,
  checkBlockTemplates,
  configDir,
  configPath,
  dataDir,
  getBitcoindBridge,
  secretsPath,
  stratumPort,
  stratumTlsPort,
  sv2Port,
  templateSourceForIpc,
  uiPort,
  volumeMountpoint,
} from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting dvb-WarpPool!'))

  const useIpc = (await ipcEnabled.const(effects)) ?? false
  await checkBitcoind(effects, useIpc)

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

  // restart the pool when "one port for all protocols" is switched, by the
  // action or in the admin pages (both write [stratum] single_port); the
  // daemon reads the switch only when it starts
  await configToml.read((c) => c.stratum?.single_port ?? false).const(effects)

  await configToml.update(effects, (config) => {
    if (!config) return null
    const node = {
      rpc_url: `http://${bitcoind.rpc}`,
      rpc_cookie_path: `${bitcoindMountpoint}/${rpcCookieName}`,
      zmq_hashblock_addr: `tcp://${bitcoind.zmq}`,
      zmq_rawblock_addr: `tcp://${bitcoind.zmq}`,
      ipc_socket_path: bitcoindIpcSocketPath,
    }
    if (
      (Object.keys(node) as (keyof typeof node)[]).every(
        (key) => config.node?.[key] === node[key],
      )
    )
      return null
    return { ...config, node: { ...config.node, ...node } }
  })

  // The ports miners really have to use. StartOS hands out the preferred
  // port (3333, 3334, 18336) unless another service holds it; the pool shows
  // these in its "Connect" dialog instead of its own listen ports. A change
  // restarts the pool, which is rare and re-reads everything.
  const lanAddressesOf = (
    host: Parameters<Parameters<typeof sdk.host.getOwn>[2] & {}>[0],
  ) => {
    const lanAddresses = (internalPort: number, interfaceId: string) =>
      host?.bindings[internalPort]?.interfaces[
        interfaceId
      ]?.addressInfo?.nonLocal.filter({ visibility: 'private' }).hostnames ?? []
    return {
      stratum: lanAddresses(stratumPort, stratumInterfaceId),
      stratumTls: lanAddresses(stratumTlsPort, stratumTlsInterfaceId),
      sv2: lanAddresses(sv2Port, sv2InterfaceId),
    }
  }
  const advertised = await sdk.host
    .getOwn(effects, mainHostId, (host) => {
      const { stratum, stratumTls, sv2 } = lanAddressesOf(host)
      const lanPort = (addresses: typeof stratum) =>
        addresses.find(({ port }) => port !== null)?.port ?? null
      return {
        stratum: lanPort(stratum),
        stratumTls: lanPort(stratumTls),
        sv2: lanPort(sv2),
      }
    })
    .const()

  // This server's LAN names and addresses. WarpPool treats unlisted LAN
  // hosts as other pools and puts these names into its self-signed TLS
  // certificate. They are read once: an address that goes away for a while
  // (a cable pulled, a Wi-Fi drop) does not restart the pool and throw its
  // miners off. Only an address the pool does not know yet restarts it.
  const lanHostsWatch = sdk.host.getOwn(effects, mainHostId, (host) => {
    const { stratum, stratumTls, sv2 } = lanAddressesOf(host)
    return [
      ...new Set(
        [...stratum, ...stratumTls, ...sv2].map(({ hostname }) => hostname),
      ),
    ].sort()
  })
  const lanHosts = (await lanHostsWatch.once()) ?? []
  const knownHosts = new Set(lanHosts)
  lanHostsWatch.onChange(async (hosts) => {
    const added = (hosts ?? []).filter((h) => !knownHosts.has(h))
    if (added.length === 0) return { cancel: false }
    console.info(`New LAN address ${added.join(',')}: restarting the pool`)
    await sdk.restart(effects)
    return { cancel: true }
  })

  const baseMounts = sdk.Mounts.of()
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
  // A missing IPC directory prevents startup without falling back to RPC.
  const mounts = useIpc
    ? baseMounts.mountDependency<typeof bitcoinManifest>({
        dependencyId: 'bitcoind',
        volumeId: 'main',
        subpath: bitcoindIpcSubpath,
        mountpoint: bitcoindIpcMountpoint,
        readonly: true,
      })
    : baseMounts

  const sub = await sdk.SubContainer.of(
    effects,
    { imageId: 'warppool' },
    mounts,
    'warppool-sub',
  )

  const env: Record<string, string> = {
    // A container deployment, for every image; and which platform, for
    // images that know the variable (the Web UI then words its hints for
    // StartOS and hides what StartOS does itself).
    DVB_WARPPOOL_DEPLOY: 'docker',
    DVB_WARPPOOL_PLATFORM: 'startos',
    DVB_WARPPOOL_TEMPLATE_SOURCE: templateSourceForIpc(useIpc),
    DVB_WARPPOOL_STRATUM_TLS_LISTEN: `[::]:${stratumTlsPort}`,
    DVB_WARPPOOL_SV2_LISTEN: `[::]:${sv2Port}`,
    DVB_WARPPOOL_API_READONLY_LISTEN: `0.0.0.0:${apiPort}`,
    RUST_LOG: 'info,warppool=info',
  }
  if (useIpc) {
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
  if (lanHosts.length > 0) {
    env.DVB_WARPPOOL_LAN_HOSTS = lanHosts.join(',')
    console.info(`DVB_WARPPOOL_LAN_HOSTS=${env.DVB_WARPPOOL_LAN_HOSTS}`)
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
          `[::]:${stratumPort}`,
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
    .addHealthCheck('templates', {
      ready: {
        display: i18n('Block Templates'),
        trigger: sdk.trigger.cooldownTrigger(30_000),
        fn: checkBlockTemplates,
      },
      requires: ['primary'],
    })
})
