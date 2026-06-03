import { useState } from 'react'
import { useT } from '../i18n/dicts'
import { XIcon } from './icons'
import type { ToolId, Scope } from '../../../preload/index'

interface ToolInfo {
  id: ToolId
  name: string
  blurb: string
}

interface Props {
  open: boolean
  onClose: () => void
  onCreate: (toolId: ToolId, scope: Scope, name: string) => void
  tools: ToolInfo[]
  hasProjectRoot: boolean
}

export default function CreateSkillModal({ open, onClose, onCreate, tools, hasProjectRoot }: Props) {
  const t = useT()
  const [toolId, setToolId] = useState<ToolId>(tools[0]?.id || 'claude-code')
  const [scope, setScope] = useState<Scope>('global')
  const [name, setName] = useState('')

  if (!open) return null

  const valid = /^[a-z0-9-_]+$/.test(name.trim()) && name.trim().length > 0

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink-900/30 backdrop-blur-sm">
      <div className="w-[420px] rounded-lg border divider panel p-5 shadow-panel">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-ink-900 dark:text-ink-50">
            {t('create.title')}
          </h2>
          <button onClick={onClose} className="btn-ghost">
            <XIcon />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-ink-700 dark:text-ink-300">
              {t('create.tool')}
            </label>
            <div className="grid max-h-[140px] grid-cols-2 gap-1 overflow-y-auto rounded-md border divider p-1">
              {tools.map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => setToolId(tool.id)}
                  className={`rounded px-2 py-1 text-left text-[12px] ${
                    toolId === tool.id
                      ? 'bg-ink-900 text-white dark:bg-ink-100 dark:text-ink-900'
                      : 'text-ink-700 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800/60'
                  }`}
                >
                  {tool.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-ink-700 dark:text-ink-300">
              {t('create.scope')}
            </label>
            <div className="flex gap-1">
              <ScopeButton
                active={scope === 'global'}
                onClick={() => setScope('global')}
                label={t('scope.global')}
              />
              <ScopeButton
                active={scope === 'project'}
                onClick={() => setScope('project')}
                label={t('scope.project')}
                disabled={!hasProjectRoot}
              />
            </div>
            {!hasProjectRoot && scope === 'project' && (
              <div className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
                {t('install.needProject')}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-ink-700 dark:text-ink-300">
              {t('create.name.placeholder')}
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value.toLowerCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && valid) {
                  onCreate(toolId, scope, name.trim())
                  onClose()
                }
                if (e.key === 'Escape') onClose()
              }}
              placeholder={t('create.name.placeholder')}
              className="input font-mono"
            />
            <div className="mt-1 text-[10.5px] muted">{t('create.name.hint')}</div>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-1.5">
          <button onClick={onClose} className="btn-ghost">
            {t('common.cancel')}
          </button>
          <button
            onClick={() => {
              if (!valid) return
              onCreate(toolId, scope, name.trim())
              onClose()
            }}
            disabled={!valid || (scope === 'project' && !hasProjectRoot)}
            className="btn-primary"
          >
            {t('common.create')}
          </button>
        </div>
      </div>
    </div>
  )
}

function ScopeButton({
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
      className={`flex-1 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
        active
          ? 'border-ink-900 bg-ink-900 text-white dark:border-ink-100 dark:bg-ink-100 dark:text-ink-900'
          : disabled
            ? 'border-ink-200 dark:border-ink-800 text-ink-300 dark:text-ink-600 cursor-not-allowed'
            : 'border-ink-200 dark:border-ink-700 text-ink-600 dark:text-ink-300 hover:border-ink-300 dark:hover:border-ink-600'
      }`}
    >
      {label}
    </button>
  )
}
