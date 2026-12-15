import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

// Only the keys this package writes or reads. Everything else in the file
// belongs to WarpPool (its admin pages write config.toml too) and passes
// through untouched, so every object here is loose and nothing is coerced.
const shape = z.looseObject({
  mining: z
    .looseObject({
      payout_mode: z.string().optional(),
      payout_address: z.string().optional(),
    })
    .optional(),
  node: z
    .looseObject({
      rpc_url: z.string().optional(),
      rpc_cookie_path: z.string().optional(),
      zmq_hashblock_addr: z.string().optional(),
      zmq_rawblock_addr: z.string().optional(),
      template_source: z.string().optional(),
      ipc_socket_path: z.string().optional(),
    })
    .optional(),
  stratum: z
    .looseObject({
      single_port: z.boolean().optional(),
    })
    .optional(),
  profile: z
    .looseObject({
      kind: z.string().optional(),
    })
    .optional(),
  vardiff: z
    .looseObject({
      initial_diff: z.number().optional(),
      min_diff: z.number().optional(),
      max_diff: z.number().optional(),
    })
    .optional(),
})

export const configToml = FileHelper.toml(
  {
    base: sdk.volumes.main,
    subpath: 'config/config.toml',
  },
  shape,
)

/** Maps WarpPool's automatic mode to strict IPC. */
export const normalizeTemplateSource = (source: string | undefined) =>
  source === 'auto' ? 'ipc' : (source ?? 'gbt')

export const templateSource = configToml.read((c) =>
  normalizeTemplateSource(c.node?.template_source),
)
