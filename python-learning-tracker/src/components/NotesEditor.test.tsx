import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NotesEditor } from './NotesEditor'

function setupTimedUser() {
  vi.useFakeTimers()
  vi.stubGlobal('jest', {
    advanceTimersByTime: vi.advanceTimersByTime,
  })
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('NotesEditor', () => {
  it('autosaves the selected week after 500 milliseconds', async () => {
    const user = setupTimedUser()
    const updateNote = vi.fn()

    render(
      <NotesEditor
        initialWeek={1}
        notes={[]}
        updateNote={updateNote}
        syncState="idle"
        onRetry={vi.fn()}
      />,
    )

    await user.type(
      screen.getByLabelText('第 1 周学习笔记'),
      '今天理解了变量。',
    )
    await vi.advanceTimersByTimeAsync(600)

    expect(updateNote).toHaveBeenCalledWith(1, '今天理解了变量。')
  })

  it('flushes a changed note before switching weeks', async () => {
    const user = setupTimedUser()
    const updateNote = vi.fn()

    render(
      <NotesEditor
        initialWeek={1}
        notes={[]}
        updateNote={updateNote}
        syncState="idle"
        onRetry={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('第 1 周学习笔记'), '先保存第一周')
    await user.click(screen.getByRole('tab', { name: '第 2 周' }))

    expect(updateNote).toHaveBeenCalledWith(1, '先保存第一周')
    expect(screen.getByLabelText('第 2 周学习笔记')).toBeInTheDocument()
  })

  it('flushes a changed note on unmount', async () => {
    const user = setupTimedUser()
    const updateNote = vi.fn()
    const view = render(
      <NotesEditor
        initialWeek={1}
        notes={[]}
        updateNote={updateNote}
        syncState="idle"
        onRetry={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('第 1 周学习笔记'), '离开前保存')
    view.unmount()

    expect(updateNote).toHaveBeenCalledWith(1, '离开前保存')
  })

  it('flushes the latest draft on pagehide without repeating on unmount', async () => {
    const user = setupTimedUser()
    const updateNote = vi.fn()
    const view = render(
      <NotesEditor
        initialWeek={1}
        notes={[]}
        updateNote={updateNote}
        syncState="idle"
        onRetry={vi.fn()}
      />,
    )

    await user.type(
      screen.getByLabelText('第 1 周学习笔记'),
      '页面离开前保存最新内容',
    )
    window.dispatchEvent(new PageTransitionEvent('pagehide'))

    expect(updateNote).toHaveBeenCalledTimes(1)
    expect(updateNote).toHaveBeenCalledWith(1, '页面离开前保存最新内容')

    view.unmount()

    expect(updateNote).toHaveBeenCalledTimes(1)
  })

  it('does not save unchanged initial content', async () => {
    vi.useFakeTimers()
    const updateNote = vi.fn()

    render(
      <NotesEditor
        initialWeek={1}
        notes={[
          {
            weekNumber: 1,
            content: '已经同步的内容',
            updatedAt: '2026-07-15T08:00:00.000Z',
          },
        ]}
        updateNote={updateNote}
      />,
    )

    await vi.advanceTimersByTimeAsync(600)

    expect(updateNote).not.toHaveBeenCalled()
    expect(screen.getByLabelText('第 1 周学习笔记')).toHaveValue(
      '已经同步的内容',
    )
  })
})
