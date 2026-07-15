import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { DashboardPage } from './DashboardPage'

const dashboardMocks = vi.hoisted(() => ({
  useLearningDataContext: vi.fn(),
}))

vi.mock('../app/LearningDataProvider', () => ({
  useLearningDataContext: dashboardMocks.useLearningDataContext,
}))

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 6, 15, 12))
  dashboardMocks.useLearningDataContext.mockReturnValue({
    loading: false,
    error: null,
    profile: {
      displayName: '小派',
      learningStartedOn: '2026-07-09',
    },
    tasks: [
      {
        taskId: 'w1-d1',
        completed: true,
        completedAt: '2026-07-09T08:00:00.000Z',
        updatedAt: '2026-07-09T08:00:00.000Z',
      },
    ],
    projects: [
      {
        projectId: 'syntax-basics',
        status: 'completed',
        note: '',
        updatedAt: '2026-07-10T08:00:00.000Z',
      },
    ],
    notes: [
      {
        weekNumber: 2,
        content: '循环需要继续练习。',
        updatedAt: '2026-07-14T08:00:00.000Z',
      },
    ],
    syncState: 'idle',
    toggleTask: vi.fn(),
    updateProject: vi.fn(),
    updateNote: vi.fn(),
    updateLearningStart: vi.fn(),
    retryPending: vi.fn(),
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('DashboardPage', () => {
  it('summarizes all 72 tasks and shows a review-day empty state', () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: '学习总览' }),
    ).toBeInTheDocument()
    expect(screen.getByText('已完成 1 / 72 项')).toBeInTheDocument()
    expect(
      screen.getByRole('progressbar', { name: '总学习进度 1%' }),
    ).toBeInTheDocument()
    expect(screen.getByText('今天是复盘日')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /第 2 周笔记/ }),
    ).toHaveAttribute('href', '/notes?week=2')
  })
})
