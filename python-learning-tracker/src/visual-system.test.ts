import { describe, expect, it } from 'vitest'
import protectedRouteSource from './app/ProtectedRoute.tsx?raw'
import authSource from './pages/AuthPage.tsx?raw'
import globalSource from './styles/global.css?raw'
import learningSource from './styles/learning.css?raw'
import mainSource from './main.tsx?raw'

describe('workbook visual system', () => {
  it('loads both typefaces and the four visual layers from the main entry point', () => {
    expect(mainSource).toContain(
      "import '@fontsource-variable/noto-sans-sc/index.css'",
    )
    expect(mainSource).toContain(
      "import '@fontsource/zcool-xiaowei/index.css'",
    )
    expect(mainSource).toContain("import './styles/tokens.css'")
    expect(mainSource).toContain("import './styles/global.css'")
    expect(mainSource).toContain("import './styles/auth.css'")
    expect(mainSource).toContain("import './styles/learning.css'")
  })

  it('keeps auth and loading presentation in class-based styles', () => {
    expect(authSource).not.toMatch(/<style>|authPageStyles/)
    expect(protectedRouteSource).not.toContain('style=')
    expect(protectedRouteSource).toContain(
      'page-state page-state--loading',
    )
  })

  it('defines the paper system, responsive bottom navigation, and motion fallback', () => {
    expect(globalSource).toContain('var(--color-paper)')
    expect(globalSource).toContain(
      '@media (prefers-reduced-motion: reduce)',
    )
    expect(learningSource).toContain('.app-nav--mobile')
    expect(learningSource).toContain('min-width: 44px')
    expect(learningSource).toContain('grid-template-columns: minmax(0, 1fr) minmax(18rem, 0.72fr)')
    expect(learningSource).toContain('conic-gradient')
  })
})
