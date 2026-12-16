import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'dvb-warppool',
  title: 'dvb-WarpPool',
  license: 'AGPL-3.0',
  packageRepo: 'https://github.com/Start9-Community/dvb-warppool-startos',
  upstreamRepo: 'https://git.warppool.org/dvb-projekt/dvb-WarpPool',
  marketingUrl: 'https://warppool.org',
  donationUrl: 'https://warppool.org/donate/',
  description: { short, long },
  volumes: ['main'],
  images: {
    warppool: {
      source: {
        dockerTag:
          'git.warppool.org/dvb-projekt/dvb-warppool:1.56.0@sha256:db6a80a627af11dc67b600ab3bab034ac9ca692b2da0f092264eb727ad3ef367',
      },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: false,
    },
  },
})
