// Tool definitions: each supported coding agent's skills-folder convention.
// Path conventions are best-effort; the user can override per-tool in
// settings if a tool uses a non-standard path. The renderer and main
// process both import this file so the sidebar and FS operations stay
// in sync.

import { homedir } from 'node:os'
import { join } from 'node:path'

export type ToolId =
  | 'claude-code'
  | 'cursor'
  | 'codex'
  | 'opencode'
  | 'kilo'
  | 'amp'
  | 'roo'
  | 'windsurf'
  | 'gemini'
  | 'goose'
  | 'antigravity'
  | 'droid'

export type Scope = 'global' | 'project'

export interface Tool {
  id: ToolId
  /** Display name in the UI (EN) */
  name: string
  /** Short, sentence-style description (shown as a tooltip) */
  blurb: string
  /** Identifier used in the global path, e.g. ".claude" or ".cursor" */
  globalSubdir: string
  /** Identifier used in the project path, e.g. ".claude" or ".cursor" */
  projectSubdir: string
  /** XDG data home style path prefix? If true, use ~/.config/ + id */
  useXdgConfig?: boolean
}

export const TOOLS: Tool[] = [
  {
    id: 'claude-code',
    name: 'Claude Code',
    blurb: 'Anthropic Claude Code',
    globalSubdir: '.claude',
    projectSubdir: '.claude'
  },
  {
    id: 'cursor',
    name: 'Cursor',
    blurb: 'Cursor IDE',
    globalSubdir: '.cursor',
    projectSubdir: '.cursor'
  },
  {
    id: 'codex',
    name: 'Codex',
    blurb: 'OpenAI Codex CLI',
    globalSubdir: '.codex',
    projectSubdir: '.codex'
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    blurb: 'opencode.ai',
    globalSubdir: 'opencode',
    projectSubdir: '.opencode',
    useXdgConfig: true
  },
  {
    id: 'kilo',
    name: 'Kilo Code',
    blurb: 'Kilo Code (VSCode)',
    globalSubdir: '.kilocode',
    projectSubdir: '.kilocode'
  },
  {
    id: 'amp',
    name: 'Amp',
    blurb: 'Sourcegraph Amp',
    globalSubdir: 'amp',
    projectSubdir: '.amp',
    useXdgConfig: true
  },
  {
    id: 'roo',
    name: 'Roo Code',
    blurb: 'Roo Code (VSCode)',
    globalSubdir: '.roo',
    projectSubdir: '.roo'
  },
  {
    id: 'windsurf',
    name: 'Windsurf',
    blurb: 'Codeium Windsurf',
    globalSubdir: '.windsurf',
    projectSubdir: '.windsurf'
  },
  {
    id: 'gemini',
    name: 'Gemini CLI',
    blurb: 'Google Gemini CLI',
    globalSubdir: '.gemini',
    projectSubdir: '.gemini'
  },
  {
    id: 'goose',
    name: 'Goose',
    blurb: 'Block Goose',
    globalSubdir: 'goose',
    projectSubdir: '.goose',
    useXdgConfig: true
  },
  {
    id: 'antigravity',
    name: 'Antigravity',
    blurb: 'Antigravity',
    globalSubdir: '.antigravity',
    projectSubdir: '.antigravity'
  },
  {
    id: 'droid',
    name: 'Droid',
    blurb: 'Factory Droid',
    globalSubdir: '.droid',
    projectSubdir: '.droid'
  }
]

export const TOOL_BY_ID: Record<ToolId, Tool> = Object.fromEntries(
  TOOLS.map((t) => [t.id, t])
) as any

export function globalSkillsDir(toolId: ToolId): string {
  const tool = TOOL_BY_ID[toolId]
  if (tool.useXdgConfig) {
    return join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), tool.globalSubdir, 'skills')
  }
  return join(homedir(), tool.globalSubdir, 'skills')
}

export function projectSkillsDir(toolId: ToolId, projectRoot: string): string {
  const tool = TOOL_BY_ID[toolId]
  return join(projectRoot, tool.projectSubdir, 'skills')
}
