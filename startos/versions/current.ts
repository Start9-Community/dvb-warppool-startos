import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '1.55.0:0',
  releaseNotes: {
    en_US: 'First StartOS package of dvb-WarpPool (v1.55.0).',
    de_DE: 'Erstes StartOS-Paket von dvb-WarpPool (v1.55.0).',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
