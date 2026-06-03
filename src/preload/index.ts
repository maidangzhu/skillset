import { contextBridge, ipcRenderer } from 'electron'
import type { ToolId, Scope } from '../shared/tools'

export type { ToolId, Scope } from '../shared/tools'

export interface SkillMeta {
  name: string
  description: string
  dirName: string
  toolId: ToolId
  scope: Scope
  path: string
  skillMdPath: string
}

export interface SkillContent {
  data: Record<string, any>
  content: string
  raw: string
  skillDir: string
  toolId: ToolId
  scope: Scope
  dirName: string
}

export interface ToolInfo {
  id: ToolId
  name: string
  blurb: string
}

export interface Settings {
  projectRoot: string | null
  language: 'en' | 'zh'
  theme: 'light' | 'dark' | 'system'
  hiddenTools: string[]
}

export type Lang = Settings['language']
export type Theme = Settings['theme']

export interface InstallTarget {
  toolId: ToolId
  scope: Scope
}

export interface InstallSource {
  kind: 'git' | 'zip' | 'folder'
  ref: string
}

export interface InstallResult {
  installed: { toolId: ToolId; scope: Scope; dirName: string; path: string }[]
  warnings: string[]
}

// We expose the API to the renderer through contextBridge in a single
// `skillset` global. To support running the renderer in a regular
// browser (for quick UI iteration), we also install a no-op stub on
// `window` here — but only when contextIsolation is off and we're in
// the browser. The contextBridge path is the real one for Electron.
const api = {
  list: () => ipcRenderer.invoke('skills:list') as Promise<any>,
  read: (toolId: ToolId, scope: Scope, dirName: string) =>
    ipcRenderer.invoke('skills:read', toolId, scope, dirName) as Promise<SkillContent>,
  write: (toolId: ToolId, scope: Scope, dirName: string, raw: string) =>
    ipcRenderer.invoke('skills:write', toolId, scope, dirName, raw) as Promise<{ ok: boolean }>,
  create: (toolId: ToolId, scope: Scope, name: string) =>
    ipcRenderer.invoke('skills:create', toolId, scope, name) as Promise<{ dirName: string; skillDir: string }>,
  remove: (toolId: ToolId, scope: Scope, dirName: string) =>
    ipcRenderer.invoke('skills:delete', toolId, scope, dirName) as Promise<{ ok: boolean }>,
  bulkDelete: (items: { toolId: ToolId; scope: Scope; dirName: string }[]) =>
    ipcRenderer.invoke('skills:bulkDelete', items) as Promise<{ deleted: typeof items }>,
  reveal: (skillDir: string) =>
    ipcRenderer.invoke('skills:reveal', skillDir) as Promise<{ ok: boolean }>,
  install: (source: InstallSource, targets: InstallTarget[]) =>
    ipcRenderer.invoke('skills:install', source, targets) as Promise<InstallResult>,
  exportZip: (items: { toolId: ToolId; scope: Scope; dirName: string; path: string }[]) =>
    ipcRenderer.invoke('skills:export', items) as Promise<{ ok: boolean; path?: string }>,
  pickProject: () =>
    ipcRenderer.invoke('skills:pickProject') as Promise<{ ok: boolean; root: string | null }>,
  clearProject: () =>
    ipcRenderer.invoke('skills:clearProject') as Promise<{ ok: boolean; root: string | null }>,
  initScope: (toolId: ToolId, scope: Scope) =>
    ipcRenderer.invoke('skills:initScope', toolId, scope) as Promise<{ ok: boolean; dir: string }>,
  pickInstallSource: (kind: 'folder' | 'zip') =>
    ipcRenderer.invoke('settings:pickFileForInstall', kind) as Promise<{ ok: boolean; path: string }>,
  getSettings: () => ipcRenderer.invoke('settings:get') as Promise<Settings>,
  updateSettings: (patch: Partial<Settings>) =>
    ipcRenderer.invoke('settings:update', patch) as Promise<Settings>
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('skillset', api)
  } catch (e) {
    console.error('[preload] contextBridge failed:', e)
  }
} else {
  // Fallback: inject into the renderer's window. Only used when
  // contextIsolation is disabled (e.g. some test harnesses).
  ;(globalThis as any).skillset = api
}

export type SkillsetAPI = typeof api
