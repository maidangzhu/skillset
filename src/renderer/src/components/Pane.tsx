import { useMemo, type RefObject, type LegacyRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import matter from 'gray-matter'

import type { SkillContent, ToolId, Scope } from '../../../preload/index'
import { useT } from '../i18n/dicts'
import { FolderIcon, SparkIcon } from './icons'

interface Props {
  skill: SkillContent | null
  draft: string
  setDraft: (v: string) => void
  mode: 'edit' | 'preview'
  setMode: (m: 'edit' | 'preview') => void
  dirty: boolean
  saving: boolean
  onSave: () => void
  onReveal: () => void
  onPickProject: () => void
  textareaRef: LegacyRef<HTMLTextAreaElement>
  hasProjectRoot: boolean
  tools: { id: ToolId; name: string }[]
}

export default function Pane(props: Props) {
  const t = useT()
  const {
    skill,
    draft,
    setDraft,
    mode,
    setMode,
    dirty,
    saving,
    onSave,
    onReveal,
    onPickProject,
    textareaRef,
    hasProjectRoot,
    tools
  } = props

  const frontmatter = useMemo(() => {
    if (!draft) return { data: {} as Record<string, any>, body: '' }
    const parsed = matter(draft)
    return { data: parsed.data, body: parsed.content }
  }, [draft])

  if (!skill) {
    return (
      <main className="flex h-full min-w-0 flex-1 items-center justify-center bg-ink-50 dark:bg-ink-950">
        <EmptyState
          hasProjectRoot={hasProjectRoot}
          onPickProject={onPickProject}
          tools={tools}
        />
      </main>
    )
  }

  const toolName = tools.find((tl) => tl.id === skill.toolId)?.name || skill.toolId

  return (
    <main className="flex h-full min-w-0 flex-1 flex-col bg-ink-50 dark:bg-ink-950">
      <Header
        skill={skill}
        toolName={toolName}
        mode={mode}
        setMode={setMode}
        dirty={dirty}
        saving={saving}
        onSave={onSave}
        onReveal={onReveal}
        frontmatter={frontmatter.data}
      />
      <div className="min-h-0 flex-1 overflow-hidden">
        {mode === 'edit' ? (
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            spellCheck={false}
            className="editor-textarea h-full w-full resize-none px-8 py-6 outline-none"
          />
        ) : (
          <div className="h-full overflow-y-auto bg-white dark:bg-ink-900 px-8 py-6">
            <div className="mx-auto max-w-[760px]">
              <FrontmatterCard data={frontmatter.data} />
              {frontmatter.body.trim() ? (
                <article className="md">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[[rehypeHighlight, { ignoreMissing: true }]]}
                  >
                    {frontmatter.body}
                  </ReactMarkdown>
                </article>
              ) : (
                <div className="py-12 text-center muted">{t('pane.previewEmpty')}</div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

function Header({
  skill,
  toolName,
  mode,
  setMode,
  dirty,
  saving,
  onSave,
  onReveal,
  frontmatter
}: {
  skill: SkillContent
  toolName: string
  mode: 'edit' | 'preview'
  setMode: (m: 'edit' | 'preview') => void
  dirty: boolean
  saving: boolean
  onSave: () => void
  onReveal: () => void
  frontmatter: Record<string, any>
}) {
  const t = useT()
  return (
    <div className="drag-region flex h-12 shrink-0 items-center justify-between border-b divider panel px-5">
      <div className="flex min-w-0 items-center gap-2 text-[12px]">
        <span className="chip">{toolName}</span>
        <span className="chip">{skill.scope === 'global' ? t('scope.global') : t('scope.project')}</span>
        <span className="text-ink-400">/</span>
        <span className="truncate font-mono text-[12px] text-ink-700 dark:text-ink-300">
          {skill.dirName}
        </span>
        {frontmatter?.version ? (
          <span className="chip">v{String(frontmatter.version)}</span>
        ) : null}
        {dirty && (
          <span className="ml-1 inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            {t('pane.unsaved')}
          </span>
        )}
      </div>
      <div className="no-drag flex items-center gap-1">
        <div className="mr-2 flex items-center rounded-md border divider bg-ink-50 dark:bg-ink-900/60 p-0.5">
          <ModeButton active={mode === 'edit'} onClick={() => setMode('edit')}>
            {t('pane.tabs.edit')}
          </ModeButton>
          <ModeButton active={mode === 'preview'} onClick={() => setMode('preview')}>
            {t('pane.tabs.preview')}
          </ModeButton>
        </div>
        <button onClick={onReveal} className="btn-ghost" title={t('common.reveal')}>
          <FolderIcon />
        </button>
        <button
          onClick={onSave}
          disabled={!dirty || saving}
          className={`btn ${dirty ? 'btn-primary' : 'btn-ghost opacity-60'}`}
        >
          {saving ? t('pane.saving') : t('common.save')}
          <span className="ml-1 hidden rounded bg-white/10 px-1 font-mono text-[10px] text-ink-400 md:inline dark:bg-black/20">
            ⌘S
          </span>
        </button>
      </div>
    </div>
  )
}

function ModeButton({
  active,
  onClick,
  children
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-[5px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
        active
          ? 'bg-white text-ink-900 shadow-soft dark:bg-ink-800 dark:text-ink-50'
          : 'text-ink-500 hover:text-ink-700 dark:text-ink-400 dark:hover:text-ink-200'
      }`}
    >
      {children}
    </button>
  )
}

function FrontmatterCard({ data }: { data: Record<string, any> }) {
  const t = useT()
  if (!data || Object.keys(data).length === 0) return null
  const name = (data.name as string) || ''
  const description = (data.description as string) || ''
  const version = data.version as string | undefined
  return (
    <div className="mb-6 rounded-lg border divider bg-ink-50/60 dark:bg-ink-900/40 p-4">
      {name && (
        <div className="mb-1 flex items-baseline gap-2">
          <h1 className="text-[20px] font-semibold tracking-tight text-ink-900 dark:text-ink-50">
            {name}
          </h1>
          {version && <span className="text-[12px] muted">v{version}</span>}
        </div>
      )}
      {description && (
        <p className="text-[13.5px] leading-relaxed text-ink-700 dark:text-ink-300">{description}</p>
      )}
    </div>
  )
}

function EmptyState({
  hasProjectRoot,
  onPickProject,
  tools
}: {
  hasProjectRoot: boolean
  onPickProject: () => void
  tools: { id: ToolId; name: string }[]
}) {
  const t = useT()
  return (
    <div className="max-w-[460px] px-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-soft dark:bg-ink-900 dark:shadow-none dark:border dark:border-ink-800">
        <SparkIcon className="text-accent" />
      </div>
      <h2 className="mb-1 text-[16px] font-semibold tracking-tight text-ink-900 dark:text-ink-50">
        {hasProjectRoot ? t('pane.empty.title') : t('pane.noProject.title')}
      </h2>
      <p className="mb-5 text-[13px] leading-relaxed muted">
        {hasProjectRoot ? t('pane.empty.body') : t('pane.noProject.body')}
      </p>
      <div className="flex flex-col items-center gap-2">
        {!hasProjectRoot && (
          <button onClick={onPickProject} className="btn-primary px-3">
            <FolderIcon />
            {t('sidebar.setProject')}
          </button>
        )}
        <div className="mt-1 flex flex-wrap justify-center gap-1">
          {tools.map((tool) => (
            <span key={tool.id} className="chip">
              {tool.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
