// Tiny i18n: keep a flat key/value dict per language. The renderer reads
// the active language from settings and resolves strings via the `useT`
// hook below. We intentionally avoid i18next — this app has a few
// hundred strings at most.
import { useCallback } from 'react'
import { useSettings } from '../settings'

export type Lang = 'en' | 'zh'

type Dict = Record<string, string>

const en: Dict = {
  'app.name': 'Skillset',
  'app.tagline': 'Manage local skills across coding agents',

  'common.cancel': 'Cancel',
  'common.create': 'Create',
  'common.save': 'Save',
  'common.delete': 'Delete',
  'common.confirm': 'Confirm',
  'common.close': 'Close',
  'common.search': 'Search skills…',
  'common.install': 'Install',
  'common.export': 'Export',
  'common.reveal': 'Reveal in Finder',
  'common.refresh': 'Refresh',
  'common.select': 'Select',
  'common.selected': 'selected',
  'common.selectAll': 'Select all',
  'common.clear': 'Clear',
  'common.browse': 'Browse',
  'common.installing': 'Installing…',
  'common.exporting': 'Exporting…',

  'scope.global': 'Global',
  'scope.project': 'Project',
  'scope.globalSubdir': '~/.{dir}/skills',
  'scope.projectSubdir': '<project>/{dir}/skills',

  'sidebar.noProject': 'No project root',
  'sidebar.setProject': 'Choose project root',
  'sidebar.clearProject': 'Clear project root',
  'sidebar.projectEmpty': 'No skills in this project',
  'sidebar.globalEmpty': 'No global skills',
  'sidebar.uninitialized': 'No {dir} folder yet',
  'sidebar.initialize': 'Initialize folder',
  'sidebar.hiddenWhenUnset': 'Project skills appear once you set a project root',
  'sidebar.searchEmpty': 'No skills match "{q}"',
  'sidebar.toolCount': '{n} skills',
  'sidebar.toolZero': '0 skills',

  'pane.empty.title': 'Pick a skill to start',
  'pane.empty.body':
    'Skills are listed per agent in the sidebar. Global skills are always shown; project skills appear once you set a project root.',
  'pane.noProject.title': 'No project root set',
  'pane.noProject.body':
    'Project-level skills are not visible until you choose a project root. Global skills above are still available.',
  'pane.untitled': 'Untitled',
  'pane.tabs.edit': 'Edit',
  'pane.tabs.preview': 'Preview',
  'pane.unsaved': 'unsaved',
  'pane.saving': 'Saving…',
  'pane.previewEmpty': 'No content yet.',

  'install.title': 'Install skill',
  'install.tab.git': 'Git URL',
  'install.tab.local': 'Local folder',
  'install.tab.zip': 'Zip archive',
  'install.git.placeholder': 'https://github.com/owner/repo.git',
  'install.local.pick': 'Choose folder',
  'install.zip.pick': 'Choose .zip / .skill',
  'install.targets': 'Install to',
  'install.submit': 'Install',
  'install.needProject': 'Set a project root first to install to a project scope.',
  'install.success': 'Installed {n} skill(s)',
  'install.partial': 'Installed {ok}, skipped {skip}',

  'create.title': 'New skill',
  'create.scope': 'Scope',
  'create.tool': 'Agent',
  'create.name.placeholder': 'skill-name',
  'create.name.hint':
    'Lowercase letters, digits, "-", and "_" only. Used as the folder name.',

  'settings.theme.light': 'Light',
  'settings.theme.dark': 'Dark',
  'settings.theme.system': 'System',
  'settings.lang.en': 'English',
  'settings.lang.zh': '中文',

  'bulk.title': '{n} selected',
  'bulk.delete': 'Delete {n}',
  'bulk.export': 'Export {n}',

  'confirm.delete': 'Delete skill "{name}"? This cannot be undone.',
  'confirm.discard': 'You have unsaved changes. Discard them?',
  'confirm.bulkDelete': 'Delete {n} skills? This cannot be undone.',

  'toast.saved': 'Saved',
  'toast.deleted': 'Deleted',
  'toast.created': 'Created',
  'toast.cleared': 'Cleared',
  'toast.exported': 'Exported'
}

const zh: Dict = {
  'app.name': 'Skillset',
  'app.tagline': '管理各编码 Agent 的本地 Skills',

  'common.cancel': '取消',
  'common.create': '创建',
  'common.save': '保存',
  'common.delete': '删除',
  'common.confirm': '确认',
  'common.close': '关闭',
  'common.search': '搜索 skills…',
  'common.install': '安装',
  'common.export': '导出',
  'common.reveal': '在访达中显示',
  'common.refresh': '刷新',
  'common.select': '选择',
  'common.selected': '已选',
  'common.selectAll': '全选',
  'common.clear': '清空',
  'common.browse': '浏览',
  'common.installing': '安装中…',
  'common.exporting': '导出中…',

  'scope.global': '全局',
  'scope.project': '项目',
  'scope.globalSubdir': '~/.{dir}/skills',
  'scope.projectSubdir': '<项目>/{dir}/skills',

  'sidebar.noProject': '未设置项目根目录',
  'sidebar.setProject': '选择项目根目录',
  'sidebar.clearProject': '清除项目根目录',
  'sidebar.projectEmpty': '项目下没有 skill',
  'sidebar.globalEmpty': '全局没有 skill',
  'sidebar.uninitialized': '还没有 {dir} 目录',
  'sidebar.initialize': '初始化目录',
  'sidebar.hiddenWhenUnset': '设置项目根目录后才会显示项目级 skills',
  'sidebar.searchEmpty': '没有匹配 "{q}" 的 skill',
  'sidebar.toolCount': '{n} 个 skill',
  'sidebar.toolZero': '0 个 skill',

  'pane.empty.title': '选一个 skill 开始',
  'pane.empty.body':
    '左侧按 Agent 列出 skills。全局 skills 始终显示；设置项目根目录后会出现项目级 skills。',
  'pane.noProject.title': '未设置项目根目录',
  'pane.noProject.body': '未设置项目根目录前,无法看到项目级 skills。上面的全局 skills 仍然可用。',
  'pane.untitled': '未命名',
  'pane.tabs.edit': '编辑',
  'pane.tabs.preview': '预览',
  'pane.unsaved': '未保存',
  'pane.saving': '保存中…',
  'pane.previewEmpty': '还没有内容。',

  'install.title': '安装 skill',
  'install.tab.git': 'Git 地址',
  'install.tab.local': '本地文件夹',
  'install.tab.zip': 'Zip 压缩包',
  'install.git.placeholder': 'https://github.com/owner/repo.git',
  'install.local.pick': '选择文件夹',
  'install.zip.pick': '选择 .zip / .skill',
  'install.targets': '安装到',
  'install.submit': '安装',
  'install.needProject': '请先设置项目根目录,才能安装到项目级。',
  'install.success': '已安装 {n} 个 skill',
  'install.partial': '已安装 {ok},跳过 {skip}',

  'create.title': '新建 skill',
  'create.scope': '范围',
  'create.tool': 'Agent',
  'create.name.placeholder': 'skill-name',
  'create.name.hint': '只能包含小写字母、数字、"-"、"_",将作为文件夹名。',

  'settings.theme.light': '浅色',
  'settings.theme.dark': '深色',
  'settings.theme.system': '跟随系统',
  'settings.lang.en': 'English',
  'settings.lang.zh': '中文',

  'bulk.title': '已选 {n} 项',
  'bulk.delete': '删除 {n} 项',
  'bulk.export': '导出 {n} 项',

  'confirm.delete': '删除 skill "{name}"?此操作无法撤销。',
  'confirm.discard': '有未保存的修改,要丢弃吗?',
  'confirm.bulkDelete': '删除 {n} 个 skill?此操作无法撤销。',

  'toast.saved': '已保存',
  'toast.deleted': '已删除',
  'toast.created': '已创建',
  'toast.cleared': '已清除',
  'toast.exported': '已导出'
}

const DICTS: Record<Lang, Dict> = { en, zh }

export function format(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let s = DICTS[lang]?.[key] ?? DICTS.en[key] ?? key
  if (vars) {
    for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]))
  }
  return s
}

export function useT() {
  const { settings } = useSettings()
  return useCallback(
    (key: string, vars?: Record<string, string | number>) => format(settings.language, key, vars),
    [settings.language]
  )
}
