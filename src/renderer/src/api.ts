// Browser-mode stub of the preload API. When you open the Vite dev
// server in a regular browser (http://localhost:5173) the Electron
// preload never runs, so `window.skillset` would be undefined. We
// install this stub from `main.tsx` (renderer) so the UI at least
// renders and you can iterate on styling without launching Electron.
//
// Anything that needs the real filesystem still fails — install,
// save, etc. — but read-only paths return empty data so the layout
// paints.
import type { SkillsetAPI } from '../../preload/index'

const noop = async () => ({ ok: false, cancelled: true })

const stub: SkillsetAPI = {
  list: async () => ({
    projectRoot: null,
    skills: [],
    tools: [
      { id: 'claude-code', name: 'Claude Code', blurb: 'Anthropic Claude Code' },
      { id: 'cursor', name: 'Cursor', blurb: 'Cursor IDE' },
      { id: 'codex', name: 'Codex', blurb: 'OpenAI Codex CLI' },
      { id: 'opencode', name: 'OpenCode', blurb: 'opencode.ai' },
      { id: 'kilo', name: 'Kilo Code', blurb: 'Kilo Code (VSCode)' },
      { id: 'amp', name: 'Amp', blurb: 'Sourcegraph Amp' },
      { id: 'roo', name: 'Roo Code', blurb: 'Roo Code (VSCode)' },
      { id: 'windsurf', name: 'Windsurf', blurb: 'Codeium Windsurf' },
      { id: 'gemini', name: 'Gemini CLI', blurb: 'Google Gemini CLI' },
      { id: 'goose', name: 'Goose', blurb: 'Block Goose' },
      { id: 'antigravity', name: 'Antigravity', blurb: 'Antigravity' },
      { id: 'droid', name: 'Droid', blurb: 'Factory Droid' }
    ]
  }),
  read: async () => {
    throw new Error('Browser preview: read not available')
  },
  write: async () => ({ ok: false }),
  create: async () => ({ dirName: '', skillDir: '' }),
  remove: async () => ({ ok: false }),
  bulkDelete: async () => ({ deleted: [] }),
  reveal: async () => ({ ok: false }),
  install: async () => ({ installed: [], warnings: ['Browser preview: install disabled'] }),
  exportZip: noop,
  pickProject: noop,
  clearProject: async () => ({ ok: true, root: null }),
  initScope: async () => ({ ok: false, dir: '' }),
  pickInstallSource: noop,
  getSettings: async () => ({
    projectRoot: null,
    language: 'en',
    theme: 'system',
    hiddenTools: []
  }),
  updateSettings: async (patch) => ({
    projectRoot: null,
    language: 'en',
    theme: 'system',
    hiddenTools: [],
    ...patch
  })
}

export function installBrowserStub() {
  if (typeof window === 'undefined') return
  if (!(window as any).skillset) {
    ;(window as any).skillset = stub
  }
}
