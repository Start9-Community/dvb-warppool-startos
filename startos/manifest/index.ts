import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'dvb-warppool',
  title: 'dvb-WarpPool',
  license: 'AGPL-3.0',
  packageRepo: 'https://github.com/dvb-projekt/warppool-startos',
  upstreamRepo: 'https://git.warppool.org/dvb-projekt/dvb-WarpPool',
  marketingUrl: 'https://warppool.org',
  donationUrl: 'https://warppool.org/donate/',
  description: { short, long },
  volumes: ['main'],
  images: {
    warppool: {
      source: {
        dockerTag: 'git.warppool.org/dvb-projekt/dvb-warppool:1.55.0',
      },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: false,
    },
  },
})
