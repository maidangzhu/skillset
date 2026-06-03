// Install a skill from a source (git URL, local folder, or .zip) into
// one or more target (tool, scope) pairs. We do this all in the main
// process so we can shell out to git/unzip without exposing Node APIs
// to the renderer.
//
// Source-detection rule: the source may either BE a skill (SKILL.md at
// root) or CONTAIN a skill as one of its subdirectories. We prefer the
// skill that matches the source name (basename of URL/folder/zip stem).
// If the source root itself has SKILL.md, we use that.
import { execSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import AdmZip from 'adm-zip'

import { globalSkillsDir, projectSkillsDir, type Scope, type ToolId } from '../shared/tools'

export interface InstallTarget {
  toolId: ToolId
  scope: Scope
}

export interface InstallResult {
  installed: { toolId: ToolId; scope: Scope; dirName: string; path: string }[]
  warnings: string[]
}

function safeName(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'skill'
}

function findSkillInDir(root: string): string | null {
  // The source directory itself is a skill
  if (existsSync(join(root, 'SKILL.md'))) return root
  // Otherwise, look one level deep for a directory containing SKILL.md
  let best: { name: string; path: string; score: number } | null = null
  for (const entry of readdirSync(root)) {
    const p = join(root, entry)
    try {
      if (!statSync(p).isDirectory()) continue
    } catch {
      continue
    }
    if (!existsSync(join(p, 'SKILL.md'))) continue
    // Score: prefer a directory whose name matches the root name
    const score = entry.toLowerCase() === basename(root).toLowerCase() ? 2 : 1
    if (!best || score > best.score) best = { name: entry, path: p, score }
  }
  return best?.path ?? null
}

function targetDirFor(target: InstallTarget, projectRoot: string | null): string {
  return target.scope === 'global'
    ? globalSkillsDir(target.toolId)
    : projectSkillsDir(target.toolId, projectRoot || '')
}

async function fetchFromGit(url: string, dest: string): Promise<void> {
  execSync(`git clone --depth 1 -- "${url}" "${dest}"`, { stdio: 'pipe' })
}

async function extractFromZip(zipPath: string, dest: string): Promise<void> {
  const zip = new AdmZip(zipPath)
  zip.extractAllTo(dest, true)
}

async function fetchFromLocalFolder(src: string, dest: string): Promise<void> {
  cpSync(src, dest, { recursive: true })
}

function pickSourceName(sourceRoot: string, skillDir: string): string {
  // Prefer the inner skill dir's name; fall back to the source root name
  const inner = basename(skillDir)
  const outer = basename(sourceRoot)
  if (inner && inner !== outer) return inner
  return outer
}

export async function installSkill(
  source: { kind: 'git' | 'zip' | 'folder'; ref: string },
  targets: InstallTarget[],
  projectRoot: string | null
): Promise<InstallResult> {
  if (targets.length === 0) throw new Error('No target selected')

  const tmp = join(tmpdir(), `skillset-install-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
  mkdirSync(tmp, { recursive: true })
  const sourceRoot = join(tmp, 'source')
  mkdirSync(sourceRoot, { recursive: true })

  try {
    if (source.kind === 'git') {
      await fetchFromGit(source.ref, sourceRoot)
    } else if (source.kind === 'zip') {
      await extractFromZip(source.ref, sourceRoot)
    } else {
      await fetchFromLocalFolder(source.ref, sourceRoot)
    }

    const skillDir = findSkillInDir(sourceRoot)
    if (!skillDir) {
      throw new Error('No SKILL.md found in source')
    }
    const baseName = safeName(pickSourceName(sourceRoot, skillDir))

    const warnings: string[] = []
    const installed: InstallResult['installed'] = []

    for (const target of targets) {
      const targetRoot = targetDirFor(target, projectRoot)
      if (target.scope === 'project' && !projectRoot) {
        warnings.push(`Skipped ${target.toolId} project: no project root set`)
        continue
      }
      mkdirSync(targetRoot, { recursive: true })

      // Find a non-conflicting dir name
      let dirName = baseName
      let i = 2
      while (existsSync(join(targetRoot, dirName))) {
        dirName = `${baseName}-${i++}`
      }

      const dest = join(targetRoot, dirName)
      mkdirSync(dest, { recursive: true })
      // Copy skill files (cpSync doesn't allow a "contents of dir" mode
      // when the source has dotfiles, so list entries and copy each).
      for (const entry of readdirSync(skillDir)) {
        const src = join(skillDir, entry)
        const dst = join(dest, entry)
        cpSync(src, dst, { recursive: true })
      }
      installed.push({ toolId: target.toolId, scope: target.scope, dirName, path: dest })
    }

    return { installed, warnings }
  } finally {
    try {
      rmSync(tmp, { recursive: true, force: true })
    } catch {
      /* best effort */
    }
  }
}
