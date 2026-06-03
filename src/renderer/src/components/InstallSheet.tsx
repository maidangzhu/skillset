import { useState } from 'react'
import { useT } from '../i18n/dicts'
import { XIcon } from './icons'
import type { ToolId, Scope } from '../../../preload/index'

type SourceKind = 'git' | 'folder' | 'zip'

interface ToolInfo {
  id: ToolId
  name: string
  blurb: string
}

interface Props {
  open: boolean
  onClose: () => void
  tools: ToolInfo[]
  hasProjectRoot: boolean
  onPickProject: () => void
  onInstall: (source: { kind: SourceKind; ref: string }, targets: { toolId: ToolId; scope: Scope }[]) => Promise<void>
}

export default function InstallSheet({
  open,
  onClose,
  tools,
  hasProjectRoot,
  onPickProject,
  onInstall
}: Props) {
  const t = useT()
  const [tab, setTab] = useState<SourceKind>('git')
  const [gitUrl, setGitUrl] = useState('')
  const [localPath, setLocalPath] = useState('')
  const [zipPath, setZipPath] = useState('')
  const [targets, setTargets] = useState<Set<string>>(new Set())
  const [installing, setInstalling] = useState(false)

  if (!open) return null

  const source =
    tab === 'git'
      ? { kind: 'git' as const, ref: gitUrl.trim() }
      : tab === 'folder'
        ? { kind: 'folder' as const, ref: localPath }
        : { kind: 'zip' as const, ref: zipPath }

  const canSubmit = !!source.ref && targets.size > 0 && !installing

  const pickTarget = (toolId: ToolId, scope: Scope) => {
    const key = `${toolId}:${scope}`
    setTargets((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const submit = async () => {
    if (!canSubmit) return
    setInstalling(true)
    try {
      await onInstall(
        source,
        Array.from(targets).map((k) => {
          const [toolId, scope] = k.split(':') as [ToolId, Scope]
          return { toolId, scope }
        })
      )
      onClose()
    } finally {
      setInstalling(false)
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink-900/30 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-[480px] flex-col border-l divider panel shadow-panel">
        <div className="drag-region flex h-12 items-center justify-between border-b divider pl-5 pr-3">
          <h2 className="text-[14px] font-semibold text-ink-900 dark:text-ink-50">
            {t('install.title')}
          </h2>
          <button onClick={onClose} className="btn-ghost no-drag" title={t('common.close')}>
            <XIcon />
          </button>
        </div>

        <div className="flex shrink-0 border-b divider px-3">
          {(['git', 'folder', 'zip'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`relative px-3 py-2 text-[12.5px] font-medium transition-colors ${
                tab === k
                  ? 'text-ink-900 dark:text-ink-50'
                  : 'text-ink-500 hover:text-ink-700 dark:text-ink-400 dark:hover:text-ink-200'
              }`}
            >
              {k === 'git'
                ? t('install.tab.git')
                : k === 'folder'
                  ? t('install.tab.local')
                  : t('install.tab.zip')}
              {tab === k && (
                <span className="absolute inset-x-3 -bottom-px h-px bg-accent" />
              )}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'git' && (
            <div>
              <label className="mb-1.5 block text-[11.5px] font-medium text-ink-700 dark:text-ink-300">
                {t('install.tab.git')}
              </label>
              <input
                autoFocus
                value={gitUrl}
                onChange={(e) => setGitUrl(e.target.value)}
                placeholder={t('install.git.placeholder')}
                className="input font-mono"
              />
            </div>
          )}

          {tab === 'folder' && (
            <div>
              <label className="mb-1.5 block text-[11.5px] font-medium text-ink-700 dark:text-ink-300">
                {t('install.tab.local')}
              </label>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={localPath}
                  placeholder="/path/to/skill"
                  className="input flex-1 font-mono"
                />
                <button
                  onClick={async () => {
                    const res = await window.skillset.pickInstallSource('folder')
                    if (res.ok) setLocalPath(res.path)
                  }}
                  className="btn-ghost"
                >
                  {t('common.browse')}
                </button>
              </div>
            </div>
          )}

          {tab === 'zip' && (
            <div>
              <label className="mb-1.5 block text-[11.5px] font-medium text-ink-700 dark:text-ink-300">
                {t('install.tab.zip')}
              </label>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={zipPath}
                  placeholder="skill.zip"
                  className="input flex-1 font-mono"
                />
                <button
                  onClick={async () => {
                    const res = await window.skillset.pickInstallSource('zip')
                    if (res.ok) setZipPath(res.path)
                  }}
                  className="btn-ghost"
                >
                  {t('common.browse')}
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[11.5px] font-medium text-ink-700 dark:text-ink-300">
                {t('install.targets')}
              </label>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setTargets(new Set(tools.flatMap((tt) => [`${tt.id}:global`])))}
                  className="text-[10.5px] text-accent hover:underline"
                >
                  {t('scope.global')} × {tools.length}
                </button>
                {hasProjectRoot && (
                  <button
                    onClick={() => setTargets(new Set(tools.flatMap((tt) => [`${tt.id}:project`])))}
                    className="text-[10.5px] text-accent hover:underline"
                  >
                    {t('scope.project')} × {tools.length}
                  </button>
                )}
              </div>
            </div>
            <div className="rounded-md border divider overflow-hidden">
              {tools.map((tool) => (
                <div
                  key={tool.id}
                  className="flex items-center justify-between border-b divider px-2.5 py-1.5 last:border-b-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium text-ink-900 dark:text-ink-100">
                      {tool.name}
                    </div>
                    <div className="truncate text-[10.5px] muted">{tool.blurb}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <TargetToggle
                      active={targets.has(`${tool.id}:global`)}
                      onClick={() => pickTarget(tool.id, 'global')}
                      label={t('scope.global')}
                    />
                    <TargetToggle
                      active={targets.has(`${tool.id}:project`)}
                      onClick={() => pickTarget(tool.id, 'project')}
                      label={t('scope.project')}
                      disabled={!hasProjectRoot}
                    />
                  </div>
                </div>
              ))}
            </div>
            {!hasProjectRoot && (
              <button
                onClick={onPickProject}
                className="mt-1.5 text-[11px] text-accent hover:underline"
              >
                {t('install.needProject')}
              </button>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1.5 border-t divider px-4 py-3">
          <button onClick={onClose} className="btn-ghost">
            {t('common.cancel')}
          </button>
          <button onClick={submit} disabled={!canSubmit} className="btn-primary">
            {installing ? t('common.installing') : t('install.submit')}
          </button>
        </div>
      </div>
    </div>
  )
}

function TargetToggle({
  active,
  onClick,
  label,
  disabled
}: {
  active: boolean
  onClick: () => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md border px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-wide transition-colors ${
        active
          ? 'border-accent bg-accent text-white'
          : disabled
            ? 'border-ink-200 dark:border-ink-800 text-ink-300 dark:text-ink-600 cursor-not-allowed'
            : 'border-ink-200 dark:border-ink-700 text-ink-500 hover:border-ink-300 dark:hover:border-ink-600'
      }`}
    >
      {label}
    </button>
  )
}
