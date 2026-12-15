import { secretsToml } from '../fileModels/secrets.toml'
import { sdk } from '../sdk'

export const seedFiles = sdk.setupOnInit(async (effects) => {
  // browsers subscribe to push against the public key, so the pair is kept for good
  const pushKeys = await secretsToml
    .read((s) => [s.vapid_public_key, s.vapid_private_key])
    .once()
  if (pushKeys?.[0] && pushKeys?.[1]) return

  const out = await sdk.SubContainer.withTemp(
    effects,
    { imageId: 'warppool' },
    null,
    'gen-vapid-keys',
    async (sub) =>
      (
        await sub.execFail(['dvb-warppool-cli', 'gen-vapid-keys'])
      ).stdout.toString(),
  )
  const vapid_public_key = /^vapid_public_key = "([\w-]+)"$/m.exec(out)?.[1]
  const vapid_private_key = /^vapid_private_key = "([\w-]+)"$/m.exec(out)?.[1]
  if (!vapid_public_key || !vapid_private_key)
    throw new Error('dvb-warppool-cli gen-vapid-keys: unexpected output')
  await secretsToml.merge(effects, { vapid_public_key, vapid_private_key })
})
