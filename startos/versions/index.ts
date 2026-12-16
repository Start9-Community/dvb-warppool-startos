import { VersionGraph } from '@start9labs/start-sdk'
import { current } from './current'
import { v_1_55_0_0 } from './v1.55.0_0'

export const versionGraph = VersionGraph.of({
  current,
  // Bounds downgrades at the oldest supported version.
  other: [v_1_55_0_0],
})
