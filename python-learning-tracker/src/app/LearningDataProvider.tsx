import {
  createContext,
  useContext,
  type ReactNode,
} from 'react'
import type { LearningRepository } from '../lib/learningRepository'
import { useAuth } from './AuthProvider'
import { useLearningData } from './useLearningData'

export type LearningDataContextValue = ReturnType<typeof useLearningData>

type LearningDataProviderProps = {
  children: ReactNode
  repository?: LearningRepository
}

const LearningDataContext = createContext<
  LearningDataContextValue | undefined
>(undefined)

export function LearningDataProvider({
  children,
  repository,
}: LearningDataProviderProps) {
  const { session } = useAuth()
  const userId = session?.user.id ?? null
  const learningData = useLearningData(
    repository ? { userId, repository } : { userId },
  )

  return (
    <LearningDataContext.Provider value={learningData}>
      {children}
    </LearningDataContext.Provider>
  )
}

// The provider and its required hook intentionally share this module.
// eslint-disable-next-line react-refresh/only-export-components
export function useLearningDataContext() {
  const context = useContext(LearningDataContext)

  if (!context) {
    throw new Error(
      'useLearningDataContext must be used within LearningDataProvider',
    )
  }

  return context
}
