import { expect, test } from '@playwright/test'

const userId = '11111111-1111-4111-8111-111111111111'

const demoUser = {
  id: userId,
  aud: 'authenticated',
  role: 'authenticated',
  email: 'learner@example.com',
  email_confirmed_at: '2026-07-15T00:00:00.000Z',
  confirmed_at: '2026-07-15T00:00:00.000Z',
  last_sign_in_at: '2026-07-15T00:00:00.000Z',
  phone: '',
  app_metadata: {
    provider: 'email',
    providers: ['email'],
  },
  user_metadata: {
    display_name: '小林',
  },
  identities: [],
  created_at: '2026-07-15T00:00:00.000Z',
  updated_at: '2026-07-15T00:00:00.000Z',
}

const demoSession = {
  access_token: 'demo-access-token',
  refresh_token: 'demo-refresh-token',
  expires_in: 315_360_000,
  expires_at: 4_102_444_800,
  token_type: 'bearer',
  user: demoUser,
}

test.use({
  viewport: {
    width: 320,
    height: 700,
  },
})

test('keeps the protected dashboard inside a 320px viewport', async ({
  page,
}) => {
  await page.route('https://demo.supabase.co/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname
    let response: object | object[] = []

    if (pathname.includes('/auth/v1/user')) {
      response = demoUser
    } else if (pathname.includes('/auth/v1/token')) {
      response = demoSession
    } else if (pathname.includes('/rest/v1/profiles')) {
      response = {
        display_name: '小林',
        learning_started_on: '2026-07-01',
      }
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: {
        'content-range': '0-0/1',
      },
      body: JSON.stringify(response),
    })
  })

  await page.goto('/auth')
  await page.evaluate((session) => {
    localStorage.setItem('sb-demo-auth-token', JSON.stringify(session))
  }, demoSession)
  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: '学习总览', level: 1 }),
  ).toBeVisible()
  await expect(
    page.getByRole('progressbar', { name: /总学习进度/ }),
  ).toBeVisible()

  await expect
    .poll(() =>
      page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      })),
    )
    .toEqual({
      clientWidth: 320,
      scrollWidth: 320,
    })
})
