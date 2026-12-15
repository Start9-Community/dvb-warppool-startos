import { adminLogin } from '../actions/adminLogin'
import { setup } from '../actions/setup'
import { configToml } from '../fileModels/config.toml'
import { secretsToml } from '../fileModels/secrets.toml'
import { i18n } from '../i18n'
import { manifest } from '../manifest'
import { sdk } from '../sdk'

export const setupTasks = sdk.setupOnInit(async (effects) => {
  if (await configToml.read((c) => c.mining?.payout_address).const(effects))
    await sdk.action.clearTask(effects, `${manifest.id}:${setup.id}`)
  else
    await sdk.action.createOwnTask(effects, setup, 'critical', {
      reason: i18n('Set the Bitcoin address that receives the block reward'),
    })

  // Without an admin password, the first visitor can claim the login.
  if (await secretsToml.read((s) => s.admin_password_hash).const(effects))
    await sdk.action.clearTask(effects, `${manifest.id}:${adminLogin.id}`)
  else
    await sdk.action.createOwnTask(effects, adminLogin, 'critical', {
      reason: i18n('Create the login for the admin pages'),
    })
})
