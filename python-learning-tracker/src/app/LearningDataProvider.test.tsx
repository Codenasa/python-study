import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  LearningDataProvider,
  useLearningDataContext,
} from './LearningDataProvider'

const providerMocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useLearningData: vi.fn(),
}))

vi.mock('./AuthProvider', () => ({
  useAuth: providerMocks.useAuth,
}))

vi.mock('./useLearningData', () => ({
  useLearningData: providerMocks.useLearningData,
}))

function DataProbe() {
  const { error, loading, profile } = useLearningDataContext()

  return (
    <p>
      {loading ? 'loading' : 'ready'}|{error ?? 'no-error'}|
      {profile?.learningStartedOn ?? 'no-profile'}
    </p>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  providerMocks.useAuth.mockReturnValue({
    session: { user: { id: 'user-1' } },
  })
  providerMocks.useLearningData.mockReturnValue({
    loading: false,
    error: null,
    profile: {
      displayName: '小派',
      learningStartedOn: '2026-07-01',
    },
    tasks: [],
    projects: [],
    notes: [],
    syncState: 'idle',
    toggleTask: vi.fn(),
    updateProject: vi.fn(),
    updateNote: vi.fn(),
    updateLearningStart: vi.fn(),
    retryPending: vi.fn(),
  })
})

describe('LearningDataProvider', () => {
  it('loads learning data once for the authenticated user and exposes it', () => {
    render(
      <LearningDataProvider>
        <DataProbe />
      </LearningDataProvider>,
    )

    expect(providerMocks.useLearningData).toHaveBeenCalledOnce()
    expect(providerMocks.useLearningData).toHaveBeenCalledWith({
      userId: 'user-1',
    })
    expect(screen.getByText('ready|no-error|2026-07-01')).toBeInTheDocument()
  })

  it('keeps loading and error states visible to consumers', () => {
    providerMocks.useLearningData.mockReturnValue({
      ...providerMocks.useLearningData(),
      loading: true,
      error: '学习数据加载失败',
      profile: null,
    })

    render(
      <LearningDataProvider>
        <DataProbe />
      </LearningDataProvider>,
    )

    expect(
      screen.getByText('loading|学习数据加载失败|no-profile'),
    ).toBeInTheDocument()
  })
})
