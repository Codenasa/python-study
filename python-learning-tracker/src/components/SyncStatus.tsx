import type { SyncState } from '../app/useLearningData'

type SyncStatusProps = {
  state: SyncState
  onRetry: () => void | Promise<void>
}

export function SyncStatus({ state, onRetry }: SyncStatusProps) {
  if (state === 'idle') {
    return null
  }

  if (state === 'error') {
    return (
      <div
        className="sync-status sync-status--error"
        role="status"
        aria-live="assertive"
        aria-atomic="true"
      >
        <button type="button" onClick={() => void onRetry()}>
          保存失败，点击重试
        </button>
      </div>
    )
  }

  return (
    <div
      className={`sync-status sync-status--${state}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {state === 'saving' ? '正在保存…' : '已同步'}
    </div>
  )
}
