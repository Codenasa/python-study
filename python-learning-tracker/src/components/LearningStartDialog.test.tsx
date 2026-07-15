import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { LearningStartDialog } from './LearningStartDialog'

describe('LearningStartDialog', () => {
  it('rejects an empty date and saves a valid date', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(true)

    render(
      <LearningStartDialog
        open
        initialDate=""
        onClose={vi.fn()}
        onSave={onSave}
      />,
    )

    await user.click(screen.getByRole('button', { name: '保存起始日' }))

    expect(screen.getByRole('alert')).toHaveTextContent('请输入有效日期')
    expect(onSave).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('学习起始日'), '2026-07-01')
    await user.click(screen.getByRole('button', { name: '保存起始日' }))

    expect(onSave).toHaveBeenCalledWith('2026-07-01')
  })

  it('stays open and shows an error when saving returns false', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onSave = vi.fn().mockResolvedValue(false)

    render(
      <LearningStartDialog
        open
        initialDate="2026-07-01"
        onClose={onClose}
        onSave={onSave}
      />,
    )

    await user.click(screen.getByRole('button', { name: '保存起始日' }))

    expect(onSave).toHaveBeenCalledWith('2026-07-01')
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      '起始日保存失败，请稍后重试。',
    )
  })

  it('traps focus, closes with Escape, and restores the trigger', async () => {
    const user = userEvent.setup()

    function DialogHarness() {
      const [open, setOpen] = useState(false)

      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            打开设置
          </button>
          {open ? (
            <LearningStartDialog
              open
              initialDate="2026-07-01"
              onClose={() => setOpen(false)}
              onSave={vi.fn().mockResolvedValue(true)}
            />
          ) : null}
          <a href="#outside">弹窗外链接</a>
        </>
      )
    }

    render(<DialogHarness />)

    const trigger = screen.getByRole('button', { name: '打开设置' })
    await user.click(trigger)

    const dateInput = screen.getByLabelText('学习起始日')
    const saveButton = screen.getByRole('button', { name: '保存起始日' })

    expect(dateInput).toHaveFocus()

    await user.tab({ shift: true })
    expect(saveButton).toHaveFocus()

    await user.tab()
    expect(dateInput).toHaveFocus()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
