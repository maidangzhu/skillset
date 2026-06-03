import { app, BrowserWindow, ipcMain, dialog, shell, Menu, nativeTheme } from 'electron'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  lstatSync,
  rmSync
} from 'node:fs'

import matter from 'gray-matter'

import { exportSkillsToZip, type ExportItem } from './export'
import { installSkill, type InstallTarget } from './install'
import { loadSettings, saveSettings } from './settings'
import {
  globalSkillsDir,
  projectSkillsDir,
  TOOLS,
  type Scope,
  type ToolId
} from '../shared/tools'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const isMac = process.platform === 'darwin'

function safeJoin(root: string, child: string) {
  const path = require('node:path') as typeof import('node:path')
  const resolved = path.resolve(root, child)
  if (!resolved.startsWith(path.resolve(root) + path.sep) && resolved !== path.resolve(root)) {
    throw new Error('Path traversal blocked')
  }
  return resolved
}

export interface SkillMeta {
  name: string
  description: string
  dirName: string
  toolId: ToolId
  scope: Scope
  path: string
  skillMdPath: string
}

function readSkillMd(skillDir: string): { data: any; content: string; raw: string } {
  const skillMdPath = join(skillDir, 'SKILL.md')
  if (!existsSync(skillMdPath)) return { data: {}, content: '', raw: '' }
  const raw = readFileSync(skillMdPath, 'utf-8')
  const parsed = matter(raw)
  return { data: parsed.data, content: parsed.content, raw }
}

function listSkillsIn(dir: string, toolId: ToolId, scope: Scope): SkillMeta[] {
  if (!existsSync(dir)) return []
  const out: SkillMeta[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    let stat
    try {
      stat = lstatSync(full)
    } catch {
      continue
    }
    if (!stat.isDirectory() && !stat.isSymbolicLink()) continue
    if (!existsSync(join(full, 'SKILL.md'))) continue
    const { data, content } = readSkillMd(full)
    out.push({
      name: (data?.name as string) || entry,
      description: (data?.description as string) || content.slice(0, 120).replace(/\s+/g, ' ').trim(),
      dirName: entry,
      toolId,
      scope,
      path: full,
      skillMdPath: join(full, 'SKILL.md')
    })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

function allSkills(projectRoot: string | null) {
  const result: SkillMeta[] = []
  for (const tool of TOOLS) {
    result.push(...listSkillsIn(globalSkillsDir(tool.id), tool.id, 'global'))
    if (projectRoot) {
      result.push(...listSkillsIn(projectSkillsDir(tool.id, projectRoot), tool.id, 'project'))
    }
  }
  return result
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1240,
    height: 780,
    minWidth: 920,
    minHeight: 580,
    show: false,
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 16, y: 16 },
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0b0b0c' : '#fafafa',
    title: 'Skillset',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) {
    win.loadURL(devUrl)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  if (isMac) {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        { role: 'appMenu' },
        { role: 'editMenu' },
        { role: 'viewMenu' },
        { role: 'windowMenu' }
      ])
    )
  }
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (!isMac) app.quit()
})

// --- IPC ------------------------------------------------------------------

ipcMain.handle('skills:list', () => {
  const settings = loadSettings()
  return {
    projectRoot: settings.projectRoot,
    skills: allSkills(settings.projectRoot),
    tools: TOOLS.map((t) => ({ id: t.id, name: t.name, blurb: t.blurb }))
  }
})

ipcMain.handle(
  'skills:read',
  (_e, toolId: ToolId, scope: Scope, dirName: string) => {
    const settings = loadSettings()
    const root =
      scope === 'global' ? globalSkillsDir(toolId) : projectSkillsDir(toolId, settings.projectRoot || '')
    if (scope === 'project' && !settings.projectRoot) throw new Error('No project root set')
    const skillDir = safeJoin(root, dirName)
    if (!existsSync(skillDir)) throw new Error('Skill not found')
    const parsed = readSkillMd(skillDir)
    return { ...parsed, skillDir, toolId, scope, dirName }
  }
)

ipcMain.handle(
  'skills:write',
  (_e, toolId: ToolId, scope: Scope, dirName: string, raw: string) => {
    const settings = loadSettings()
    const root =
      scope === 'global' ? globalSkillsDir(toolId) : projectSkillsDir(toolId, settings.projectRoot || '')
    if (scope === 'project' && !settings.projectRoot) throw new Error('No project root set')
    const skillDir = safeJoin(root, dirName)
    if (!existsSync(skillDir)) mkdirSync(skillDir, { recursive: true })
    const file = join(skillDir, 'SKILL.md')
    // Atomic write
    const tmp = file + '.tmp'
    writeFileSync(tmp, raw, 'utf-8')
    const { renameSync } = require('node:fs') as typeof import('node:fs')
    renameSync(tmp, file)
    return { ok: true }
  }
)

ipcMain.handle('skills:create', (_e, toolId: ToolId, scope: Scope, name: string) => {
  const settings = loadSettings()
  const cleanName = name.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-')
  if (!cleanName) throw new Error('Invalid name')
  const root =
    scope === 'global' ? globalSkillsDir(toolId) : projectSkillsDir(toolId, settings.projectRoot || '')
  if (scope === 'project' && !settings.projectRoot) throw new Error('No project root set')
  const skillDir = join(root, cleanName)
  if (existsSync(skillDir)) throw new Error('Skill already exists')
  mkdirSync(skillDir, { recursive: true })
  const description = 'A new skill. Edit me to describe what I do.'
  const file = join(skillDir, 'SKILL.md')
  const body = `---\nname: ${cleanName}\ndescription: "${description}"\n---\n\n# ${cleanName}\n\nDescribe what this skill does and when the agent should use it.\n`
  writeFileSync(file, body, 'utf-8')
  return { dirName: cleanName, skillDir }
})

ipcMain.handle('skills:delete', (_e, toolId: ToolId, scope: Scope, dirName: string) => {
  const settings = loadSettings()
  const root =
    scope === 'global' ? globalSkillsDir(toolId) : projectSkillsDir(toolId, settings.projectRoot || '')
  if (scope === 'project' && !settings.projectRoot) return { ok: false }
  const skillDir = safeJoin(root, dirName)
  if (!existsSync(skillDir)) return { ok: false }
  rmSync(skillDir, { recursive: true, force: true })
  return { ok: true }
})

ipcMain.handle('skills:bulkDelete', (_e, items: { toolId: ToolId; scope: Scope; dirName: string }[]) => {
  const settings = loadSettings()
  const deleted: typeof items = []
  for (const item of items) {
    const root =
      item.scope === 'global'
        ? globalSkillsDir(item.toolId)
        : projectSkillsDir(item.toolId, settings.projectRoot || '')
    if (item.scope === 'project' && !settings.projectRoot) continue
    const skillDir = safeJoin(root, item.dirName)
    if (existsSync(skillDir)) {
      rmSync(skillDir, { recursive: true, force: true })
      deleted.push(item)
    }
  }
  return { deleted }
})

ipcMain.handle('skills:reveal', (_e, skillDir: string) => {
  if (existsSync(skillDir)) shell.openPath(skillDir)
  return { ok: true }
})

ipcMain.handle('skills:install', async (_e, source: { kind: string; ref: string }, targets: InstallTarget[]) => {
  const settings = loadSettings()
  return await installSkill(source as any, targets, settings.projectRoot)
})

ipcMain.handle('skills:export', async (_e, items: ExportItem[]) => {
  const res = await dialog.showSaveDialog({
    title: 'Export skills as zip',
    defaultPath: `skills-export-${new Date().toISOString().slice(0, 10)}.zip`,
    filters: [{ name: 'Zip archive', extensions: ['zip'] }]
  })
  if (res.canceled || !res.filePath) return { ok: false }
  await exportSkillsToZip(items, res.filePath)
  return { ok: true, path: res.filePath }
})

ipcMain.handle('skills:pickProject', async () => {
  const settings = loadSettings()
  const res = await dialog.showOpenDialog({
    title: 'Choose a project root (parent of the tool skill folders)',
    properties: ['openDirectory', 'createDirectory']
  })
  if (res.canceled || res.filePaths.length === 0) return { ok: false, root: settings.projectRoot }
  const updated = saveSettings({ projectRoot: res.filePaths[0] })
  return { ok: true, root: updated.projectRoot }
})

ipcMain.handle('skills:clearProject', () => {
  const updated = saveSettings({ projectRoot: null })
  return { ok: true, root: updated.projectRoot }
})

ipcMain.handle('skills:initScope', (_e, toolId: ToolId, scope: Scope) => {
  const settings = loadSettings()
  const dir =
    scope === 'global' ? globalSkillsDir(toolId) : projectSkillsDir(toolId, settings.projectRoot || '')
  if (scope === 'project' && !settings.projectRoot) throw new Error('No project root set')
  mkdirSync(dir, { recursive: true })
  return { ok: true, dir }
})

// --- Settings IPC ---------------------------------------------------------

ipcMain.handle('settings:get', () => loadSettings())

ipcMain.handle('settings:update', (_e, patch: any) => saveSettings(patch))

ipcMain.handle('settings:pickFileForInstall', async (_e, kind: 'folder' | 'zip') => {
  const res = await dialog.showOpenDialog({
    title: kind === 'zip' ? 'Choose a .zip or .skill archive' : 'Choose a skill folder',
    properties: kind === 'zip' ? ['openFile'] : ['openDirectory'],
    filters: kind === 'zip' ? [{ name: 'Archives', extensions: ['zip', 'skill'] }] : undefined
  })
  if (res.canceled || res.filePaths.length === 0) return { ok: false, path: '' }
  return { ok: true, path: res.filePaths[0] }
})
