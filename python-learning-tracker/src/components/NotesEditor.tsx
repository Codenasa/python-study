import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react'
import type { SyncState } from '../app/useLearningData'
import type { WeeklyNote } from '../domain/types'
import { SyncStatus } from './SyncStatus'

type NotesEditorProps = {
  initialWeek: number
  notes: WeeklyNote[]
  updateNote: (weekNumber: number, content: string) => Promise<boolean>
  syncState?: SyncState
  onRetry?: () => void | Promise<void>
}

function noteMap(notes: WeeklyNote[]) {
  return new Map(notes.map((note) => [note.weekNumber, note.content]))
}

function takeChangedNote(
  drafts: Map<number, string>,
  saved: Map<number, string>,
  weekNumber: number,
) {
  const content = drafts.get(weekNumber) ?? ''
  const lastSaved = saved.get(weekNumber) ?? ''

  if (content === lastSaved) {
    return null
  }

  saved.set(weekNumber, content)
  return content
}

export function NotesEditor({
  initialWeek,
  notes,
  updateNote,
  syncState = 'idle',
  onRetry = () => undefined,
}: NotesEditorProps) {
  const draftsRef = useRef(noteMap(notes))
  const savedRef = useRef(noteMap(notes))
  const selectedWeekRef = useRef(initialWeek)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [selectedWeek, setSelectedWeek] = useState(initialWeek)
  const [draft, setDraft] = useState(
    () =>
      notes.find((note) => note.weekNumber === initialWeek)?.content ?? '',
  )

  function flushWeek(weekNumber: number) {
    const content = takeChangedNote(
      draftsRef.current,
      savedRef.current,
      weekNumber,
    )
    if (content !== null) {
      void updateNote(weekNumber, content)
    }
  }

  const flushOnExit = useEffectEvent((weekNumber: number) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    const content = takeChangedNote(
      draftsRef.current,
      savedRef.current,
      weekNumber,
    )
    if (content !== null) {
      void updateNote(weekNumber, content)
    }
  })

  useEffect(() => {
    function handlePageHide() {
      flushOnExit(selectedWeekRef.current)
    }

    window.addEventListener('pagehide', handlePageHide)
    return () => {
      window.removeEventListener('pagehide', handlePageHide)
      flushOnExit(selectedWeekRef.current)
    }
  }, [])

  function scheduleSave(weekNumber: number) {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null
      flushWeek(weekNumber)
    }, 500)
  }

  function selectWeek(weekNumber: number) {
    if (weekNumber === selectedWeekRef.current) {
      return
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    flushWeek(selectedWeekRef.current)

    selectedWeekRef.current = weekNumber
    setSelectedWeek(weekNumber)
    setDraft(draftsRef.current.get(weekNumber) ?? '')
  }

  function updateDraft(content: string) {
    setDraft(content)
    draftsRef.current.set(selectedWeekRef.current, content)
    scheduleSave(selectedWeekRef.current)
  }

  return (
    <div className="notes-editor">
      <div className="notes-editor__sync">
        <SyncStatus state={syncState} onRetry={onRetry} />
      </div>

      <div
        className="notes-editor__tabs"
        role="tablist"
        aria-label="学习周次"
      >
        {Array.from({ length: 12 }, (_, index) => index + 1).map(
          (weekNumber) => (
            <button
              key={weekNumber}
              type="button"
              role="tab"
              aria-selected={selectedWeek === weekNumber}
              onClick={() => selectWeek(weekNumber)}
            >
              第 {weekNumber} 周
            </button>
          ),
        )}
      </div>

      <section className="notes-editor__workspace">
        <label htmlFor={`weekly-note-${selectedWeek}`}>
          第 {selectedWeek} 周学习笔记
        </label>
        <textarea
          id={`weekly-note-${selectedWeek}`}
          value={draft}
          rows={16}
          placeholder="记录本周理解的新概念、遇到的问题和下一步练习。"
          onChange={(event) => updateDraft(event.target.value)}
        />
        <p className="notes-editor__count" aria-live="polite">
          {draft.length} 字
        </p>
      </section>
    </div>
  )
}
