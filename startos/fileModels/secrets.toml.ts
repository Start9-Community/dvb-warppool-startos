import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

// WarpPool adds keys of its own on first start (Stratum V2 authority key, web
// push keys); the loose object keeps them.
const shape = z.looseObject({
  admin_username: z.string().optional(),
  admin_password_hash: z.string().optional(),
  jwt_secret: z.string().optional(),
})

export const secretsToml = FileHelper.toml(
  {
    base: sdk.volumes.main,
    subpath: 'config/secrets.toml',
  },
  shape,
)
