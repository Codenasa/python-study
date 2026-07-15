import { describe, expect, it } from 'vitest'
import protectedRouteSource from './app/ProtectedRoute.tsx?raw'
import authSource from './pages/AuthPage.tsx?raw'
import globalSource from './styles/global.css?raw'
import learningSource from './styles/learning.css?raw'
import mainSource from './main.tsx?raw'
import tokensSource from './styles/tokens.css?raw'

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function rulesFor(source: string, selector: string) {
  const pattern = new RegExp(
    `${escapeRegExp(selector)}\\s*\\{([^{}]*)\\}`,
    'g',
  )

  return [...source.matchAll(pattern)].map((match) => match[1])
}

function declaration(rule: string, property: string) {
  return rule.match(
    new RegExp(`${escapeRegExp(property)}\\s*:\\s*([^;]+)`),
  )?.[1].trim()
}

function hexToken(source: string, token: string) {
  return source.match(
    new RegExp(`${escapeRegExp(token)}\\s*:\\s*(#[\\da-f]{6})`, 'i'),
  )?.[1]
}

function relativeLuminance(hex: string) {
  const channels = hex
    .slice(1)
    .match(/../g)!
    .map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4,
    )

  return (
    0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
  )
}

function contrastRatio(first: string, second: string) {
  const luminances = [relativeLuminance(first), relativeLuminance(second)]
  const [lighter, darker] = luminances.sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

describe('workbook visual system', () => {
  it('loads only the intended typeface subsets and four visual layers', () => {
    expect(mainSource).not.toContain(
      "import '@fontsource-variable/noto-sans-sc/index.css'",
    )
    expect(mainSource).not.toContain(
      "import '@fontsource/zcool-xiaowei/chinese-simplified.css'",
    )
    expect(mainSource).not.toContain(
      "import '@fontsource/zcool-xiaowei/latin.css'",
    )
    expect(mainSource).not.toContain(
      "import '@fontsource/zcool-xiaowei/index.css'",
    )
    expect(mainSource).toContain(
      "import './styles/tokens.css'",
    )
    expect(mainSource).toContain("import './styles/global.css'")
    expect(mainSource).toContain("import './styles/auth.css'")
    expect(mainSource).toContain("import './styles/learning.css'")
    expect(tokensSource).toContain(
      '@fontsource-variable/noto-sans-sc/files/noto-sans-sc-latin-wght-normal.woff2',
    )
    expect(tokensSource).not.toContain(
      '@fontsource/zcool-xiaowei/files/zcool-xiaowei-chinese-simplified-400-normal.woff2',
    )
    expect(tokensSource).toContain(
      '@fontsource/zcool-xiaowei/files/zcool-xiaowei-latin-400-normal.woff2',
    )
    expect(tokensSource).not.toContain('.woff"')
    expect(tokensSource).toContain(
      '--font-body: "Noto Sans SC Variable", "PingFang SC", "Microsoft YaHei", sans-serif;',
    )
    expect(tokensSource).toContain(
      '--font-display: "ZCOOL XiaoWei", "Songti SC", "STSong", SimSun, serif;',
    )
    expect(
      tokensSource.match(/noto-sans-sc-[^/)"']+\.woff2/g),
    ).toEqual(['noto-sans-sc-latin-wght-normal.woff2'])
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

  it('limits motion to page reveals, checkbox stamps, and roadmap expansion', () => {
    const styleSource = [authSource, globalSource, learningSource].join('\n')
    const keyframes = [
      ...styleSource.matchAll(/@keyframes\s+([\w-]+)/g),
    ].map((match) => match[1])

    expect(new Set(keyframes)).toEqual(
      new Set(['page-arrive', 'route-arrive', 'stamp-down']),
    )
    expect(learningSource).toContain(
      'animation: stamp-down 320ms var(--ease-stamp) both',
    )
    expect(learningSource).toContain(
      'animation: route-arrive 260ms var(--ease-out) both',
    )
    expect(learningSource).not.toContain('sync-pulse')
  })

  it('keeps fixed dialogs attached to the viewport above navigation layers', () => {
    const pageAnimation = globalSource.slice(
      globalSource.indexOf('@keyframes page-arrive'),
      globalSource.indexOf('@keyframes route-arrive'),
    )
    const learningPageRule = rulesFor(learningSource, '.learning-page')[0]
    const dialogRule = rulesFor(
      learningSource,
      '.learning-start-dialog',
    )[0]
    const sidebarRule = rulesFor(learningSource, '.app-shell__sidebar')[0]
    const mobileNavRule = rulesFor(learningSource, '.app-nav--mobile').find(
      (rule) => declaration(rule, 'z-index'),
    )

    expect(pageAnimation).toContain('opacity')
    expect(pageAnimation).not.toContain('transform')
    expect(learningPageRule).not.toMatch(/transform\s*:/)
    expect(declaration(dialogRule, 'position')).toBe('fixed')
    expect(declaration(dialogRule, 'inset')).toBe('0')
    expect(Number(declaration(dialogRule, 'z-index'))).toBeGreaterThan(
      Number(declaration(sidebarRule, 'z-index')),
    )
    expect(Number(declaration(dialogRule, 'z-index'))).toBeGreaterThan(
      Number(declaration(mobileNavRule!, 'z-index')),
    )
  })

  it('preserves a high-contrast keyboard focus ring for every control type', () => {
    const focusRule = rulesFor(
      globalSource,
      ':where(a, button, input, select, textarea):focus-visible',
    )[0]
    const focusOutline = declaration(focusRule, 'outline')!
    const focusOffset = Number.parseFloat(
      declaration(focusRule, 'outline-offset')!,
    )
    const focusColor = hexToken(tokensSource, '--color-ink-strong')!
    const paperLight = hexToken(tokensSource, '--color-paper-light')!

    expect(Number.parseFloat(focusOutline)).toBeGreaterThanOrEqual(2)
    expect(focusOutline).toContain('var(--color-ink-strong)')
    expect(focusOffset).toBeGreaterThanOrEqual(2)
    expect(contrastRatio(focusColor, paperLight)).toBeGreaterThanOrEqual(4.5)
    expect(globalSource).not.toMatch(/outline\s*:\s*(?:none|0)\b/i)
  })

  it('keeps accent and primary button text at accessible contrast', () => {
    const accent = hexToken(tokensSource, '--color-accent')!
    const paperLight = hexToken(tokensSource, '--color-paper-light')!
    const whiteInk = hexToken(tokensSource, '--color-white-ink')!

    expect(contrastRatio(accent, paperLight)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(whiteInk, accent)).toBeGreaterThanOrEqual(4.5)
    expect(learningSource).toContain(
      '.learning-start-dialog__actions button[type="submit"]:not(:disabled):hover',
    )
    expect(learningSource).toContain(
      'background: var(--color-accent-deep);',
    )
  })

  it('keeps the progress ornament inside a 320px viewport', () => {
    expect(learningSource).toContain('@media (max-width: 359px)')

    const narrowViewport = learningSource.slice(
      learningSource.indexOf('@media (max-width: 359px)'),
    )
    const progressRingRule = rulesFor(
      narrowViewport,
      '.progress-ring',
    )[0]

    expect(progressRingRule).toBeDefined()
    if (!progressRingRule) return

    expect(declaration(progressRingRule, 'width')).toBe('7rem')
    expect(declaration(progressRingRule, 'margin-right')).toBe('0.5rem')
  })
})
