import { useMemo, useState } from 'react'
import type { SkillMeta, ToolId, Scope } from '../../../preload/index'
import { useT } from '../i18n/dicts'
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, PlusIcon, TrashIcon } from './icons'

interface ToolInfo {
  id: ToolId
  name: string
  blurb: string
}

interface Props {
  projectRoot: string | null
  tools: ToolInfo[]
  skills: SkillMeta[]
  search: string
  onSearch: (v: string) => void
  selected: { toolId: ToolId; scope: Scope; dirName: string } | null
  onSelect: (toolId: ToolId, scope: Scope, dirName: string) => void
  onCreate: (toolId: ToolId, scope: Scope) => void
  onInitScope: (toolId: ToolId, scope: Scope) => void
  selectMode: boolean
  selectedItems: Set<string>
  onToggleItem: (key: string) => void
  loading: boolean
}

const TOOL_DIRS: Record<ToolId, { global: string; project: string }> = {
  'claude-code': { global: '.claude', project: '.claude' },
  cursor: { global: '.cursor', project: '.cursor' },
  codex: { global: '.codex', project: '.codex' },
  opencode: { global: '~/.config/opencode', project: '.opencode' },
  kilo: { global: '.kilocode', project: '.kilocode' },
  amp: { global: '~/.config/amp', project: '.amp' },
  roo: { global: '.roo', project: '.roo' },
  windsurf: { global: '.windsurf', project: '.windsurf' },
  gemini: { global: '.gemini', project: '.gemini' },
  goose: { global: '~/.config/goose', project: '.goose' },
  antigravity: { global: '.antigravity', project: '.antigravity' },
  droid: { global: '.droid', project: '.droid' }
}

export default function Sidebar(props: Props) {
  const {
    projectRoot,
    tools,
    skills,
    search,
    onSearch,
    selected,
    onSelect,
    onCreate,
    onInitScope,
    selectMode,
    selectedItems,
    onToggleItem,
    loading
  } = props

  const t = useT()
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    // Default-expand the first tool
    return new Set([`global:${tools[0]?.id || ''}`])
  })

  const toggleExpanded = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const q = search.trim().toLowerCase()
  const filter = (s: SkillMeta) =>
    !q ||
    s.name.toLowerCase().includes(q) ||
    s.description.toLowerCase().includes(q) ||
    s.dirName.toLowerCase().includes(q)

  const grouped = useMemo(() => {
    const m: Record<string, { global: SkillMeta[]; project: SkillMeta[] }> = {}
    for (const tool of tools) m[tool.id] = { global: [], project: [] }
    for (const s of skills) {
      if (!filter(s)) continue
      const bucket = m[s.toolId]
      if (bucket) bucket[s.scope].push(s)
    }
    return m
  }, [tools, skills, q])

  const totalCount = useMemo(() => {
    let n = 0
    for (const id in grouped) n += grouped[id].global.length + grouped[id].project.length
    return n
  }, [grouped])

  return (
    <aside className="flex h-full w-[320px] shrink-0 flex-col border-r divider panel">
      <div className="px-3 pb-2 pt-2">
        <div className="relative">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </span>
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t('common.search')}
            className="input pl-8"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-3">
        {/* Project section — only when a project root is set */}
        {projectRoot && (
          <Section
            title={t('scope.project')}
            subtitle={projectRoot}
            count={sumCounts(grouped, 'project')}
            defaultOpen
          >
            {tools.map((tool) => {
              const list = grouped[tool.id]?.project || []
              const key = `project:${tool.id}`
              return (
                <ToolGroup
                  key={key}
                  tool={tool}
                  scope="project"
                  skills={list}
                  expanded={expanded.has(key)}
                  onToggle={() => toggleExpanded(key)}
                  selected={selected}
                  onSelect={onSelect}
                  onCreate={() => onCreate(tool.id, 'project')}
                  onInit={() => onInitScope(tool.id, 'project')}
                  selectMode={selectMode}
                  selectedItems={selectedItems}
                  onToggleItem={onToggleItem}
                  dir={TOOL_DIRS[tool.id].project}
                  showPath
                />
              )
            })}
          </Section>
        )}

        {/* Global section — always shown */}
        <Section
          title={t('scope.global')}
          subtitle={t('sidebar.hiddenWhenUnset') ? undefined : undefined}
          count={sumCounts(grouped, 'global')}
          defaultOpen
        >
          {tools.map((tool) => {
            const list = grouped[tool.id]?.global || []
            const key = `global:${tool.id}`
            return (
              <ToolGroup
                key={key}
                tool={tool}
                scope="global"
                skills={list}
                expanded={expanded.has(key)}
                onToggle={() => toggleExpanded(key)}
                selected={selected}
                onSelect={onSelect}
                onCreate={() => onCreate(tool.id, 'global')}
                onInit={() => onInitScope(tool.id, 'global')}
                selectMode={selectMode}
                selectedItems={selectedItems}
                onToggleItem={onToggleItem}
                dir={TOOL_DIRS[tool.id].global}
                showPath
              />
            )
          })}
        </Section>

        {!loading && totalCount === 0 && q && (
          <div className="px-4 py-6 text-center text-[12px] muted">
            {t('sidebar.searchEmpty', { q })}
          </div>
        )}

        {!projectRoot && !loading && (
          <div className="mx-3 mt-2 rounded-md border divider bg-ink-50 dark:bg-ink-900/40 p-3 text-[11.5px] muted">
            {t('sidebar.hiddenWhenUnset')}
          </div>
        )}
      </div>
    </aside>
  )
}

function sumCounts(grouped: Record<string, { global: SkillMeta[]; project: SkillMeta[] }>, scope: Scope) {
  let n = 0
  for (const id in grouped) n += grouped[id][scope].length
  return n
}

function Section({
  title,
  subtitle,
  count,
  defaultOpen,
  children
}: {
  title: string
  subtitle?: string
  count: number
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(!!defaultOpen)
  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-1.5 text-left"
      >
        <div className="flex items-baseline gap-1.5">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider muted">
            {title}
          </span>
          {subtitle && (
            <span className="truncate font-mono text-[10.5px] text-ink-400 dark:text-ink-500 max-w-[180px]">
              {subtitle}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-ink-400">
          <span className="text-[10.5px]">{count}</span>
          {open ? <ChevronDownIcon width={12} height={12} /> : <ChevronRightIcon width={12} height={12} />}
        </div>
      </button>
      {open && <div className="px-2">{children}</div>}
    </div>
  )
}

function ToolGroup({
  tool,
  scope,
  skills,
  expanded,
  onToggle,
  selected,
  onSelect,
  onCreate,
  onInit,
  selectMode,
  selectedItems,
  onToggleItem,
  dir,
  showPath
}: {
  tool: ToolInfo
  scope: Scope
  skills: SkillMeta[]
  expanded: boolean
  onToggle: () => void
  selected: { toolId: ToolId; scope: Scope; dirName: string } | null
  onSelect: (toolId: ToolId, scope: Scope, dirName: string) => void
  onCreate: () => void
  onInit: () => void
  selectMode: boolean
  selectedItems: Set<string>
  onToggleItem: (key: string) => void
  dir: string
  showPath?: boolean
}) {
  const t = useT()
  return (
    <div className="mb-0.5">
      <div
        className="group flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-ink-100 dark:hover:bg-ink-800/60"
      >
        <button
          onClick={onToggle}
          className="flex flex-1 items-center gap-1 text-left"
        >
          {expanded ? (
            <ChevronDownIcon width={11} height={11} className="text-ink-400" />
          ) : (
            <ChevronRightIcon width={11} height={11} className="text-ink-400" />
          )}
          <span className="text-[12.5px] font-medium text-ink-800 dark:text-ink-200">
            {tool.name}
          </span>
          <span className="text-[10.5px] text-ink-400 ml-1">
            {skills.length === 0 ? t('sidebar.toolZero') : t('sidebar.toolCount', { n: skills.length })}
          </span>
        </button>
        <button
          onClick={onCreate}
          className="rounded p-0.5 text-ink-400 opacity-0 hover:bg-ink-200 hover:text-ink-700 group-hover:opacity-100 dark:hover:bg-ink-700"
          title={t('common.create')}
        >
          <PlusIcon width={11} height={11} />
        </button>
      </div>
      {expanded && (
        <div className="ml-3 mt-0.5 space-y-0.5 border-l divider pl-2">
          {showPath && (
            <div className="truncate px-2 py-0.5 font-mono text-[10px] text-ink-400 dark:text-ink-500">
              {dir}/skills
            </div>
          )}
          {skills.length === 0 ? (
            <div className="px-2 py-2 text-[11px] muted">
              <button onClick={onInit} className="text-accent hover:underline">
                {t('sidebar.initialize')}
              </button>
            </div>
          ) : (
            skills.map((s) => (
              <SkillRow
                key={`${s.toolId}/${s.scope}/${s.dirName}`}
                skill={s}
                active={selected?.toolId === s.toolId && selected?.scope === s.scope && selected?.dirName === s.dirName}
                onClick={() => onSelect(s.toolId, s.scope, s.dirName)}
                selectMode={selectMode}
                selected={selectedItems.has(`${s.toolId}/${s.scope}/${s.dirName}`)}
                onToggle={() => onToggleItem(`${s.toolId}/${s.scope}/${s.dirName}`)}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}

function SkillRow({
  skill,
  active,
  onClick,
  selectMode,
  selected,
  onToggle
}: {
  skill: SkillMeta
  active: boolean
  onClick: () => void
  selectMode: boolean
  selected: boolean
  onToggle: () => void
}) {
  return (
    <div
      onClick={selectMode ? onToggle : onClick}
      className={`group flex cursor-pointer items-start gap-1.5 rounded-md px-1.5 py-1 transition-colors ${
        active && !selectMode ? 'bg-ink-900 text-white dark:bg-ink-100 dark:text-ink-900' : 'hover:bg-ink-100 dark:hover:bg-ink-800/60'
      }`}
    >
      {selectMode && (
        <div
          className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
            selected
              ? 'border-accent bg-accent text-white'
              : 'border-ink-300 dark:border-ink-600'
          }`}
        >
          {selected && <CheckIcon width={9} height={9} />}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div
          className={`truncate text-[12px] font-medium ${
            active && !selectMode ? '' : 'text-ink-900 dark:text-ink-200'
          }`}
        >
          {skill.name}
        </div>
        {skill.description && (
          <div
            className={`mt-0.5 line-clamp-2 text-[10.5px] leading-snug ${
              active && !selectMode ? 'text-ink-300 dark:text-ink-500' : 'muted'
            }`}
          >
            {skill.description}
          </div>
        )}
      </div>
    </div>
  )
}
