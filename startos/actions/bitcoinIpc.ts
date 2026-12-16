import { configToml, templateSource } from '../fileModels/config.toml'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  bitcoindIpcSocketPath,
  bitcoindIpcUnsupported,
  getBitcoindIpcSupport,
} from '../utils'

const { InputSpec, Value } = sdk

export const inputSpec = InputSpec.of({
  useIpc: Value.toggle({
    name: i18n('Use Bitcoin IPC'),
    description: i18n(
      "Get block templates over Bitcoin's IPC socket instead of over RPC. New work reaches your miners a little faster after each block. While this is on, the pool needs IPC in Bitcoin, does not start without it, and has no GBT fallback for block templates.",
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
      "The pool will not start until IPC is enabled in Bitcoin: a critical task for it appears among dvb-WarpPool's tasks, and running it restarts Bitcoin. IPC is experimental in Bitcoin. Switching this on or off restarts the pool.",
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  // form input specification
  inputSpec,

  // pre-fill the form
  async ({ effects }) => ({
    useIpc: (await templateSource.once()) === 'ipc',
  }),

  // the execution function
  async ({ effects, input }) => {
    if (input.useIpc && !(await getBitcoindIpcSupport(effects).once()))
      throw new Error(i18n(bitcoindIpcUnsupported))
    await configToml.merge(effects, {
      node: {
        template_source: input.useIpc ? 'ipc' : 'gbt',
        ipc_socket_path: bitcoindIpcSocketPath,
      },
    })
  },
)
