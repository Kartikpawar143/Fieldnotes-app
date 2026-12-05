import { emptyAz900Progress, parseAz900Progress, type Az900Progress } from './azureProgress'
import { readUserData, writeUserData } from './userData'

const CATEGORY = 'az900-progress' as const

export function readAz900Progress(): Az900Progress {
  return readUserData(CATEGORY, emptyAz900Progress(), (value) => parseAz900Progress(JSON.stringify(value)))
}

/** Persists AZ-900 progress for the signed-in user. Returns false for guests. */
export function writeAz900Progress(progress: Az900Progress): boolean {
  return writeUserData(CATEGORY, progress)
}
