<p align="center">
  <img src="frontend/public/favicon.svg" alt="" width="88">
</p>

<h1 align="center">Pagtuon</h1>

<p align="center"><strong>Train for the job, not just the exam.</strong></p>

<p align="center">
  <a href="https://github.com/kyledelfin2006/Pagtuon/actions/workflows/ci.yml"><img src="https://github.com/kyledelfin2006/Pagtuon/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status of the main branch"></a>
  <img src="https://img.shields.io/badge/Java-25-0b2a6f?logo=openjdk&amp;logoColor=white" alt="Java 25">
  <img src="https://img.shields.io/badge/Spring_Boot-4-0b2a6f?logo=springboot&amp;logoColor=white" alt="Spring Boot 4">
  <img src="https://img.shields.io/badge/Spring_Security-7-0b2a6f?logo=springsecurity&amp;logoColor=white" alt="Spring Security 7">
  <img src="https://img.shields.io/badge/Hibernate-7-0b2a6f?logo=hibernate&amp;logoColor=white" alt="Hibernate 7">
  <img src="https://img.shields.io/badge/Flyway-12-0b2a6f?logo=flyway&amp;logoColor=white" alt="Flyway 12">
  <img src="https://img.shields.io/badge/PostgreSQL-18-0b2a6f?logo=postgresql&amp;logoColor=white" alt="PostgreSQL 18">
  <img src="https://img.shields.io/badge/React-19-0b2a6f?logo=react&amp;logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-7-0b2a6f?logo=typescript&amp;logoColor=white" alt="TypeScript 7">
  <img src="https://img.shields.io/badge/Vite-8-0b2a6f?logo=vite&amp;logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/nginx-1.30-0b2a6f?logo=nginx&amp;logoColor=white" alt="nginx 1.30">
  <img src="https://img.shields.io/badge/Caddy-2-0b2a6f?logo=caddy&amp;logoColor=white" alt="Caddy 2">
  <img src="https://img.shields.io/badge/JUnit-6-0b2a6f" alt="JUnit 6">
  <img src="https://img.shields.io/badge/Testcontainers-2-0b2a6f" alt="Testcontainers 2">
  <img src="https://img.shields.io/badge/Vitest-5-0b2a6f?logo=vitest&amp;logoColor=white" alt="Vitest 5">
  <img src="https://img.shields.io/badge/Playwright-1-0b2a6f" alt="Playwright 1">
</p>

Pagtuon teaches backend engineering through workplace incidents. A customer's payment fails, the CEO is worried, and the
server log is open in front of you. You read the evidence, decide what is wrong, fix it, and message a senior colleague
when you need a hint.

![A scenario: the team's group chat on the left, the server log and a question about it on the right](docs/images/scenario.png)

**Where to go from here**

| You are | Start with |
|---|---|
| Hiring, or looking through my portfolio | [At a glance](#at-a-glance), then [Architecture](#architecture) and [DevOps](#devops) |
| Here to learn | [What you can do in it](#what-you-can-do-in-it), then [Run it](#run-it) |
| A beta tester | [Run it](#run-it), then [Beta testing](#beta-testing) |
| A developer | [Develop](#develop) |

## At a glance

A full-stack application, from database schema to production configuration: a Spring Boot API, a React web app,
PostgreSQL, and the containers and pipeline that build, test and scan them together.

| Area | Used here |
|---|---|
| Back end | Java 25, Spring Boot 4, Spring Security, Spring Data JPA, Flyway |
| Front end | React 19, TypeScript, Vite, plain CSS with design tokens |
| Data | PostgreSQL 18 |
| Delivery | Docker Compose, Caddy, nginx, GitHub Actions, Trivy, Dependabot |
| Tests | JUnit, Testcontainers, Vitest, Testing Library, Playwright, axe |

Three things worth a closer look:

- **The pipeline tests the production configuration, not only the code.** It tries to switch the protections off through
  environment variables, and fails if that works. See [DevOps](#devops).
- **Answers cannot leak to the browser.** The classes that hold them are never returned by the API, and
  [`LeakTest`](backend/src/test/java/com/pagtuon/LeakTest.java) checks the real responses.
- **Submitting twice at the same moment awards XP once.** A row lock decides who is first, and a test sends the requests
  simultaneously.

**Status:** it works from end to end and runs on your own computer with Docker. The production setup is in the
repository, but there is no public site yet.

## What you can do in it

- **Work through 28 scenarios** in four modules: REST APIs, Databases, Running software and Testing. You choose answers,
  find the faulty line of code, and put steps in order.
- **Read 27 lessons**, each with a quick check. You can highlight text and add notes.
- **Ask for help like at work.** Hints arrive as personal messages from a colleague, and cost some of the XP.
- **Follow your progress** with XP, levels and the skills you have earned.
- **Use only the keyboard** if you prefer. There is a light and a dark theme, and layouts for small screens.

| Dashboard | Lesson |
|---|---|
| ![The dashboard, with the next scenario to play and the list of modules](docs/images/dashboard.png) | ![A lesson about idempotency, with its outline on the left](docs/images/lesson.png) |

## Architecture

Four containers, one way in. Each waits until the one behind it is healthy before it starts.

```mermaid
flowchart LR
    browser(["Browser"])
    subgraph private["Private Docker network"]
        caddy["<b>caddy</b><br/>HTTPS, the only way in"]
        web["<b>web</b><br/>nginx: React files,<br/>security headers"]
        api["<b>api</b><br/>Spring Boot: rules,<br/>grading, sessions"]
        db[("<b>db</b><br/>PostgreSQL:<br/>accounts, progress")]
    end
    content[/"content/<br/>lessons and scenarios"/]
    browser -->|"HTTPS"| caddy --> web
    web -->|"/api"| api --> db
    content -.->|"checked and loaded at startup"| api
```

The browser sees a single address for pages and API, so sessions use ordinary cookies and no cross-origin access is
allowed.

### The decisions behind it

| Decision | Why | What keeps it true |
|---|---|---|
| **One application, split by feature** | One developer and one deployment do not need microservices, but do need clear boundaries | `PackageRulesTest` fails the build when a package uses one it should not |
| **Content is files, progress is rows** | Lessons are reviewed in pull requests like code. The database holds only what learners did | Every file is validated in CI and again at startup |
| **The server is the only judge** | Anything sent to a browser can be read there | Separate response classes without answers, and `LeakTest` |
| **The database settles races** | Two requests can arrive together, whatever the code intends | Unique constraints, a row lock, and tests with simultaneous requests |
| **Everything can time out** | One slow part must not hold up the rest | Each limit is shorter than the one around it: transaction 10 s, database reply 15 s, web app 25 s |

Inside the API, dependencies point one way:

```mermaid
flowchart LR
    scenario --> progress --> content --> common
    scenario --> common
    progress --> common
    scenario --> content
    account --> common
```

`common` holds errors and logging, `account` users and security. Controllers may also ask `account` who is signed in.

### Security

- Every endpoint needs a signed-in user unless it is explicitly public, and the user always comes from the session, never
  from the request.
- Passwords are hashed with BCrypt. Sessions use HttpOnly, Secure cookies with CSRF protection, and log in, registration
  and answers are rate limited.
- A strict Content Security Policy backs up the escaping of text. A browser test confirms that it stops an injected script.
- The design is compared with the OWASP Top 10, including the limits accepted for now.

[docs/architecture.md](docs/architecture.md) has the details: classes, schema, security, and the path of a single answer
through the system.

## DevOps

The goal: a change that would break the app, weaken its security or publish a mistake in a lesson should be stopped
before it reaches `main`.

```mermaid
flowchart LR
    pr["Pull request"]
    subgraph ci["GitHub Actions, in parallel"]
        content["content"]
        backend["backend"]
        frontend["frontend"]
        e2e["end-to-end"]
        security["security"]
    end
    main["main"]
    server["Your server<br/>docker compose up"]
    pr --> ci
    ci -->|"all five pass"| main
    main -.->|"by hand, for now"| server
```

### The pipeline

Branch protection on `main` requires a pull request and all five jobs. They run again after the merge.

| Job | What it stops |
|---|---|
| `content` | A lesson or scenario with a mistake in it. The report names the file |
| `backend` | Code that fails its tests, which use real HTTP requests and a real PostgreSQL in a container |
| `frontend` | Type errors, failing tests, and code that could turn text into HTML or script |
| `end-to-end` | Parts that work alone but not together, and unsafe production settings |
| `security` | Vulnerable dependencies, committed secrets and unsafe configuration |

The `end-to-end` job does the most. It:

1. Writes a throwaway `.env` with a random database password, so the pipeline needs no stored secrets.
2. Merges the production configuration and checks that demo accounts are off, cookies are Secure, and only Caddy publishes
   a port, while environment variables try to say otherwise.
3. Builds the images, starts all four containers and waits for every health check.
4. Plays a scenario in a real browser with only the keyboard, and checks accessibility and the security policy.
5. Scans all four images for known vulnerabilities.

### How DevOps is used in the system

| Practice | In Pagtuon |
|---|---|
| **Demo close to production** | Both share [compose.yaml](compose.yaml), and each adds only its differences. The demo can reproduce production problems |
| **Safe by configuration** | Production fixes its security settings in [compose.prod.yaml](compose.prod.yaml), so a mistake in `.env` cannot undo them. It refuses to start without a password and a domain |
| **Small, restricted containers** | Build tools stay out of the final images. The API and nginx do not run as root, and Caddy keeps one permission: opening ports 80 and 443 |
| **Automatic HTTPS** | Caddy gets the certificate and renews it |
| **Versioned database** | Flyway applies schema changes at startup, and Hibernate only checks that the result matches the code |
| **Dependencies under control** | GitHub Actions are pinned to exact commits with read-only access. Dependabot proposes updates every week for Maven, npm, Docker and Actions |
| **Failing early** | Invalid content stops the API from starting, instead of surprising a learner later |
| **Logs and health** | The API writes structured JSON logs, including security events, and never logs emails, passwords or answers. Every container has a health check, production restarts after a crash, and log size is limited |

### Demo and production

| | Demo | Production |
|---|---|---|
| Demo accounts | Yes | Never |
| Address | http://localhost:3000 | Your domain, over HTTPS |
| Open ports | 3000, 8080 (API) and 5433 (database), only to this computer | 80 and 443, to everyone |
| Restarts by itself after a crash or reboot | No | Yes |
| Log files | Not limited | Limited in size |
| Database volume | `pagtuon_db-data` | `pagtuon-prod_db-data` |

`COMPOSE_FILE` in `.env` chooses the environment for every `docker compose` command.

### Not there yet

- **Automatic deployment.** Images are built on the server with one command, not published by the pipeline.
- **Backups, monitoring and alerts.** These need a host first.
- **More than one API instance.** Sessions and rate limits live in memory, so a restart signs everyone out.

[docs/ci.md](docs/ci.md) explains each job, how to run it on your computer, and where to look when it fails.

## Run it

You need [Docker](https://www.docker.com/products/docker-desktop/) and Git.

1. Get the code and create your settings file. Git ignores `.env`.

   ```
   git clone https://github.com/kyledelfin2006/Pagtuon.git
   cd Pagtuon
   cp .env.example .env
   ```

2. Open `.env` and set `POSTGRES_PASSWORD` to any password.
3. Start everything. The first time takes a few minutes.

   ```
   docker compose up -d --build
   ```

4. Open http://localhost:3000 and register, or log in with a demo account:

| Role | Email | Password | Can do |
|---|---|---|---|
| Learner (`USER`) | `learner@pagtuon.test` | `demo-learner` | Play scenarios, take lessons and track their own progress |
| Admin (`ADMIN`) | `admin@pagtuon.test` | `demo-admin` | The same, plus access to `/api/admin/**`, which has no endpoints or pages yet |

The API creates these accounts when it starts with `DEMO_USERS=true`, which `.env.example` sets. Their passwords are
public, so production never creates them.

### Everyday commands

| Task | Command |
|---|---|
| Start | `docker compose up -d` |
| Start after changing code | `docker compose up -d --build` |
| See what is running | `docker compose ps` |
| Read the API logs | `docker compose logs api` |
| Get security updates for every image | `docker compose pull --ignore-buildable`, then `docker compose build --pull`, then `docker compose up -d` |
| Stop and keep the data | `docker compose down` |
| Stop and **delete all accounts and progress** | `docker compose down -v` |

### Run production

You need a server with Docker 27 or newer, and a domain.

1. Point the domain's DNS record at the server, and open ports 80 and 443 in its firewall.
2. On the server, copy `.env.example` to `.env`, set a strong `POSTGRES_PASSWORD`, and set these two lines:

   ```
   COMPOSE_FILE=compose.yaml:compose.prod.yaml
   SITE_ADDRESS=your-domain.example
   ```

3. Start it with `docker compose up -d --build`. Caddy gets an HTTPS certificate for the domain and keeps it renewed.

The everyday commands now apply to production. There, `docker compose down -v` deletes the certificates too.

## Beta testing

Thank you for trying it. Register your own account so that you see what a new learner sees, then:

1. Finish the first scenario, "Something went wrong". Ask for at least one hint.
2. Read a lesson and pass its quick check.
3. Try it on a phone-sized window, in the dark theme, or with only the keyboard.

What helps most: where you got stuck, what you expected to happen, and any question that felt unfair or unclear.
[Open an issue](https://github.com/kyledelfin2006/Pagtuon/issues/new) with the page, your browser, and the steps that led
there. Issues are public, so leave out passwords and personal details.

Already known:

- Safari refuses the log in cookie on `http://localhost`. Use Chrome or Firefox, or set `SESSION_COOKIE_SECURE=false` in
  `.env` and run `docker compose up -d` again.
- Restarting the API signs everyone out. Progress is kept.
- Highlights and notes stay in the browser where you made them.
- There is no password reset yet, and registration is limited to 5 per hour for each address.

## Develop

You need Java 25, Node 24 and Docker. On Windows use `.\mvnw.cmd` in place of `./mvnw`.

1. Start only the database. The API in Docker must be stopped, because both use port 8080.

   ```
   docker compose stop caddy web api
   docker compose up -d db
   ```

2. Start the API on port 8080. In IntelliJ, run `PagtuonApplication`. In a terminal:

   ```
   cd backend
   ./mvnw spring-boot:run
   ```

3. In another terminal, start the web app:

   ```
   cd frontend
   npm install
   npm run dev
   ```

4. Open http://localhost:5173. Port 8080 serves only the API, so opening it in a browser shows `UNAUTHENTICATED`.

### Test

| Tests | Folder | Command |
|---|---|---|
| Back end (Docker must be running) | `backend` | `./mvnw verify` |
| Front end | `frontend` | `npm test` |
| Browser, with everything running in Docker | `frontend` | `npx playwright install chromium`, then `npm run e2e` |

Registration is limited to 5 per hour for each address, so repeated browser tests may need `docker compose restart api`.

### Find your way around

| Path | Holds |
|---|---|
| [backend/](backend) | The Spring Boot API and its tests |
| [frontend/](frontend) | The React web app, nginx settings and browser tests |
| [content/](content) | Lessons and scenarios. [How to add one](docs/content.md) |
| [caddy/](caddy), `compose*.yaml` | How the parts run together |
| [.github/](.github) | The pipeline and Dependabot |
| [docs/architecture.md](docs/architecture.md) | The design, with a suggested order for reading the code |
| [docs/ci.md](docs/ci.md) | The pipeline in detail |

## License

[MIT](LICENSE). Built by [@kyledelfin2006](https://github.com/kyledelfin2006).
