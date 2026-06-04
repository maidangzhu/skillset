import { useState } from 'react'
import { useSettings } from '../settings'
import { useT } from '../i18n/dicts'
import type { Lang, Theme } from '../../../preload/index'
import {
  CheckIcon,
  DownloadIcon,
  FolderIcon,
  GlobeIcon,
  MoonIcon,
  PlusIcon,
  RefreshIcon,
  SunIcon,
  XIcon
} from './icons'

// In `hiddenInset` mode the macOS traffic lights are drawn on top of the
// web content rather than reserving their own row, so we add a left
// inset to keep the toolbar from colliding with them.
const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

interface Props {
  projectRoot: string | null
  onPickProject: () => void
  onClearProject: () => void
  selectMode: boolean
  onToggleSelectMode: () => void
  onInstall: () => void
  onCreate: () => void
  onRefresh: () => void
}

export default function TopBar(props: Props) {
  const t = useT()
  const { settings, setSettings } = useSettings()
  const [langOpen, setLangOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)

  return (
    <div
      className={`drag-region flex h-12 shrink-0 items-center justify-between border-b divider panel ${
        IS_MAC ? 'pl-[78px] pr-5' : 'px-5'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-1.5 no-drag">
          <div className="h-2 w-2 rounded-full bg-accent" />
          <span className="text-[13px] font-semibold tracking-tight text-ink-900 dark:text-ink-50">
            {t('app.name')}
          </span>
        </div>
        <div className="hidden md:block text-[11.5px] muted truncate">
          {t('app.tagline')}
        </div>
      </div>

      <div className="no-drag flex items-center gap-1.5">
        {/* Project root indicator */}
        <button
          onClick={props.onPickProject}
          className="btn-ghost max-w-[280px]"
          title={props.projectRoot || t('sidebar.setProject')}
        >
          <FolderIcon />
          <span className="truncate font-mono text-[11.5px]">
            {props.projectRoot || t('sidebar.noProject')}
          </span>
          {props.projectRoot && (
            <span
              role="button"
              onClick={(e) => {
                e.stopPropagation()
                props.onClearProject()
              }}
              className="ml-1 rounded p-0.5 hover:bg-ink-200/60 dark:hover:bg-ink-700"
              title={t('sidebar.clearProject')}
            >
              <XIcon width={11} height={11} />
            </span>
          )}
        </button>

        <div className="mx-1 h-5 w-px bg-ink-200 dark:bg-ink-800" />

        <button
          onClick={props.onRefresh}
          className="btn-ghost"
          title={t('common.refresh')}
        >
          <RefreshIcon />
          {t('common.refresh')}
        </button>
        <button onClick={props.onInstall} className="btn-ghost" title={t('common.install')}>
          <DownloadIcon />
          {t('common.install')}
        </button>
        <button onClick={props.onCreate} className="btn-ghost" title={t('common.create')}>
          <PlusIcon />
          {t('common.create')}
        </button>
        <button
          onClick={props.onToggleSelectMode}
          className={`btn ${props.selectMode ? 'bg-accent text-white' : 'btn-ghost'}`}
          title={t('common.select')}
        >
          <CheckIcon />
          {t('common.select')}
        </button>

        <div className="mx-1 h-5 w-px bg-ink-200 dark:bg-ink-800" />

        {/* Language */}
        <div className="relative">
          <button
            onClick={() => {
              setLangOpen((v) => !v)
              setThemeOpen(false)
            }}
            className="btn-ghost"
            title="Language"
          >
            <GlobeIcon />
            <span className="font-mono text-[11px]">{settings.language === 'en' ? 'EN' : '中'}</span>
          </button>
          {langOpen && (
            <Dropdown onClose={() => setLangOpen(false)}>
              <DropdownItem
                active={settings.language === 'en'}
                onClick={() => {
                  setSettings({ language: 'en' as Lang })
                  setLangOpen(false)
                }}
              >
                {t('settings.lang.en')}
              </DropdownItem>
              <DropdownItem
                active={settings.language === 'zh'}
                onClick={() => {
                  setSettings({ language: 'zh' as Lang })
                  setLangOpen(false)
                }}
              >
                {t('settings.lang.zh')}
              </DropdownItem>
            </Dropdown>
          )}
        </div>

        {/* Theme */}
        <div className="relative">
          <button
            onClick={() => {
              setThemeOpen((v) => !v)
              setLangOpen(false)
            }}
            className="btn-ghost"
            title="Theme"
          >
            {settings.theme === 'dark' ? <MoonIcon /> : <SunIcon />}
          </button>
          {themeOpen && (
            <Dropdown onClose={() => setThemeOpen(false)}>
              <DropdownItem
                active={settings.theme === 'light'}
                onClick={() => {
                  setSettings({ theme: 'light' as Theme })
                  setThemeOpen(false)
                }}
              >
                <SunIcon /> {t('settings.theme.light')}
              </DropdownItem>
              <DropdownItem
                active={settings.theme === 'dark'}
                onClick={() => {
                  setSettings({ theme: 'dark' as Theme })
                  setThemeOpen(false)
                }}
              >
                <MoonIcon /> {t('settings.theme.dark')}
              </DropdownItem>
              <DropdownItem
                active={settings.theme === 'system'}
                onClick={() => {
                  setSettings({ theme: 'system' as Theme })
                  setThemeOpen(false)
                }}
              >
                {t('settings.theme.system')}
              </DropdownItem>
            </Dropdown>
          )}
        </div>
      </div>
    </div>
  )
}

function Dropdown({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <>
      <div className="fixed inset-0 z-20" onClick={onClose} />
      <div className="absolute right-0 top-full z-30 mt-1 min-w-[140px] overflow-hidden rounded-md border divider panel shadow-panel">
        {children}
      </div>
    </>
  )
}

function DropdownItem({
  active,
  onClick,
  children
}: {
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[12.5px] hover:bg-ink-100 dark:hover:bg-ink-800 ${
        active ? 'text-accent' : 'text-ink-700 dark:text-ink-200'
      }`}
    >
      {children}
    </button>
  )
}
