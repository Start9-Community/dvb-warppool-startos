import { sdk } from '../sdk'
import { adminLogin } from './adminLogin'
import { bitcoinIpc } from './bitcoinIpc'
import { setup } from './setup'

export const actions = sdk.Actions.of()
  .addAction(setup)
  .addAction(adminLogin)
  .addAction(bitcoinIpc)
