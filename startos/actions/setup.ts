import { configToml } from '../fileModels/config.toml'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { addressPattern } from '../utils'

const { InputSpec, Value } = sdk

// What WarpPool's own first-run wizard writes for a home setup of up to five
// miners (profile "klein"). Written once; later tuning in the admin pages is
// not overwritten when the payout address is changed here.
const homeProfile = {
  profile: { kind: 'klein' },
  vardiff: { initial_diff: 4096, min_diff: 1024, max_diff: 262144 },
}

export const inputSpec = InputSpec.of({
  payout_address: Value.text({
    name: i18n('Payout Address'),
    description: i18n(
      'Your on-chain Bitcoin address. A block found by your miners pays its full reward to this address, directly in the coinbase transaction. Use an address of a wallet you control.',
    ),
    required: true,
    default: null,
    placeholder: 'bc1q...',
    patterns: [
      {
        regex: addressPattern,
        description: i18n('Must be a Bitcoin address'),
      },
    ],
  }),
})

export const setup = sdk.Action.withInput(
  // id
  'setup',

  // metadata
  async ({ effects }) => ({
    name: i18n('Set Payout Address'),
    description: i18n(
      'Set the Bitcoin address that receives the block reward. Required before the pool can start.',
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

  // pre-fill the form from config.toml
  async ({ effects }) => ({
    payout_address:
      (await configToml.read((c) => c.mining?.payout_address).once()) ||
      undefined,
  }),

  // the execution function
  async ({ effects, input }) => {
    const hasProfile = !!(await configToml.read((c) => c.profile?.kind).once())
    await configToml.merge(effects, {
      mining: { payout_mode: 'single', payout_address: input.payout_address },
      ...(hasProfile ? {} : homeProfile),
    })
  },
)
