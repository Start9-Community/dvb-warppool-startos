import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

// Package-level settings that are not part of WarpPool's own config.
const shape = z.object({
  // mount Bitcoin's IPC socket directory and let the pool use it
  useIpc: z.boolean().catch(false),
})

export const storeJson = FileHelper.json(
  {
    base: sdk.volumes.main,
    subpath: 'store.json',
  },
  shape,
)
