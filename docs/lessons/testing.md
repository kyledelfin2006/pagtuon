# Testing module: roadmap and sources

Status: **lessons 1 to 6 and five scenarios are built** (2026-12-31).

## Why this module

Most Pagtuon scenarios start after something has already broken. Learners find the cause and fix it. This module teaches the
next step: how to stop the same problem from reaching customers again.

It builds on the other two modules, because its lessons can return to incidents that learners already know. Testing is also
useful outside backend work. The topic, the choice of six lessons and their order are our own judgment. Learner demand has
not been researched.

## Roadmap

| # | Lesson | Goal | Incident | Needs | Scenario | Status |
|---|---|---|---|---|---|---|
| 1 | What a test should prove | Write a check that fails when the feature is broken | All tests pass, but the feature is broken | None | 014 | **Built** |
| 2 | Finding the cases that break | Choose a few inputs that find the most mistakes | A payment of exactly the daily limit is refused | 1 | 015 | **Built** |
| 3 | Unit, integration or end-to-end? | Pick the smallest test that can still find the problem | Each part works alone, but they fail together | 1 | None yet | **Built** |
| 4 | Fakes and mocks | Replace a part in a test without hiding a real failure | The fake bank always says yes, but the real one doesn't | 1, 3 | 016 | **Built** |
| 5 | Fixing a bug so it stays fixed | Start a fix with a test that fails | The double charge comes back three months later | 1, 3 | 017 | **Built** |
| 6 | Tests that fail at random | Find out why a test is unreliable, and keep the team's trust in the rest | The team ignores a red test, and it was right | 3, 4 | 018 | **Built** |

The incidents are invented. No payments company's own report was found for any of them. Each lesson also tells one real case
from another field.

## What each lesson covers

| # | Teaches | Leaves out |
|---|---|---|
| 1 | Setup, action and check; testing what a caller can see; working out the expected value from the rule; seeing a test fail; what coverage can't tell you; refusals that must change nothing; old code without a rule | Test-driven development as a method |
| 2 | Groups of inputs that behave alike; values at the edges; missing, empty and too long; refusals; one test with many inputs; splitting and rounding money; steps that come at the wrong moment | Generated inputs (property-based testing) |
| 3 | What each size of test can and can't find; speed against realism; why a real database matters; a sensible mix; refusals through the API; smoke tests and canary releases | Load and performance tests |
| 4 | Stubs, fakes and mocks; checking results or calls; testing timeouts and refusals; checking a fake against the real service; passing neighbours in; messages that come twice or out of order | The syntax of one mocking library |
| 5 | Reproducing a bug; a test that fails for the right reason; choosing its size; running tests on every change; a release that can be undone; asking what let the bug through | Setting up a CI service |
| 6 | Time, order, shared data, waiting and other services as causes; what a retry hides; quarantine with an owner and a deadline; shuffling with a seed; making two requests meet | Finding race conditions with special tools |

## Links to what exists

| Lesson | Can return to |
|---|---|
| 1 | Scenario 001: a test that checks only the payment that works misses the wrong status code |
| 2 | [Reading the right rows](../../content/backend/lessons/reading-the-right-rows.md) for `NULL`, and [Keeping bad data out](../../content/backend/lessons/keeping-bad-data-out.md) for rows that must be refused |
| 3 | Scenario 003: the login works on one server and fails with two |
| 4 | Scenario 006: the storage service times out, which a fake that always answers would never show |
| 5 | Scenario 004 and [Idempotency](../../content/backend/lessons/idempotency.md), which already ends with tests that repeat a payment |
| 6 | Scenario 007: two requests that only sometimes meet at the wrong moment |

Learners may take modules in any order, so each lesson must explain the incident again in a sentence or two.

## Decisions

| Decision | Reason |
|---|---|
| The module id is `testing` | The app turns it into the heading "Testing", with no code change |
| It comes after Databases and REST APIs | Modules are sorted by name, and this one builds on both |
| Learners read, judge and order tests, but don't write or run them | The app can't run a learner's code. A lesson must not claim more than that |
| Examples use Java and JUnit | They match the other backend lessons, and every one could be run |
| Coverage is shown as disputed, and no mix of test sizes is called right | The studies disagree, and no study that supports a ratio was found |
| Lesson 6 shows three studies side by side | Their shares of the causes differ, because each one looked in another way |
| Lesson 3 comes before fakes and bug fixes | Both need the learner to know what each size of test can find |
| Security, load and browser testing tools get no lesson of their own | Six lessons cover the basics first. These can be proposed later |
| Lesson 1 allows copying the output for old code without a rule | It shows what changed, not what is right. The lesson says how the two differ |
| Scenario 018 has no real case from payments | None was found, and 016 has none at all. `docs/scenarios.md` says so |

## Next

- **A scenario for lesson 3.** There is no idea with a real case yet. Follow
  [the rules for scenarios](../scenarios.md#writing-a-new-scenario).
- **A second person** should score the five scenarios, because one author did it.

## Verification

- The Java examples were run on 2026-12-31 with Java 25, JUnit 6.1.3, Mockito and Awaitility, in the versions that Spring Boot
  4.2.1 manages. The error messages come from those runs. Fragments were run as part of a complete test. The clean-up and
  set-up fragments in lesson 6, and the list of calls in lesson 4, were not run.
- The examples in the twelve sections added later, and the code in scenarios 014 to 018, were run the same day. The API and
  release checks in lesson 3 ran against Java's own small server, not Spring. The two requests in lesson 6 ran in one
  program, without a database. How often they met by chance (31 of 500) is from one computer.
- The Maven output in lesson 6 comes from Surefire 3.6.1, with a test made to fail on its first run. It is shortened.
- The `git bisect` answer in lesson 5 comes from a made-up repository with 100 changes.
- The `UNIQUE` error in lesson 3 was run on PostgreSQL 18.
- Every link was opened on 2026-12-31, and a script checked that each `#section` exists on its page.
- The papers were searched for the cited points and not read from start to end. Of Yin and others, only the summary was read.
- The contract test table in lesson 4 is invented, including the bank's answers.

## Sources

These are the main sources. Each lesson lists all of its own under References, with
the research papers. Each page was opened on 2026-12-31.

| Source | Lessons | Supports |
|---|---|---|
| ISTQB: [Foundation Level syllabus 4.0.1](https://www.istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf) | 1, 2 | Testing can show defects but can't prove there are none; testing everything is impossible; groups of inputs and their edges |
| Martin Fowler: [Test Coverage](https://martinfowler.com/bliki/TestCoverage.html) | 1 | Coverage finds untested code, but says little about how good the tests are |
| Google: [Unit Testing](https://abseil.io/resources/swe-book/html/ch12.html) | 1, 4 | Testing through public APIs; checking state instead of calls |
| Playwright: [Best practices](https://playwright.dev/docs/best-practices) | 1, 3 | Testing what users see; not testing services that you don't control |
| JUnit: [Parameterized tests](https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html) | 2 | Running one test with many inputs |
| Google: [Testing Overview](https://abseil.io/resources/swe-book/html/ch11.html) | 3 | Test sizes; small tests are faster and more predictable |
| Ham Vocke: [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html) | 3 | Many small tests, and fewer at higher levels |
| Spring Boot: [Testcontainers](https://docs.spring.io/spring-boot/reference/testing/testcontainers.html) | 3 | Integration tests against a real database |
| Martin Fowler: [Test Double](https://martinfowler.com/bliki/TestDouble.html), [Mocks Aren't Stubs](https://martinfowler.com/articles/mocksArentStubs.html) | 4 | The names of the kinds; checking state or behaviour |
| Google: [Test Doubles](https://abseil.io/resources/swe-book/html/ch13.html) | 4 | A double must behave like the real part, and larger tests should back it up |
| Martin Fowler: [Contract Test](https://martinfowler.com/bliki/ContractTest.html) | 4 | Checking a double against the real service from time to time |
| Google: [Testing for Reliability](https://sre.google/sre-book/testing-reliability/) | 5 | Regression tests keep old bugs from coming back; a test for a known bug fails first |
| Google: [Flaky Tests at Google](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html) | 6 | About 1.5% of test runs were flaky in 2016, and real failures were ignored because of it |
| Martin Fowler: [Eradicating Non-Determinism in Tests](https://martinfowler.com/articles/nonDeterminism.html) | 6 | Common causes; quarantine; replacing the clock |

## Videos

Each lesson ends its references with three videos. They are **further viewing, not sources**. The links, titles, channels and
lengths were checked on YouTube on 2026-12-31. **Nobody has reviewed what the videos say yet.** They were matched to the lessons
by title and description.

## Changelog

| Date | Change |
|---|---|
| 2026-12-31 | Roadmap proposed |
| 2026-12-31 | Lessons 1 to 6 written |
| 2026-12-31 | Two sections added to each lesson, and scenarios 014 to 018 |
