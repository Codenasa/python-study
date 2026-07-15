import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SyncStatus } from './SyncStatus'

describe('SyncStatus', () => {
  it('does not render an idle status', () => {
    const { container } = render(
      <SyncStatus state="idle" onRetry={vi.fn()} />,
    )

    expect(container).toBeEmptyDOMElement()
  })

  it.each([
    ['saving', '正在保存…'],
    ['saved', '已同步'],
  ] as const)('announces the %s state in a live region', (state, message) => {
    render(<SyncStatus state={state} onRetry={vi.fn()} />)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(message)
    expect(status).toHaveAttribute('aria-live', 'polite')
  })

  it('renders an accessible retry button for an error', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<SyncStatus state="error" onRetry={onRetry} />)

    await user.click(
      screen.getByRole('button', { name: '保存失败，点击重试' }),
    )

    expect(onRetry).toHaveBeenCalledOnce()
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'assertive')
  })
})
