import { beforeEach, expect, test, vi } from 'vitest'

type Reply = { status: number; body?: unknown }

let api: typeof import('./client').api
let setSignedOutHandler: typeof import('./client').setSignedOutHandler
let calls: { path: string; token: string | undefined }[]

function serverReplies(...replies: Reply[]) {
  calls = []
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    calls.push({ path, token: (init.headers as Record<string, string>)['X-CSRF-TOKEN'] })
    const reply = replies.shift()!
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), { status: reply.status })
  })
}

const csrf = (token: string): Reply => ({ status: 200, body: { headerName: 'X-CSRF-TOKEN', token } })
const failure = (status: number, code: string): Reply => ({ status, body: { code, message: 'No.' } })

beforeEach(async () => {
  vi.resetModules()
  ;({ api, setSignedOutHandler } = await import('./client'))
})

test('posts send a CSRF token, which is fetched once', async () => {
  serverReplies(csrf('one'), { status: 200, body: {} }, { status: 200, body: {} })

  await api.hint('s', 'a', 1)
  await api.hint('s', 'a', 1)

  expect(calls.map((call) => call.token)).toEqual([undefined, 'one', 'one'])
})

test('an outdated token is replaced and the request sent once more', async () => {
  serverReplies(csrf('old'), failure(403, 'CSRF_INVALID'), csrf('new'), { status: 200, body: { level: 1 } })

  await expect(api.hint('s', 'a', 1)).resolves.toEqual({ level: 1 })
  expect(calls.at(-1)!.token).toBe('new')
})

test('a new token is fetched after logging in', async () => {
  serverReplies(csrf('one'), { status: 200, body: {} }, csrf('two'), { status: 204 })

  await api.login('a@example.com', 'password')
  await api.logout()

  expect(calls.at(-1)!.token).toBe('two')
})

test('an ended session calls the signed-out handler, a wrong password does not', async () => {
  const handler = vi.fn()
  setSignedOutHandler(handler)

  serverReplies(csrf('one'), failure(401, 'INVALID_CREDENTIALS'))
  await expect(api.login('a@example.com', 'x')).rejects.toMatchObject({ message: 'No.' })
  expect(handler).not.toHaveBeenCalled()

  serverReplies(failure(401, 'UNAUTHENTICATED'))
  await expect(api.progress()).rejects.toMatchObject({ status: 401 })
  expect(handler).toHaveBeenCalledOnce()
})

test('a broken gateway page becomes a readable error', async () => {
  vi.stubGlobal('fetch', async () => new Response('<html>502</html>', { status: 502 }))

  await expect(api.progress()).rejects.toMatchObject({ code: 'UNKNOWN', status: 502 })
})

test('a server that never answers becomes a readable error', async () => {
  const clock = new AbortController()
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(clock.signal)
  vi.stubGlobal('fetch', (_path: string, { signal }: RequestInit) =>
    new Promise((_resolve, reject) => signal!.addEventListener('abort', () => reject(signal!.reason))),
  )

  const progress = api.progress()
  clock.abort()

  await expect(progress).rejects.toMatchObject({ code: 'TIMEOUT' })
})

test('an answer that stops halfway becomes the same error', async () => {
  const clock = new AbortController()
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(clock.signal)
  const body = new ReadableStream({
    pull(stream) {
      clock.abort()
      stream.error(clock.signal.reason)
    },
  }, { highWaterMark: 0 })
  vi.stubGlobal('fetch', async () => new Response(body, { status: 200 }))

  await expect(api.progress()).rejects.toMatchObject({ code: 'TIMEOUT' })
})
