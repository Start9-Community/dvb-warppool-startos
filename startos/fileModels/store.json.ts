import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

// WarpPool's fee-delta form must not change the StartOS IPC selection.
export const storeJson = FileHelper.json(
  { base: sdk.volumes.startos, subpath: 'store.json' },
  z.looseObject({ useIpc: z.boolean().catch(false) }),
)

export const ipcEnabled = storeJson.read((s) => s.useIpc)
