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
      <div role="status" aria-live="assertive">
        <button type="button" onClick={() => void onRetry()}>
          保存失败，点击重试
        </button>
      </div>
    )
  }

  return (
    <div role="status" aria-live="polite">
      {state === 'saving' ? '正在保存…' : '已同步'}
    </div>
  )
}
