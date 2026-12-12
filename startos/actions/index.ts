import { sdk } from '../sdk'
import { adminLogin } from './adminLogin'
import { bitcoinIpc } from './bitcoinIpc'
import { setup } from './setup'
import { singlePort } from './singlePort'

export const actions = sdk.Actions.of()
  .addAction(setup)
  .addAction(adminLogin)
  .addAction(bitcoinIpc)
  .addAction(singlePort)
