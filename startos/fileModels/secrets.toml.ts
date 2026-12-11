import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

// WarpPool adds keys of its own on first start (the Stratum V2 authority
// key) and when the admin pages save credentials; the loose object keeps
// them. The web push keys are made by this package (see main.ts).
const shape = z.looseObject({
  admin_username: z.string().optional(),
  admin_password_hash: z.string().optional(),
  jwt_secret: z.string().optional(),
  vapid_public_key: z.string().optional(),
  vapid_private_key: z.string().optional(),
})

export const secretsToml = FileHelper.toml(
  {
    base: sdk.volumes.main,
    subpath: 'config/secrets.toml',
  },
  shape,
)
