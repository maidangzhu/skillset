// User-preference persistence. We keep this dead simple: a single JSON
// file in app.getPath('userData'). The file system is the source of
// truth for skills; this is just for our own app preferences.
import { app } from 'electron'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

export type Lang = 'en' | 'zh'
export type Theme = 'light' | 'dark' | 'system'

export interface Settings {
  projectRoot: string | null
  language: Lang
  theme: Theme
  /** Tool IDs the user has hidden from the sidebar (advanced) */
  hiddenTools: string[]
}

const DEFAULTS: Settings = {
  projectRoot: null,
  language: 'en',
  theme: 'system',
  hiddenTools: []
}

let cache: Settings | null = null
let configPath = ''

export function settingsFilePath(): string {
  return configPath || (configPath = join(app.getPath('userData'), 'config.json'))
}

export function loadSettings(): Settings {
  if (cache) return cache
  const file = settingsFilePath()
  if (!existsSync(file)) {
    cache = { ...DEFAULTS }
    return cache
  }
  try {
    const raw = readFileSync(file, 'utf-8')
    cache = { ...DEFAULTS, ...JSON.parse(raw) }
  } catch {
    cache = { ...DEFAULTS }
  }
  return cache!
}

export function saveSettings(patch: Partial<Settings>): Settings {
  const current = loadSettings()
  cache = { ...current, ...patch }
  const file = settingsFilePath()
  mkdirSync(join(file, '..'), { recursive: true })
  // Atomic-ish write: write to .tmp then rename.
  const tmp = file + '.tmp'
  writeFileSync(tmp, JSON.stringify(cache, null, 2), 'utf-8')
  // Node's fs.renameSync is atomic on the same volume.
  const { renameSync } = require('node:fs') as typeof import('node:fs')
  renameSync(tmp, file)
  return cache!
}
