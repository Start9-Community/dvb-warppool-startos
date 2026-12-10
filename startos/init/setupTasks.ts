import { adminLogin } from '../actions/adminLogin'
import { setup } from '../actions/setup'
import { configToml } from '../fileModels/config.toml'
import { secretsToml } from '../fileModels/secrets.toml'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

// Both tasks are critical, so the pool does not start before they are done.
// A restored backup or an update already has both values and gets no task.
export const setupTasks = sdk.setupOnInit(async (effects) => {
  if (!(await configToml.read((c) => c.mining?.payout_address).once()))
    await sdk.action.createOwnTask(effects, setup, 'critical', {
      reason: i18n('Set the Bitcoin address that receives the block reward'),
    })

  // Without it, the first visitor of the Web UI could claim the admin login.
  if (!(await secretsToml.read((s) => s.admin_password_hash).once()))
    await sdk.action.createOwnTask(effects, adminLogin, 'critical', {
      reason: i18n('Create the login for the admin pages'),
    })
})
