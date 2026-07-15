import { act, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

describe('main entry point', () => {
  it('mounts the app into the root element', async () => {
    const root = document.createElement('div')
    root.id = 'root'
    document.body.appendChild(root)

    try {
      vi.resetModules()

      await act(async () => {
        await import('./main')
      })

      expect(screen.getByText('PyPath')).toBeInTheDocument()
    } finally {
      root.remove()
    }
  })
})
