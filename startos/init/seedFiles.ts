import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'

// write store.json with defaults on install, and coerce it back into shape on update
export const seedFiles = sdk.setupOnInit(async (effects) => {
  await storeJson.merge(effects, {})
})
