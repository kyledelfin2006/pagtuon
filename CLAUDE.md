# Working in Pagtuon

Spring Boot 4 (Java 25) API, React 19 + TypeScript web app, PostgreSQL. Lessons and scenarios are files in `content/`.
[docs/architecture.md](docs/architecture.md) explains the design: read the section for the part you are changing.

## Scope

- Change only what the task needs. No reformatting, renames or clean-up in files or lines you did not have to touch.
  Mention other problems you notice instead of fixing them.
- These need to be part of the request, or agreed first: `SecurityConfig`, `application.yml`, `compose*.yaml`, `caddy/`,
  `frontend/nginx/`, Dockerfiles, `.github/`, and dependency versions.
- Never edit a migration that has been merged. Add the next `V<n>__name.sql`.
- Run `git status` before you start. Changes you did not make belong to someone else: leave them alone.
- Before finishing, read `git diff` and undo anything the task does not explain.

## Reuse before writing

Search for an existing version first. The usual ones:

| Need | Use |
|---|---|
| An expected failure | `ApiException` (`badRequest`, `notFound`, `conflict`), never a new exception handler |
| An error from a servlet filter | `ApiErrorWriter` |
| The signed-in user | `@AuthenticationPrincipal CurrentUser` |
| Counting or limiting attempts | `AttemptCounter`, with its limit in `RateLimitProperties` |
| A security event in the log | `SecurityEventLogger` |
| Turning scenario content into a response | `ScenarioViewMapper`, the only place that does it |
| Looking up a lesson or scenario | `ContentCatalog`, which already answers 404 |
| Calling the API from the web app | `api` in `frontend/src/api/client.ts`, never `fetch` in a component |
| Loading data on a page | `useLoad` with `LoadState`; `messageOf` for error text |
| Buttons, alerts, fields, cards, tabs | `frontend/src/components/ui/` |
| Colours, sizes, distances | `frontend/src/styles/tokens.css`. A test refuses raw values elsewhere |

Packages depend one way: `scenario → progress → content → common`, and `account → common`. The only extra arrows are
controllers using `CurrentUser` and `AnswerLimiter` from `account.security`. `PackageRulesTest` checks this. Change its rules
only when the design changes, not to let an import through.

Do not add an interface with one implementation, or a layer, setting or option that nothing uses yet.

## Dependencies

- Prefer the JDK, Spring, the browser or a few lines of code. Adding a package needs a reason that you state.
- Check that a package, version or API exists in its registry or official documentation, not from memory. This project uses
  recent major versions, so older examples are often wrong. For example, `JsonMapper` comes from Jackson 3.
- Leave out the version of anything Spring Boot manages. Commit `package-lock.json` with `package.json`.
- Remove imports, files, exports and styles that your change leaves unused.

## Security

- Everything needs a signed-in user unless `SecurityConfig` says otherwise. Do not add to its public list casually.
- **Logged in is not enough.** The user id comes only from `CurrentUser`, never from a path, query or body. Every query on
  a user's rows filters by that id. If an endpoint ever takes the id of a row someone owns, look it up by id *and* user id,
  and answer 404 when it is not theirs.
- Every scenario read or write goes through `requireUnlocked`.
- Restrict by path in `SecurityConfig`. `@PreAuthorize` is **ignored without any warning** until `@EnableMethodSecurity` is
  added there. Refusals from it already become a 403, as `MethodSecurityTest` shows.
- Never return an entity or a content record that holds answers. Return a `View` record and extend `LeakTest`.
- Every request record has `@Valid` at the controller and a `@Size` limit on each string, list and map.
- A new endpoint that is public, slow, or adds a row on every call needs a limit. Say which one, or why none is needed.
- Never log emails, passwords, tokens, session ids or answers. Never commit `.env`.

## When things go wrong

- For each change, consider: missing, empty, too long, wrong type, not found, not allowed, sent twice, sent at the same time.
- No empty `catch`. Handle the failure, or let it reach `ApiExceptionHandler` or `useLoad`. If ignoring it is right, a
  comment says why, as in `ThemeToggle.tsx`.
- Every page handles loading, failure with a retry, and no data.
- Writes that belong together are one `@Transactional` method. Let the database settle races: a unique constraint with
  `ON CONFLICT DO NOTHING`, or the row lock in `ProgressService.lockOrStart`.
- Never repeat a POST automatically unless repeating it is harmless. Prefer requests that say exactly what they want, as
  `HintRequest.level` does, so that a repeat changes nothing. The one automatic retry, for `CSRF_INVALID`, is safe because
  the server refused the first request.
- Keep the timeouts in order: transaction (10 s) below database reply (15 s) below the web app (25 s).
- The server calls no other services today. The first call that does needs a connect and a read timeout, limited retries
  with growing waits for repeatable requests only, and a decision on what the user sees when it fails.

## Tests

- Test what a user or caller can observe, not which methods were called. Work out the expected value from the rule, not from
  the code's output.
- See a new test fail before you trust it: write it first, or break the code briefly. A bug fix starts with a failing test.
- Backend: extend `IntegrationTest`, which uses real HTTP and PostgreSQL. Do not mock our own services or repositories.
  Pure rules such as `Grader` and `XpRules` get plain unit tests.
- Frontend: render the page and replace only `api` or `fetch`. `frontend/src/api/types.ts` copies the Java `View` records by
  hand, so change both together. `ApiSamplesTest` fails when a response changes; its comment says how to update
  `samples.ts`, which `npm run build` then checks against the types. Add new endpoints to that test.
- Cover the refusals too: signed out, another user, locked, invalid, repeated.
- Never weaken, skip or delete a test to make it pass.

## Commands

PowerShell, from the repository root. Docker must be running for the backend tests.

| Check | Command |
|---|---|
| Backend, everything | `cd backend; .\mvnw.cmd verify` |
| Backend, one class | `cd backend; .\mvnw.cmd test "-Dtest=ScenarioTest"` |
| Content files only | `cd backend; .\mvnw.cmd test "-Dtest=RealContentTest"` |
| Rewrite the API samples | `cd backend; .\mvnw.cmd test "-Dtest=ApiSamplesTest" "-Dsamples.update=true"` |
| Frontend | `cd frontend; npm run build; npm test` |
| Browser, against the running demo | `cd frontend; npm run e2e` |

`docker compose down -v` deletes all accounts and progress. Never run it unasked.

## Done means

1. The checks for the parts you changed pass. Say which you ran, and which you did not.
2. The diff holds only this task.
3. `docs/architecture.md`, `README.md` and `.env.example` still tell the truth. A content change may also need
   `frontend/src/pages/landingScenario.ts`, which repeats some of it.
