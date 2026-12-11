import { ipc as bitcoindIpc } from 'bitcoin-core-startos/startos/actions/ipc'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

const bitcoindIpcTaskId = 'bitcoind:ipc'

export const inputSpec = InputSpec.of({
  useIpc: Value.toggle({
    name: i18n('Use Bitcoin IPC'),
    description: i18n(
      "Get block templates over Bitcoin's IPC socket instead of RPC and ZMQ. New work reaches your miners a little faster after each block. Whenever the socket is missing or does not answer, the pool uses RPC and ZMQ instead.",
    ),
    default: false,
  }),
})

export const bitcoinIpc = sdk.Action.withInput(
  // id
  'bitcoin-ipc',

  // metadata
  async ({ effects }) => ({
    name: i18n('Bitcoin IPC (experimental)'),
    description: i18n(
      "Choose whether the pool uses Bitcoin's IPC mining interface for block templates.",
    ),
    warning: i18n(
      "This mounts the IPC directory of Bitcoin's data volume read-only into the pool and asks you to enable IPC in Bitcoin, which restarts Bitcoin. Until you have done that, the pool keeps mining over RPC and ZMQ. IPC is an experimental feature of Bitcoin Core. The pool restarts now and, if IPC still has to be enabled in Bitcoin, once more after Bitcoin has restarted.",
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  // form input specification
  inputSpec,

  // pre-fill the form
  async ({ effects }) => ({
    useIpc: (await storeJson.read((s) => s.useIpc).once()) ?? false,
  }),

  // the execution function
  async ({ effects, input }) => {
    // main.ts watches store.json and restarts the pool with the new mounts
    await storeJson.merge(effects, { useIpc: input.useIpc })

    // Not critical: the pool mines over RPC and ZMQ until Bitcoin has IPC.
    if (input.useIpc)
      await sdk.action.createTask(
        effects,
        'bitcoind',
        bitcoindIpc,
        'important',
        {
          replayId: bitcoindIpcTaskId,
          input: {
            kind: 'partial',
            accept: [{ enableIpc: true }],
            set: { enableIpc: true },
          },
          reason: i18n(
            'Enable IPC in Bitcoin so that dvb-WarpPool can use its mining interface',
          ),
          when: { condition: 'input-not-matches', once: false },
        },
      )
    else await sdk.action.clearTask(effects, bitcoindIpcTaskId)
  },
)
