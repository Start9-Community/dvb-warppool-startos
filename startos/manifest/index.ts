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
          'git.warppool.org/dvb-projekt/dvb-warppool:1.57.0@sha256:4402a55ecabe0b4977d79e1e051d1fe81a80b71024cd3066b67eea74f057ea19',
      },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: false,
    },
  },
})
