import { configToml } from './fileModels/config.toml'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  apiPort,
  apiPortExternal,
  stratumPort,
  stratumTlsPort,
  sv2Port,
  uiPort,
} from './utils'

export const mainHostId = 'main'
export const uiInterfaceId = 'ui'
export const stratumInterfaceId = 'stratum'
export const stratumTlsInterfaceId = 'stratum-tls'
export const sv2InterfaceId = 'stratum-v2'
export const apiInterfaceId = 'api'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const multiHost = sdk.MultiHost.of(effects, mainHostId)

  // With [stratum] single_port the plain port takes V1, V1 over TLS and V2
  // (the daemon tells them apart by the first bytes). The TLS and V2 ports
  // stay open as well, so miners set up for them keep working.
  const singlePort =
    (await configToml
      .read((c) => c.stratum?.single_port ?? false)
      .const(effects)) ?? false

  // dashboard and admin pages (WarpPool's own admin login)
  const uiOrigin = await multiHost.bindPort(uiPort, { protocol: 'http' })
  const ui = sdk.createInterface(effects, {
    name: i18n('Web UI'),
    id: uiInterfaceId,
    description: i18n('Pool dashboard, miners, blocks and admin pages'),
    type: 'ui',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
  })
  const uiReceipt = await uiOrigin.export([ui])

  // Stratum V1, plain TCP. secure: { ssl: false } keeps it exposed on regular
  // LAN gateways; most miner firmware speaks plain Stratum only.
  const stratumOrigin = await multiHost.bindPort(stratumPort, {
    protocol: null,
    transport: 'tcp',
    addSsl: null,
    preferredExternalPort: stratumPort,
    secure: { ssl: false },
  })
  const stratum = sdk.createInterface(effects, {
    name: singlePort ? i18n('Stratum (one port)') : i18n('Stratum V1'),
    id: stratumInterfaceId,
    description: singlePort
      ? i18n(
          'Takes Stratum V1, V1 over TLS and V2 on this one port. Use stratum+tcp://, stratum+ssl:// or stratum2+tcp:// with the same port number.',
        )
      : i18n('Where your miners connect, using stratum+tcp://'),
    type: 'api',
    masked: false,
    schemeOverride: { ssl: null, noSsl: 'stratum+tcp' },
    username: null,
    path: '',
    query: {},
  })
  const stratumReceipt = await stratumOrigin.export([stratum])

  // Stratum V1 over TLS. WarpPool terminates TLS itself with its own
  // self-signed certificate; StartOS only forwards the TCP stream (no addSsl).
  // A miner that pins the pool's public key (SPKI) therefore sees the same key
  // as on any other WarpPool install, and the key survives StartOS certificate
  // rotation.
  const stratumTlsOrigin = await multiHost.bindPort(stratumTlsPort, {
    protocol: null,
    transport: 'tcp',
    addSsl: null,
    preferredExternalPort: stratumTlsPort,
    secure: { ssl: true },
  })
  const stratumTls = sdk.createInterface(effects, {
    name: i18n('Stratum V1 (TLS)'),
    id: stratumTlsInterfaceId,
    description: i18n(
      'Encrypted Stratum V1, using stratum+ssl://. The certificate is self-signed by the pool.',
    ),
    type: 'api',
    masked: false,
    schemeOverride: { ssl: 'stratum+ssl', noSsl: 'stratum+ssl' },
    username: null,
    path: '',
    query: {},
  })
  const stratumTlsReceipt = await stratumTlsOrigin.export([stratumTls])

  // Stratum V2: encrypted by the protocol itself (Noise), so no TLS here.
  const sv2Origin = await multiHost.bindPort(sv2Port, {
    protocol: null,
    transport: 'tcp',
    addSsl: null,
    preferredExternalPort: sv2Port,
    secure: { ssl: false },
  })
  const sv2 = sdk.createInterface(effects, {
    name: i18n('Stratum V2'),
    id: sv2InterfaceId,
    description: i18n(
      'For Stratum V2 miners, using stratum2+tcp://. The authority public key is shown in the Web UI under “How to connect your miner”.',
    ),
    type: 'api',
    masked: false,
    schemeOverride: { ssl: null, noSsl: 'stratum2+tcp' },
    username: null,
    path: '',
    query: {},
  })
  const sv2Receipt = await sv2Origin.export([sv2])

  // GET-only API without the login and admin routes, for tools on the LAN
  const apiOrigin = await multiHost.bindPort(apiPort, {
    protocol: 'http',
    preferredExternalPort: apiPortExternal,
  })
  const api = sdk.createInterface(effects, {
    name: i18n('Read-only API'),
    id: apiInterfaceId,
    description: i18n(
      'Pool statistics as JSON, read-only and without login, for tools such as dvb-WarpTune',
    ),
    type: 'api',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
  })
  const apiReceipt = await apiOrigin.export([api])

  return [uiReceipt, stratumReceipt, stratumTlsReceipt, sv2Receipt, apiReceipt]
})
