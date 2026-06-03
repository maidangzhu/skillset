import { useT } from '../i18n/dicts'
import { TrashIcon, XIcon, DownloadIcon } from './icons'

interface Props {
  count: number
  onDelete: () => void
  onExport: () => void
  onClearSelection: () => void
  onCancel: () => void
  busy?: boolean
}

export default function BulkBar({ count, onDelete, onExport, onClearSelection, onCancel, busy }: Props) {
  const t = useT()
  if (count === 0) {
    return (
      <div className="flex shrink-0 items-center justify-between border-t divider panel px-5 py-2 text-[12px] muted">
        <div>{t('common.select')}</div>
        <button onClick={onCancel} className="btn-ghost">
          <XIcon /> {t('common.cancel')}
        </button>
      </div>
    )
  }
  return (
    <div className="flex shrink-0 items-center justify-between border-t divider panel px-5 py-2">
      <div className="flex items-center gap-2 text-[12.5px]">
        <span className="font-medium text-ink-900 dark:text-ink-50">
          {t('bulk.title', { n: count })}
        </span>
        <button onClick={onClearSelection} className="text-accent hover:underline">
          {t('common.clear')}
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <button onClick={onExport} disabled={busy} className="btn-ghost">
          <DownloadIcon /> {t('bulk.export', { n: count })}
        </button>
        <button onClick={onDelete} disabled={busy} className="btn-danger">
          <TrashIcon /> {t('bulk.delete', { n: count })}
        </button>
        <button onClick={onCancel} className="btn-ghost">
          {t('common.cancel')}
        </button>
      </div>
    </div>
  )
}
