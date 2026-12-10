import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '1.54.2:0',
  releaseNotes: {
    en_US: 'First StartOS package of dvb-WarpPool (v1.54.2).',
    de_DE: 'Erstes StartOS-Paket von dvb-WarpPool (v1.54.2).',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
