import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RoadmapView } from './RoadmapView'

describe('RoadmapView', () => {
  it('toggles a task and announces saving', async () => {
    const user = userEvent.setup()
    const toggleTask = vi.fn()

    render(
      <RoadmapView
        currentWeek={1}
        completedTaskIds={new Set()}
        toggleTask={toggleTask}
        syncState="saving"
        onRetry={vi.fn()}
      />,
    )

    await user.click(
      screen.getByRole('checkbox', { name: '安装并运行 Python' }),
    )

    expect(toggleTask).toHaveBeenCalledWith('w1-d1', true)
    expect(screen.getByText('正在保存…')).toBeInTheDocument()
  })

  it('expands the current week by default on the twelve-week rail', () => {
    render(
      <RoadmapView
        currentWeek={3}
        completedTaskIds={new Set()}
        toggleTask={vi.fn()}
        syncState="idle"
      />,
    )

    expect(
      screen.getByRole('button', { name: /第 3 周.*数据容器/ }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('button', { name: /第 1 周.*开启 Python 旅程/ }),
    ).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getAllByRole('listitem')).toHaveLength(12)
  })
})
