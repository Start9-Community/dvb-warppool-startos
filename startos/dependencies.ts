import type { T } from '@start9labs/start-sdk'
import { autoconfig } from 'bitcoin-core-startos/startos/actions/config/autoconfig'
import { ipc as bitcoindIpc } from 'bitcoin-core-startos/startos/actions/ipc'
import { bitcoinIpc } from './actions/bitcoinIpc'
import { templateSource } from './fileModels/config.toml'
import { i18n } from './i18n'
import { bitcoindDescription } from './manifest/i18n'
import { sdk } from './sdk'
import { bitcoindIpcUnsupported, getBitcoindIpcSupport } from './utils'

// The Bitcoin and recovery tasks share one replay slot.
const bitcoinIpcTaskId = 'bitcoind:ipc'

// The pool needs a running node, not a synced one: while Bitcoin is still
// syncing the dashboard is up and miners get no work, and mining starts by
// itself when the node has caught up. Hence no `sync-progress` requirement.
const bitcoind = sdk.Dependency.required('bitcoind', {
  description: bitcoindDescription,
  metadata: {
    title: 'Bitcoin',
    icon: 'https://raw.githubusercontent.com/Start9Labs/bitcoin-core-startos/feec0b1dae42961a257948fe39b40caf8672fce1/dep-icon.svg',
  },
  // the versions that publish the RPC cookie on the `public` volume
  versionRange:
    '(>=28.4:42 && <29) || (>=29.5:4 && <30) || (>=30.4:4 && <31) || >=31.2:4 || >=#knotsprerdts:29.3:33',
  kind: 'running',
  healthChecks: ['bitcoind'],
})
  .withInit(async (effects) => {
    await sdk.action.createTask(effects, 'bitcoind', autoconfig, 'critical', {
      input: {
        kind: 'partial',
        accept: [{ zmqEnabled: true }],
        set: { zmqEnabled: true },
      },
      reason: i18n(
        'dvb-WarpPool needs ZMQ in Bitcoin to learn about new blocks immediately',
      ),
      when: { condition: 'input-not-matches', once: false },
    })
  })
  .withInit(async (effects) => {
    if ((await templateSource.const(effects)) !== 'ipc') {
      await sdk.action.clearTask(effects, bitcoinIpcTaskId)
      return
    }

    if (!(await getBitcoindIpcSupport(effects).const())) {
      await sdk.action.createOwnTask(effects, bitcoinIpc, 'critical', {
        replayId: bitcoinIpcTaskId,
        reason: i18n(bitcoindIpcUnsupported),
      })
      return
    }

    const requiredInput = { enableIpc: true }
    await sdk.action.createTask(effects, 'bitcoind', bitcoindIpc, 'critical', {
      replayId: bitcoinIpcTaskId,
      input: { kind: 'partial', accept: [requiredInput], set: requiredInput },
      reason: i18n(
        'Enable IPC in Bitcoin so that dvb-WarpPool can use its mining interface',
      ),
      when: { condition: 'input-not-matches', once: false },
    })
  })

export const dependencies = sdk.Dependencies.of().addDependency(bitcoind)

export const checkBitcoind = async (effects: T.Effects, useIpc: boolean) => {
  if (useIpc && !(await getBitcoindIpcSupport(effects).const()))
    throw new Error(i18n(bitcoindIpcUnsupported))

  const state = await dependencies.check(effects)
  state.throwIfNotSatisfied()

  // The IPC mount requires a satisfied Bitcoin configuration task.
  if (useIpc && !state.infoFor('bitcoind').result.tasks[bitcoinIpcTaskId])
    throw new Error(i18n('Waiting for Bitcoin IPC configuration'))
}
