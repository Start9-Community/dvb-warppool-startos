import { ipc as bitcoindIpc } from 'bitcoin-core-startos/startos/actions/ipc'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

export const inputSpec = InputSpec.of({
  useIpc: Value.toggle({
    name: i18n('Use Bitcoin IPC'),
    description: i18n(
      "Get block templates over Bitcoin's IPC socket instead of RPC and ZMQ. New work reaches your miners a little faster after each block. If the socket does not answer, the pool falls back to RPC and ZMQ by itself.",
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
      "This mounts the IPC directory of Bitcoin's data volume read-only into the pool and asks you to enable IPC in Bitcoin, which restarts Bitcoin. IPC is an experimental feature of Bitcoin Core. The pool restarts.",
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

    if (input.useIpc)
      await sdk.action.createTask(
        effects,
        'bitcoind',
        bitcoindIpc,
        'critical',
        {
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
  },
)
