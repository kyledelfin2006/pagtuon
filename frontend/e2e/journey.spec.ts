import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

/** Presses Tab until the wanted element has focus, as someone without a mouse would. */
async function tabTo(page: Page, role: Parameters<Page['getByRole']>[0], name: string | RegExp) {
  // The first one, because the landing page repeats its main link at the end.
  const target = page.getByRole(role, { name }).first()
  await expect(target).toBeVisible()
  for (let i = 0; i < 40; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`Tab never reached ${role} ${name}`)
}

async function press(page: Page, role: 'button' | 'link', name: string | RegExp) {
  await tabTo(page, role, name)
  await page.keyboard.press('Enter')
}

/** Tab enters a radio group at its first option. The arrow keys move from there. */
async function pick(page: Page, first: string | RegExp, stepsDown: number) {
  await tabTo(page, 'radio', first)
  await page.keyboard.press('Space')
  for (let i = 0; i < stepsDown; i++) await page.keyboard.press('ArrowDown')
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((violation) => `${violation.id}: ${violation.nodes[0]?.html}`)).toEqual([])
}

/** The REST APIs part of the lessons page. Other modules may have the same number of lessons. */
const restApis = (page: Page) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: 'REST APIs', exact: true }) })

async function register(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Train for the job, not just the exam.' })).toBeVisible()
  await expectAccessible(page)
  await press(page, 'link', 'Start learning')
  await expect(page).toHaveURL(/\/register$/)
  await expectAccessible(page)
  await tabTo(page, 'textbox', 'Name')
  await page.keyboard.type('<script>alert(1)</script>')
  await page.keyboard.press('Tab')
  await page.keyboard.type(`e2e-${crypto.randomUUID()}@example.com`)
  await page.keyboard.press('Tab')
  await page.keyboard.type('correct horse')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Welcome aboard, <script>alert(1)</script>' })).toBeVisible()
}

test('a new user finishes scenario 001 with the keyboard, three hints and 50 XP', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    // The first visit is signed out, so its 401 responses are expected.
    if (message.type() === 'error' && !message.text().includes('401')) problems.push(message.text())
  })
  page.on('dialog', (dialog) => problems.push(`dialog: ${dialog.message()}`))

  await register(page)
  await expectAccessible(page)
  await press(page, 'link', /Something went wrong/)

  await expect(page.getByRole('log', { name: 'Messages in Something went wrong' })).toContainText(
    'Check the logs before you touch anything.',
  )
  await press(page, 'button', 'How this works')
  await expect(page.getByRole('dialog', { name: 'How this works' })).toBeVisible()
  await expectAccessible(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'How this works' })).toBeFocused()
  await expectAccessible(page)

  await pick(page, 'The server is down', 0)
  await press(page, 'button', 'Submit answer')
  await expect(page.getByText('The server received the request and replied.')).toBeVisible()
  await pick(page, 'The server is down', 1)
  await press(page, 'button', 'Submit answer')
  await page.getByRole('button', { name: 'Continue' }).waitFor()
  await page.keyboard.press('Enter') // Continue has focus already.

  await expect(page.getByRole('heading', { name: 'HTTP status codes' })).toBeVisible()
  await expectAccessible(page)
  const questions = page.getByRole('region', { name: 'Your task' }).getByRole('group')
  await questions.nth(0).getByRole('radio', { name: '2xx' }).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await press(page, 'button', 'Check answers')
  await page.getByRole('button', { name: 'Continue' }).waitFor()
  await expectAccessible(page)
  await page.keyboard.press('Enter')

  await pick(page, 'Line 1: try {', 3)
  await expectAccessible(page)
  await press(page, 'button', 'Submit answer')
  await page.getByRole('button', { name: 'Continue' }).waitFor()
  await page.keyboard.press('Enter')

  await expect(page.getByText('What should the API return for a low balance?')).toBeVisible()
  for (const cost of [10, 15, 25]) {
    await press(page, 'button', new RegExp(`Ask Kuya Migs for a hint Costs ${cost} XP`))
  }
  await expect(page.getByRole('log', { name: 'Messages in Kuya Migs' })).toContainText('Which status fits?')
  await expect(page.getByRole('button', { name: /for a hint/ })).toHaveCount(0)
  await expectAccessible(page)

  await pick(page, '200 with an error message', 1)
  await press(page, 'button', 'Submit answer')
  await page.getByRole('button', { name: 'Continue' }).waitFor()
  await page.keyboard.press('Enter')
  await pick(page, 'InsufficientBalanceException in PaymentService, line 42', 2)
  await press(page, 'button', 'Submit answer')
  await page.getByRole('button', { name: 'Continue' }).waitFor()
  await page.keyboard.press('Enter')
  await pick(page, 'Return 422, as for a low balance', 2)
  await press(page, 'button', 'Submit answer')
  await page.getByRole('button', { name: 'Continue' }).waitFor()
  await page.keyboard.press('Enter')
  await pick(page, '500, because the payment failed', 1)
  await press(page, 'button', 'Submit answer')

  await expect(page.getByRole('heading', { name: 'Scenario complete. You earned 50 XP.' })).toBeVisible()
  await expectAccessible(page)
  await press(page, 'link', 'See your progress')
  await expect(page.getByText('Can return useful API errors')).toBeVisible()
  await expect(page.getByText('250 XP to level 2')).toBeVisible()
  await expectAccessible(page)

  await press(page, 'link', 'Your profile')
  await expect(page.getByText('250 XP to level 2')).toBeVisible()
  await expectAccessible(page)

  await press(page, 'button', 'Log out')
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/progress')
  await expect(page).toHaveURL(/\/login$/)

  expect(problems).toEqual([])
})

test('the policy header is set and stops injected scripts', async ({ page }) => {
  const response = await page.goto('/login')
  const policy = response!.headers()['content-security-policy']!
  expect(policy).toContain("script-src 'self'")
  expect(policy).not.toContain('unsafe')

  const ran = await page.evaluate(async () => {
    const script = document.createElement('script')
    script.textContent = 'window.injected = true'
    document.body.append(script)
    return 'injected' in window
  })
  expect(ran).toBe(false)
})

test('the scenario fits a phone in one column', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await register(page)
  await expect(page.getByRole('link', { name: /^Start/ })).toBeInViewport({ ratio: 1 })
  await expectAccessible(page)
  await press(page, 'link', /Something went wrong/)

  const fits = async () => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
    await expectAccessible(page)
  }
  const question = page.getByText('What is the actual problem?')

  // The story comes first, with the way to the task in sight.
  await expect(page.getByRole('log')).toBeVisible()
  await expect(question).toBeHidden()
  await expect(page.getByRole('button', { name: 'Go to the task' })).toBeInViewport({ ratio: 1 })
  await fits()
  await press(page, 'button', 'Evidence')
  await expect(page.getByText('InsufficientBalanceException').first()).toBeVisible()
  await fits()
  await press(page, 'button', 'Go to the task')
  await expect(question).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Submit answer' })).toBeInViewport({ ratio: 1 })
  await fits()

  await pick(page, 'The server is down', 0)
  await press(page, 'button', 'Submit answer')
  await expect(page.getByText('The server received the request and replied.')).toBeInViewport()

  await press(page, 'link', 'Dashboard')
  await press(page, 'button', 'Lessons')
  await expect(page.getByRole('list', { name: 'Databases lessons' })).toBeVisible()
  await fits()
  await press(page, 'link', 'All lessons')
  await expect(restApis(page).getByText('0 of 7 passed')).toBeVisible()
  await fits()
  await press(page, 'link', 'HTTP status codes')
  await expect(page.getByRole('heading', { name: 'The essentials' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Got it' })).toBeVisible()
  await fits()

  // Highlight a sentence, read on, and come back later.
  const sentence = page.getByText('The class matters more than the exact number.')
  await sentence.scrollIntoViewIfNeeded()
  await sentence.selectText()
  await expect(page.getByRole('button', { name: 'Yellow' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Yellow' })).toBeFocused()
  await press(page, 'button', 'Add note')
  await page.keyboard.type('First digit!')
  await fits()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('progressbar', { name: 'Lesson read' })).not.toHaveAttribute('aria-valuenow', '0')
  // The position is saved a moment after the reader rests.
  await expect
    .poll(() => page.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith('lesson-place:'))))
    .toBe(true)
  await page.reload()
  await expect(page.locator('.lesson mark').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Got it' })).toHaveCount(0)
  await page.evaluate(() => window.scrollTo(0, 0))
  await press(page, 'button', 'Continue reading')
  await expect(page.locator('[data-section="section-the-five-classes"]')).toBeInViewport()
  await expect(page.getByRole('region', { name: 'Your highlights' })).toContainText('First digit!')
  await fits()
})

for (const [width, height] of [
  [1366, 768],
  [360, 640],
] as const) {
  test(`a visitor sees how to start without scrolling at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')

    await expect(page.getByRole('link', { name: 'Start learning' }).first()).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('link', { name: 'Log in' })).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('link', { name: 'Create account' })).toBeInViewport({ ratio: 1 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
    await page.getByRole('button', { name: 'The server is down' }).click()
    await expectAccessible(page)

    await press(page, 'button', /An expected case/)
    await press(page, 'button', 'Next question')
    await expect(page.getByRole('heading', { name: 'Which line hides the real reason?' })).toBeFocused()
    await pick(page, 'Line 1: try {', 3)
    await press(page, 'button', 'Submit answer')
    await expectAccessible(page)
    await press(page, 'button', 'See what changes for Aling Nena')
    await expect(page.getByRole('link', { name: 'Create an account to finish the scenario' })).toBeVisible()
    await expectAccessible(page)
  })
}

test('the end of the front page fills the window, and its text lines up with the page above', async ({ page }) => {
  const left = (name: string) =>
    page.getByRole('heading', { name }).evaluate((element) => Math.round(element.getBoundingClientRect().left))
  await page.goto('/')
  const end = page.getByRole('contentinfo')
  for (const width of [320, 640, 800, 801, 1280, 1896]) {
    await page.setViewportSize({ width, height: 800 })
    const { visible, scrolls } = await page.evaluate(() => ({
      visible: document.documentElement.clientWidth,
      scrolls: document.documentElement.scrollWidth,
    }))
    const box = (await end.boundingBox())!
    expect([box.x, box.width], `edges at ${width}`).toEqual([0, visible])
    expect(scrolls, `scrolling at ${width}`).toBe(visible)
    expect(await left('Your coworkers'), `text at ${width}`).toBe(await left('What you’ll work on'))
  }
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  await expectAccessible(page)
})

test('the about page is reached from the front page, and fits a small phone', async ({ page }) => {
  await page.goto('/')
  await press(page, 'link', 'About Pagtuon')
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { name: 'Pagtuon means study' })).toBeVisible()
  await expectAccessible(page)

  await page.emulateMedia({ colorScheme: 'dark' })
  await page.setViewportSize({ width: 320, height: 640 })
  await page.reload()
  await expect(page.locator('html[data-theme="dark"]')).toHaveCount(1)
  await expectAccessible(page)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBe(0)
})

test('our cursors load under the policy, and give way to the system cursor', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('401')) problems.push(message.text())
  })
  await page.goto('/login')
  const cursorOf = (selector: string) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).cursor)
  for (const [selector, fallback] of [['html', 'auto'], ['button[type=submit]', 'pointer'], ['main a', 'pointer']] as const) {
    const cursor = await cursorOf(selector)
    expect(cursor).toMatch(new RegExp(`^url\\(.+\\.svg"?\\) 5 4, ${fallback}$`))
    const file = await page.request.get(/url\("?([^")]+)/.exec(cursor)![1]!)
    expect(file.headers()['content-type']).toContain('image/svg+xml')
  }
  expect(await cursorOf('input[type=email]')).toBe('text')

  await page.evaluate(() => localStorage.setItem('cursor', 'system'))
  await page.reload()
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible()
  expect(await cursorOf('html')).toBe('auto')
  expect(await cursorOf('button[type=submit]')).toBe('pointer')
  expect(problems).toEqual([])
})

test('the header reaches both sides of the window and never runs off it', async ({ page }) => {
  await register(page)
  for (const width of [320, 641, 768, 800, 801, 1024, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    const logo = (await page.getByRole('banner').getByRole('link', { name: 'Pagtuon' }).boundingBox())!
    const logOut = (await page.getByRole('button', { name: 'Log out' }).boundingBox())!
    const left = logo.x
    const right = width - (logOut.x + logOut.width)
    expect(left, `left of the logo at ${width}`).toBeGreaterThanOrEqual(0)
    expect(left, `left of the logo at ${width}`).toBeLessThanOrEqual(32)
    expect(right, `right of Log out at ${width}`).toBeGreaterThanOrEqual(0)
    expect(right, `right of Log out at ${width}`).toBeLessThanOrEqual(32)
  }
})

test('the lessons menu goes from a topic to a lesson with the keyboard, and fits every window', async ({ page }) => {
  // The demo account of the README. This test only reads, and an address may register just five accounts an hour.
  await page.goto('/login')
  await page.getByLabel('Email').fill('learner@pagtuon.test')
  await page.getByRole('textbox', { name: 'Password' }).fill('demo-learner')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('heading', { name: /, Demo Learner$/ })).toBeVisible()

  await press(page, 'button', 'Lessons')
  const topic = page.getByRole('button', { name: /^REST APIs/ })
  await expect(topic).toBeVisible()
  for (const [width, height] of [[320, 640], [800, 600], [801, 600], [1024, 768], [1216, 800], [1217, 800], [1920, 1080]] as const) {
    await page.setViewportSize({ width, height })
    const menu = (await page.locator('.lessons-menu-book').boundingBox())!
    expect(menu.x, `left of the menu at ${width}`).toBeGreaterThanOrEqual(0)
    expect(menu.x + menu.width, `right of the menu at ${width}`).toBeLessThanOrEqual(width)
    // Beside each other, the pages scroll by themselves, so the menu never needs more than the window.
    if (width > 800) expect(menu.y + menu.height, `below the menu at ${width}`).toBeLessThanOrEqual(height)
    await expectAccessible(page)
  }

  if ((await topic.getAttribute('aria-expanded')) === 'false') await press(page, 'button', /^REST APIs/)
  await page.getByRole('list', { name: 'REST APIs lessons' }).getByRole('link', { name: 'HTTP status codes' }).press('Enter')
  await expect(page).toHaveURL(/\/lessons\/http-status-codes$/)
  await expect(page.locator('.lessons-menu-book')).toHaveCount(0)

  await press(page, 'button', 'Lessons')
  await expect(page.getByRole('link', { name: 'HTTP status codes' }).first()).toHaveAttribute('aria-current', 'page')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Lessons' })).toBeFocused()
})

test('the account forms fit a small phone and explain what is wrong', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/register')
  await expect(page.getByRole('button', { name: 'Create account' })).toBeInViewport({ ratio: 1 })

  await press(page, 'button', 'Create account')
  await expect(page.getByText('Enter your email.')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused()
  await expectAccessible(page)

  await press(page, 'link', 'Log in')
  await expect(page.getByRole('button', { name: 'Log in' })).toBeInViewport({ ratio: 1 })
  await page.getByLabel('Email').fill('nobody@example.com')
  await page.getByRole('textbox', { name: 'Password' }).fill('not the password')
  await press(page, 'button', 'Show password')
  await expect(page.getByRole('textbox', { name: 'Password' })).toHaveAttribute('type', 'text')
  await press(page, 'button', 'Log in')
  await expect(page.getByText('Wrong email or password.')).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
  await expectAccessible(page)
})

test('no lesson makes a small phone scroll sideways, and a wide table scrolls with the keyboard', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 390, height: 800 })
  // The demo account of the README. This test only reads, and an address may register just five accounts an hour.
  await page.goto('/login')
  await page.getByLabel('Email').fill('learner@pagtuon.test')
  await page.getByRole('textbox', { name: 'Password' }).fill('demo-learner')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('heading', { name: /, Demo Learner$/ })).toBeVisible()
  await page.goto('/lessons')
  const links = page.locator('main a[href^="/lessons/"]')
  await expect(links.first()).toBeVisible()
  const lessons = new Set(await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')!)))

  let wideTables = 0
  for (const lesson of lessons) {
    await page.goto(lesson)
    await expect(page.getByRole('heading', { name: 'The rest of the lesson' })).toBeVisible()
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect.soft(overflow, `${lesson} at ${width}`).toBe(0)
    }
    const wide = page.getByRole('group', { name: 'Table that scrolls sideways' })
    // A box becomes a stop for the Tab key a moment after the window changes.
    const wrongStops = () =>
      page
        .locator('.table-box')
        .evaluateAll((all) => all.filter((box) => box.scrollWidth > box.clientWidth !== box.matches('[tabindex="0"]')).length)
    await expect.poll(wrongStops).toBe(0)
    await expectAccessible(page)
    if ((await wide.count()) === 0) continue
    wideTables++
    await wide.first().focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(() => wide.first().evaluate((box) => box.scrollLeft)).toBeGreaterThan(0)
  }
  // Without one, the keyboard was not tested.
  expect(wideTables).toBeGreaterThan(0)
})

test('the dark theme is readable and remembered', async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  const dark = page.locator('html[data-theme="dark"]')
  const check = async (name: string) => {
    await expect(dark).toHaveCount(1)
    await expect(page.getByRole('status').filter({ hasText: 'Loading' })).toHaveCount(0)
    await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true })
    await expectAccessible(page)
  }

  await page.goto('/')
  await check('landing')
  await page.goto('/login')
  await check('login')
  await register(page)
  await check('dashboard')
  await press(page, 'link', /Something went wrong/)
  await expect(page.getByRole('log').first()).toBeVisible()
  await check('scenario')
  await page.goto('/lessons')
  await expect(restApis(page).getByText('0 of 7 passed')).toBeVisible()
  await check('lessons')
  await press(page, 'link', 'HTTP status codes')
  await expect(page.getByRole('heading', { name: 'The essentials' })).toBeVisible()
  await check('lesson')
  await page.goto('/progress')
  await expect(page.getByText('to level 2')).toBeVisible()
  await check('progress')
  await page.goto('/profile')
  await expect(page.getByText('to level 2')).toBeVisible()
  await check('profile')

  await page.setViewportSize({ width: 360, height: 640 })
  await check('profile-phone')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBe(0)

  await press(page, 'button', 'Dark theme')
  await page.reload()
  await expect(page.locator('html[data-theme="light"]')).toHaveCount(1)
})
