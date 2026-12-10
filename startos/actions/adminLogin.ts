import { utils } from '@start9labs/start-sdk'
import { secretsToml } from '../fileModels/secrets.toml'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const adminUsername = 'admin'

export const adminLogin = sdk.Action.withoutInput(
  // id
  'admin-login',

  // metadata
  async ({ effects }) => {
    const exists = !!(await secretsToml
      .read((s) => s.admin_password_hash)
      .const(effects))
    return {
      name: exists ? i18n('Reset Admin Password') : i18n('Create Admin Login'),
      description: i18n(
        'Create the login for the admin pages of the Web UI, or replace its password with a new random one. The dashboard itself needs no login.',
      ),
      warning: exists
        ? i18n(
            'The current admin password stops working. The pool restarts, and your miners reconnect within a few seconds.',
          )
        : null,
      allowedStatuses: 'any',
      group: null,
      visibility: 'enabled',
    }
  },

  // the execution function
  async ({ effects }) => {
    const password = utils.getDefaultString({
      charset: 'a-z,A-Z,2-9',
      len: 24,
    })

    // WarpPool's own tools make the hash (Argon2) and the session secret, so
    // the formats are exactly what the daemon expects. The password goes in
    // on stdin, never on a command line.
    const { hash, jwtSecret } = await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'warppool' },
      null,
      'admin-login',
      async (sub) => {
        const hashed = await sub.execFail(
          ['dvb-warppool-cli', 'hash-password'],
          { input: `${password}\n` },
        )
        const secret = await sub.execFail([
          'dvb-warppool-cli',
          'gen-jwt-secret',
        ])
        return {
          hash: hashed.stdout.toString().trim(),
          jwtSecret: secret.stdout.toString().trim(),
        }
      },
    )
    if (!hash.startsWith('$argon2') || !/^[0-9a-f]{32,}$/.test(jwtSecret))
      throw new Error(i18n('Could not create the admin login'))

    // a new session secret also signs out every open admin session
    await secretsToml.merge(effects, {
      admin_username: adminUsername,
      admin_password_hash: hash,
      jwt_secret: jwtSecret,
    })

    // the daemon reads secrets.toml at start only
    const status = await sdk.getStatus(effects).once()
    if (status?.desired.main === 'running') await sdk.restart(effects)

    return {
      version: '1',
      title: i18n('Admin Login'),
      message: i18n(
        'Sign in under Admin in the Web UI. Save the password now: it is not shown again, but you can run this action again to get a new one.',
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Username'),
            description: null,
            value: adminUsername,
            copyable: true,
            qr: false,
            masked: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Password'),
            description: null,
            value: password,
            copyable: true,
            qr: false,
            masked: true,
            launchable: false,
          },
        ],
      },
    }
  },
)
