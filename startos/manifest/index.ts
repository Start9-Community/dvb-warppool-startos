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
  volumes: ['main', 'startos'],
  images: {
    warppool: {
      source: {
        dockerTag:
          'git.warppool.org/dvb-projekt/dvb-warppool:1.59.0@sha256:c1028f14eb43d6106026c614c69f7413bde2878bf0d11fbb22db75234e839cbb',
      },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: false,
    },
  },
})
