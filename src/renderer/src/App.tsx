import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import matter from 'gray-matter'

import { SettingsProvider, useSettings, useThemeEffect } from './settings'
import { useT } from './i18n/dicts'
import type { InstallResult, SkillContent, SkillMeta, ToolId, Scope } from '../../preload/index'

import Sidebar from './components/Sidebar'
import Pane from './components/Pane'
import TopBar from './components/TopBar'
import InstallSheet from './components/InstallSheet'
import CreateSkillModal from './components/CreateSkillModal'
import BulkBar from './components/BulkBar'

interface ToolInfo {
  id: ToolId
  name: string
  blurb: string
}

type Mode = 'edit' | 'preview'

function AppInner() {
  const t = useT()
  const { settings } = useSettings()
  useThemeEffect()

  const [projectRoot, setProjectRoot] = useState<string | null>(null)
  const [tools, setTools] = useState<ToolInfo[]>([])
  const [skills, setSkills] = useState<SkillMeta[]>([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<{ toolId: ToolId; scope: Scope; dirName: string } | null>(null)
  const [skill, setSkill] = useState<SkillContent | null>(null)
  const [draft, setDraft] = useState<string>('')
  const [mode, setMode] = useState<Mode>('edit')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectMode, setSelectMode] = useState(false)
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [installOpen, setInstallOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const showToast = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text })
    setTimeout(() => setToast(null), 1800)
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const res = await window.skillset.list()
      setProjectRoot(res.projectRoot)
      setTools(res.tools)
      setSkills(res.skills)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Re-list whenever the project root changes
  useEffect(() => {
    if (settings.projectRoot !== undefined) {
      // initial load handled above
    }
  }, [settings.projectRoot])

  const dirty = skill ? draft !== skill.raw : false

  const openSkill = useCallback(
    async (toolId: ToolId, scope: Scope, dirName: string) => {
      if (dirty && !confirm(t('confirm.discard'))) return
      try {
        const res = await window.skillset.read(toolId, scope, dirName)
        setSelected({ toolId, scope, dirName })
        setSkill(res)
        setDraft(res.raw)
        setMode('edit')
        setSelectMode(false)
        setSelectedItems(new Set())
      } catch (e: any) {
        showToast('err', e?.message || 'Read failed')
      }
    },
    [dirty, t, showToast]
  )

  const save = useCallback(async () => {
    if (!skill || !dirty) return
    setSaving(true)
    try {
      await window.skillset.write(skill.toolId, skill.scope, skill.dirName, draft)
      setSkill({ ...skill, raw: draft, content: extractBody(draft), data: matter(draft).data })
      showToast('ok', t('toast.saved'))
    } catch (e: any) {
      showToast('err', e?.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }, [skill, dirty, draft, showToast, t])

  const create = useCallback(
    async (toolId: ToolId, scope: Scope, name: string) => {
      try {
        const res = await window.skillset.create(toolId, scope, name)
        await refresh()
        await openSkill(toolId, scope, res.dirName)
        showToast('ok', t('toast.created'))
      } catch (e: any) {
        showToast('err', e?.message || 'Create failed')
      }
    },
    [refresh, openSkill, showToast, t]
  )

  const removeOne = useCallback(
    async (toolId: ToolId, scope: Scope, dirName: string) => {
      if (!confirm(t('confirm.delete', { name: dirName }))) return
      try {
        await window.skillset.remove(toolId, scope, dirName)
        if (selected?.toolId === toolId && selected?.scope === scope && selected?.dirName === dirName) {
          setSelected(null)
          setSkill(null)
          setDraft('')
        }
        await refresh()
        showToast('ok', t('toast.deleted'))
      } catch (e: any) {
        showToast('err', e?.message || 'Delete failed')
      }
    },
    [selected, refresh, showToast, t]
  )

  const initScope = useCallback(
    async (toolId: ToolId, scope: Scope) => {
      try {
        await window.skillset.initScope(toolId, scope)
        await refresh()
      } catch (e: any) {
        showToast('err', e?.message || 'Init failed')
      }
    },
    [refresh, showToast]
  )

  const pickProject = useCallback(async () => {
    const res = await window.skillset.pickProject()
    if (res.ok) {
      setProjectRoot(res.root)
      await refresh()
    }
  }, [refresh])

  const clearProject = useCallback(async () => {
    const res = await window.skillset.clearProject()
    setProjectRoot(res.root)
    setSelected(null)
    setSkill(null)
    setDraft('')
    await refresh()
  }, [refresh])

  const reveal = useCallback(async (skillDir: string) => {
    await window.skillset.reveal(skillDir)
  }, [])

  const install = useCallback(
    async (
      source: { kind: 'git' | 'zip' | 'folder'; ref: string },
      targets: { toolId: ToolId; scope: Scope }[]
    ) => {
      try {
        setBusy(true)
        const res: InstallResult = await window.skillset.install(source, targets)
        await refresh()
        const okCount = res.installed.length
        const skipCount = res.warnings.length
        if (skipCount > 0) {
          showToast('ok', t('install.partial', { ok: okCount, skip: skipCount }))
        } else {
          showToast('ok', t('install.success', { n: okCount }))
        }
      } catch (e: any) {
        showToast('err', e?.message || 'Install failed')
      } finally {
        setBusy(false)
      }
    },
    [refresh, showToast, t]
  )

  const toggleSelectItem = useCallback((key: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const clearSelection = useCallback(() => setSelectedItems(new Set()), [])

  const cancelSelectMode = useCallback(() => {
    setSelectMode(false)
    clearSelection()
  }, [clearSelection])

  const bulkDelete = useCallback(async () => {
    const items = Array.from(selectedItems).map((k) => {
      const [toolId, scope, dirName] = k.split('/') as [ToolId, Scope, string]
      return { toolId, scope, dirName }
    })
    if (items.length === 0) return
    if (!confirm(t('confirm.bulkDelete', { n: items.length }))) return
    try {
      setBusy(true)
      await window.skillset.bulkDelete(items)
      if (selected && items.some((i) => i.toolId === selected.toolId && i.scope === selected.scope && i.dirName === selected.dirName)) {
        setSelected(null)
        setSkill(null)
        setDraft('')
      }
      await refresh()
      clearSelection()
      showToast('ok', t('toast.deleted'))
    } catch (e: any) {
      showToast('err', e?.message || 'Delete failed')
    } finally {
      setBusy(false)
    }
  }, [selectedItems, selected, refresh, clearSelection, showToast, t])

  const bulkExport = useCallback(async () => {
    const items = Array.from(selectedItems).map((k) => {
      const [toolId, scope, dirName] = k.split('/') as [ToolId, Scope, string]
      const meta = skills.find((s) => s.toolId === toolId && s.scope === scope && s.dirName === dirName)
      return { toolId, scope, dirName, path: meta?.path || '' }
    }).filter((i) => i.path)
    if (items.length === 0) return
    try {
      setBusy(true)
      const res = await window.skillset.exportZip(items)
      if (res.ok) showToast('ok', t('toast.exported'))
    } catch (e: any) {
      showToast('err', e?.message || 'Export failed')
    } finally {
      setBusy(false)
    }
  }, [selectedItems, skills, showToast, t])

  // Cmd/Ctrl+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey
      if (meta && e.key.toLowerCase() === 's') {
        e.preventDefault()
        save()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [save])

  const toolById = useMemo(() => {
    const m: Record<string, ToolInfo> = {}
    for (const tool of tools) m[tool.id] = tool
    return m
  }, [tools])

  return (
    <div className="flex h-full w-full flex-col bg-ink-50 dark:bg-ink-950">
      <TopBar
        projectRoot={projectRoot}
        onPickProject={pickProject}
        onClearProject={clearProject}
        selectMode={selectMode}
        onToggleSelectMode={() => (selectMode ? cancelSelectMode() : setSelectMode(true))}
        onInstall={() => setInstallOpen(true)}
        onCreate={() => setCreateOpen(true)}
        onRefresh={refresh}
      />
      <div className="flex min-h-0 flex-1">
        <Sidebar
          projectRoot={projectRoot}
          tools={tools}
          skills={skills}
          search={search}
          onSearch={setSearch}
          selected={selected}
          onSelect={openSkill}
          onCreate={(toolId, scope) => setCreateOpen(true)}
          onInitScope={initScope}
          selectMode={selectMode}
          selectedItems={selectedItems}
          onToggleItem={toggleSelectItem}
          loading={loading}
        />
        <Pane
          skill={skill}
          draft={draft}
          setDraft={setDraft}
          mode={mode}
          setMode={setMode}
          dirty={dirty}
          saving={saving}
          onSave={save}
          onReveal={() => skill && reveal(skill.skillDir)}
          onPickProject={pickProject}
          textareaRef={textareaRef}
          hasProjectRoot={!!projectRoot}
          tools={tools}
        />
      </div>
      {selectMode && (
        <BulkBar
          count={selectedItems.size}
          onDelete={bulkDelete}
          onExport={bulkExport}
          onClearSelection={clearSelection}
          onCancel={cancelSelectMode}
          busy={busy}
        />
      )}
      <InstallSheet
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        tools={tools}
        hasProjectRoot={!!projectRoot}
        onPickProject={pickProject}
        onInstall={install}
      />
      <CreateSkillModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        tools={tools}
        hasProjectRoot={!!projectRoot}
        onCreate={create}
      />
      {toast && (
        <div
          className={`pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-md px-3 py-1.5 text-[12.5px] font-medium text-white shadow-panel ${
            toast.kind === 'ok'
              ? 'bg-ink-900 dark:bg-ink-100 dark:text-ink-900'
              : 'bg-rose-600'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  )
}

function extractBody(raw: string): string {
  if (!raw.startsWith('---')) return raw
  const end = raw.indexOf('\n---', 3)
  if (end === -1) return raw
  const after = raw.indexOf('\n', end + 4)
  return after === -1 ? '' : raw.slice(after + 1).replace(/^\n+/, '')
}

export default function App() {
  return (
    <SettingsProvider>
      <AppInner />
    </SettingsProvider>
  )
}
