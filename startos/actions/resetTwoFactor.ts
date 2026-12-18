import { FileHelper } from '@start9labs/start-sdk'
import { secretsToml } from '../fileModels/secrets.toml'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

// WarpPool switches the admin's two-factor login off at its next start when
// this file is in its data directory, then deletes the file (images newer
// than 1.57.0). The password stays.
const resetMarker = FileHelper.string({
  base: sdk.volumes.main,
  subpath: 'data/reset-2fa',
})

export const resetTwoFactor = sdk.Action.withoutInput(
  // id
  'reset-two-factor',

  // metadata
  async ({ effects }) => {
    const exists = !!(await secretsToml
      .read((s) => s.admin_password_hash)
      .const(effects))
    return {
      name: i18n('Reset Two-Factor Login'),
      description: i18n(
        'Turn off two-factor authentication for the admin pages if you have lost both your authenticator app and your recovery codes. The admin password stays the same.',
      ),
      warning: i18n(
        'Anyone who knows the admin password can then sign in without a second factor. The pool restarts, and your miners reconnect within a few seconds. Turn two-factor authentication on again under Admin → 2FA.',
      ),
      allowedStatuses: 'any',
      group: null,
      visibility: exists ? 'enabled' : 'hidden',
    }
  },

  // the execution function
  async ({ effects }) => {
    await resetMarker.write(effects, 'requested by the StartOS action\n')
    const status = await sdk.getStatus(effects).once()
    if (status?.desired.main === 'running') await sdk.restart(effects)
    return {
      version: '1',
      title: i18n('Two-Factor Login'),
      message: i18n(
        'Two-factor authentication is turned off when the pool starts. Sign in under Admin with the admin password, then turn it on again under Admin → 2FA.',
      ),
      result: null,
    }
  },
)
