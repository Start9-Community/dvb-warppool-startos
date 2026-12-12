import { configToml } from '../fileModels/config.toml'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

export const inputSpec = InputSpec.of({
  singlePort: Value.toggle({
    name: i18n('One port for all protocols'),
    description: i18n(
      'The plain Stratum port also takes Stratum V1 over TLS and Stratum V2, so a miner needs only one port number, whatever protocol it speaks. The TLS and V2 ports stay open as well.',
    ),
    default: false,
  }),
})

export const singlePort = sdk.Action.withInput(
  // id
  'single-port',

  // metadata
  async ({ effects }) => ({
    name: i18n('One Stratum Port'),
    description: i18n(
      'Choose whether the plain Stratum port takes all three protocols. The same switch is in the Web UI under Admin → Profile → One port for all protocols.',
    ),
    warning: i18n(
      'The pool restarts, and your miners reconnect within a few seconds.',
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  // form input specification
  inputSpec,

  // pre-fill the form
  async ({ effects }) => ({
    singlePort:
      (await configToml.read((c) => c.stratum?.single_port).once()) ?? false,
  }),

  // the execution function
  async ({ effects, input }) => {
    // Unchanged: leave config.toml as it is (a merge rewrites the whole
    // file and drops its comments).
    const current =
      (await configToml.read((c) => c.stratum?.single_port).once()) ?? false
    if (current === input.singlePort) return
    // main.ts and interfaces.ts watch the key: the pool restarts and the
    // Stratum interface changes its name and description
    await configToml.merge(effects, {
      stratum: { single_port: input.singlePort },
    })
  },
)
