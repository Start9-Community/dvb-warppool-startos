import { sdk } from '../sdk'
import { adminLogin } from './adminLogin'
import { bitcoinIpc } from './bitcoinIpc'
import { resetTwoFactor } from './resetTwoFactor'
import { setup } from './setup'
import { singlePort } from './singlePort'

export const actions = sdk.Actions.of()
  .addAction(setup)
  .addAction(adminLogin)
  .addAction(resetTwoFactor)
  .addAction(bitcoinIpc)
  .addAction(singlePort)
