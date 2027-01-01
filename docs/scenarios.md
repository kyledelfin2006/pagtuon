# Scenarios: order, difficulty and sources

Twenty-eight scenarios are built (2027-01-01), and each earns up to 100 XP. A scenario belongs to the module of its lesson. Within
a module, scenarios unlock in file order, from easy to hard. The first one of every module is always open.

| File | Id | Story | Lesson | Difficulty |
|---|---|---|---|---|
| `001-something-went-wrong` | `backend-001` | A low balance is reported as a server error | HTTP status codes | Beginner |
| `002-vanishing-payees` | `backend-004` | A chat app's link preview deletes saved payees | Resource-oriented design | Beginner |
| `003-logged-out-again` | `backend-002` | Customers are logged out at random after a second server is added | Statelessness | Intermediate |
| `004-charged-twice` | `backend-003` | A reply is lost, the app retries, and the customer pays twice | Idempotency | Intermediate |
| `005-someone-elses-balance` | `backend-005` | A CDN hands one customer's balance to another | Statelessness | Intermediate |
| `006-missing-qr-codes` | `backend-006` | A storage timeout is sent as `404`, and the CDN keeps repeating it | HTTP status codes | Advanced |
| `007-spent-twice` | `backend-007` | Two withdrawals at the same moment spend one balance | Idempotency | Advanced |
| `008-empty-list` | `backend-008` | A list of unpaid charges is empty because of `= NULL` | Reading the right rows | Beginner |
| `009-limit-for-everyone` | `backend-009` | An `UPDATE` without `WHERE` changes the limit of every account | Changing data safely | Intermediate |
| `010-too-good-to-be-true` | `backend-010` | A join with refunds counts a charge twice, so a sales total is too big | Joining tables | Intermediate |
| `011-page-that-grew-slow` | `backend-011` | The payment history times out because its table has grown | Why is it slow? | Intermediate |
| `012-generous-offer` | `backend-012` | An average leaves out the days without sales, so a store's offer is too high | Counting and summarizing | Intermediate |
| `013-statement-that-changed` | `backend-013` | A new fee changes the statements of past months | Designing your tables | Intermediate |
| `014-rule-that-blocked-nobody` | `backend-014` | A rule against stolen cards compares the wrong digits, and its test is green | What a test should prove | Beginner |
| `015-first-day` | `backend-015` | A store is missing from the sales list on the day it opens | Finding the cases that break | Beginner |
| `016-server-nobody-rehearsed` | `backend-016` | Half of the payments fail, because the rehearsal left out one of two servers | Unit, integration or end-to-end? | Intermediate |
| `017-arrived-says-the-app` | `backend-017` | The bank answers "pending", the app shows "Arrived", and the fake bank never says "pending" | Fakes and mocks | Intermediate |
| `018-three-who-were-missed` | `backend-018` | A job refunds double charges, but misses customers whose card was tried again | Fixing a bug so it stays fixed | Intermediate |
| `019-only-before-breakfast` | `backend-019` | A test that is red only before 08:00 is called flaky, but the page is wrong too | Tests that fail at random | Intermediate |
| `020-empty-wallet` | `backend-020` | A capital letter in an email opens a second account with a balance of 0 | Keeping bad data out | Intermediate |
| `021-closed-on-sunday` | `backend-021` | A report puts early sales on the day before, because the server works in UTC | Reading the right rows | Intermediate |
| `022-half-a-transfer` | `backend-022` | A transfer fails halfway, and the half that took the money is saved | Changing data safely | Intermediate |
| `023-loudest-line` | `backend-023` | The most alarming line in the log belongs to another request | Reading logs | Beginner |
| `024-log-that-knew-too-much` | `backend-024` | A developer logs whole requests to find a fault, and the PINs are in them | Logs that help | Beginner |
| `025-renewed-but-not-in-use` | `backend-025` | A certificate was renewed, but the running program still shows the old one | Settings and secrets | Intermediate |
| `026-way-back` | `backend-026` | Going back to the old version breaks a page, because it can't read a new status | Releasing while customers use it | Intermediate |
| `027-backup-that-never-was` | `backend-027` | There has been no backup for three weeks, and the emails about it reached nobody | Knowing that it is broken | Intermediate |
| `028-charged-twice-right-now` | `backend-028` | A feature is charging customers twice at this moment | When it breaks | Intermediate |

Scenarios 001 to 007 belong to REST APIs, 008 to 013 and 020 to 022 to Databases, 014 to 019
to Testing, and 023 to 028 to Running software.

The number in the file name sets the order. The id never changes, because progress is saved under it. That is why the
two numbers differ for some scenarios.

## How difficulty is decided

The label is for one kind of learner: someone who can read simple code, has had the lessons up to this point, and has
never been on call. Score each factor from 0 to 2 and add them up.

| Factor | 0 | 1 | 2 |
|---|---|---|---|
| **New knowledge** | Nothing new | One new idea, taught in the scenario | Two or more, or combined with another topic |
| **Causes** | One, with its effect beside it | One, with its effect somewhere else | Two or more that must combine |
| **Evidence** | One piece points to the cause | Two must be combined, or one is irrelevant | Three or more, or some support a wrong theory |
| **Chain** | Steps stand alone | Some need an earlier conclusion | Most do, or an early theory must be dropped |
| **Openness** | One answer follows from a rule | The best answer depends on a stated condition | Several are defensible |
| **Guidance** | Says where to look and for what | Says what to find, not where | The learner decides what to check |

- **Beginner:** 0 to 3. **Intermediate:** 4 to 7. **Advanced:** 8 to 12.
- A 2 for new knowledge or causes can't be beginner.
- Advanced needs a 2 for causes or openness.
- Length and hints don't count.

| Scenario | New | Causes | Evidence | Chain | Openness | Guidance | Total |
|---|---|---|---|---|---|---|---|
| 001 Something went wrong | 1 | 0 | 1 | 0 | 1 | 0 | 3 |
| 002 The vanishing payees | 1 | 1 | 1 | 0 | 0 | 0 | 3 |
| 003 Logged out again | 1 | 1 | 1 | 1 | 1 | 1 | 6 |
| 004 Charged twice | 1 | 2 | 1 | 1 | 1 | 1 | 7 |
| 005 Someone else's balance | 1 | 1 | 2 | 1 | 0 | 1 | 6 |
| 006 The missing QR codes | 1 | 2 | 2 | 2 | 1 | 1 | 9 |
| 007 One balance, spent twice | 2 | 2 | 1 | 1 | 1 | 1 | 8 |
| 008 The empty list | 1 | 0 | 1 | 0 | 0 | 1 | 3 |
| 009 The same limit for everyone | 1 | 1 | 2 | 1 | 1 | 1 | 7 |
| 010 Too good to be true | 1 | 1 | 2 | 1 | 0 | 1 | 6 |
| 011 The page that grew slow | 1 | 1 | 2 | 1 | 1 | 1 | 7 |
| 012 The generous offer | 1 | 1 | 1 | 1 | 1 | 1 | 6 |
| 013 The statement that changed | 1 | 1 | 2 | 1 | 1 | 1 | 7 |
| 014 The rule that blocked nobody | 1 | 0 | 1 | 0 | 0 | 1 | 3 |
| 015 The first day | 1 | 0 | 1 | 0 | 0 | 1 | 3 |
| 016 The server nobody rehearsed | 1 | 1 | 1 | 1 | 1 | 1 | 6 |
| 017 "Arrived", says the app | 1 | 1 | 2 | 1 | 1 | 1 | 7 |
| 018 The three who were missed | 1 | 1 | 1 | 1 | 1 | 1 | 6 |
| 019 Only before breakfast | 1 | 1 | 2 | 1 | 0 | 1 | 6 |
| 020 The empty wallet | 1 | 1 | 2 | 1 | 1 | 1 | 7 |
| 021 Closed on Sunday | 1 | 1 | 1 | 1 | 0 | 1 | 5 |
| 022 Half a transfer | 2 | 1 | 1 | 1 | 1 | 1 | 7 |
| 023 The loudest line | 1 | 1 | 1 | 0 | 0 | 0 | 3 |
| 024 The log that knew too much | 1 | 0 | 1 | 0 | 1 | 0 | 3 |
| 025 Renewed, but not in use | 1 | 1 | 2 | 1 | 0 | 1 | 6 |
| 026 The way back | 1 | 2 | 1 | 1 | 1 | 1 | 7 |
| 027 The backup that never was | 1 | 1 | 1 | 1 | 1 | 1 | 6 |
| 028 Charged twice, right now | 1 | 1 | 1 | 1 | 1 | 1 | 6 |

**How far to trust this:** research on problem difficulty supports looking at things like
[breadth of knowledge, complexity and structure](https://doi.org/10.7771/1541-5015.1080). The scale, equal weights,
limits and scores are our own judgement, by one author, and untested. Have a second person score new scenarios. When
there is usage data, compare the labels with how often learners answer correctly at the first try without hints.

## What is real and what is invented

Every company, person, log and line of code is fictional. Some stories follow a real incident. The pages below were
opened and checked on 2026-12-26. For 008 and 009, one web search each was made on 2026-12-27.
The pages for 010 and 011 were opened on 2026-12-28, the ones for 013 to 022 on 2026-12-31, and
the ones for 023 to 028 on 2027-01-01.

| Scenario | Real case | What it shares with the story |
|---|---|---|
| 001 | None used | The teaching case from the original specification |
| 002 | [Google Web Accelerator, 2005](https://signalvnoise.com/archives2/google_web_accelerator_hey_not_so_fast_an_alert_for_web_app_designers), told by 37signals | A program that opened links in advance deleted pages. "Are you sure?" pop-ups didn't stop it |
| 002, last step | [Supabase documentation](https://supabase.com/docs/guides/auth/auth-email-templates) | Email scanners open links and use up the ones that work only once |
| 003 | None found | No company's own report of exactly this was found |
| 004 | None found | No company's own report that blames a missing or ignored idempotency key was found |
| 005 | [Railway, 2026](https://blog.railway.com/p/incident-report-march-30-2026-accidental-cdn-caching) and [Zulip, 2021](https://blog.zulip.com/2021/03/20/zulip-cloud-security-incident/) | A CDN served answers meant for one user to others. The causes were CDN settings, not a wrong header as in the story |
| 006 | [Node.js website, 2023](https://nodejs.org/en/blog/announcements/node-js-march-17-incident) | An overloaded server sent `404` for files that existed, and the CDN kept those answers |
| 007 | [Starbucks gift cards, 2015](https://sakurity.com/blog/2015/05/21/starbucks.html) | Two transfers at once spent the same balance. This is an outside researcher's account |
| 008 | None found | No company's own report of a `NULL` comparison that hid records was found |
| 009 | None found | Only personal accounts of an `UPDATE` without `WHERE` were found, no company's own report |
| 010 | [Fivetran's Stripe package, 2026](https://github.com/fivetran/dbt_stripe/issues/161), fixed in [v1.12.0](https://github.com/fivetran/dbt_stripe/blob/main/CHANGELOG.md) | A join repeated invoice lines when a charge had several refunds. The fix adds up the refunds of each charge first. It was a bug report with test data. No company's own report of a wrong sales total from this was found |
| 011 | [Vapi, 2024](https://status.vapi.ai/incident/438296) | The same kind of query on their largest table, helped by the same two-column index. Switching to a backup didn't help. Their outage began when an index build failed unnoticed, not because the table grew |
| 012 | None found | No public report of an average that left out the days without data was found |
| 013 | [Airtable community, 2022](https://community.airtable.com/base-design-9/changing-line-item-price-affects-historical-order-values-29308) | Changing the price of a product also changed the value of earlier orders. This is one user's question in a forum, not a company's own report |
| 014 | [Tesco Bank, 2016](https://www.fca.org.uk/publication/final-notices/tesco-personal-finance-plc-2018.pdf), from the UK's financial regulator | During a fraud attack, a new blocking rule compared the wrong code and blocked nothing, and nobody watched whether it worked. The report mentions no automated test |
| 015 | [Metro Bank, 2016 to 2019](https://www.fca.org.uk/publication/final-notices/metro-bank-plc-2024.pdf), from the UK's financial regulator | Accounts that were opened and used on the same day were left out of a daily feed. The cause was two time stamps that didn't fit together, and it hid payments from money-laundering checks |
| 016 | [TSB, 2018](https://www.fca.org.uk/publication/final-notices/tsb-bank-plc-2022.pdf), from the UK's financial regulator (4.177 to 4.192) | A bank moved to a new system with two data centres. The speed tests of its app and website used only one, to protect services that were already live. After the move, customers logged in at one data centre and were sent to the other. The regulator says that the planned test would probably have found it. Our wrong address is invented |
| 017 | None found | No company's own report of a stand-in that hid a real answer was found. [PayMongo's test documentation](https://docs.paymongo.com/docs/transfer-test-cases) shows that a transfer can stay `pending` |
| 018 | [GitHub, 2009](https://github.blog/news-insights/the-library/revenge-of-the-double-billing/) | A billing job ran twice. The job that cancelled the duplicates missed customers whose card had been declined before and was tried again. They were refunded by hand. The post shows no code and mentions no tests |
| 019 | [Lucid, 2015](https://lucid.co/techblog/2016/12/28/flaky-the-testers-f-word) | Tests that failed about once in 100 runs were not followed up, and then users saw the bug. The cause was a race, not the time of day, and it isn't a payments company. The page was read only through a tool's summary, so check it before quoting |
| 020 | [Grafana, 2024](https://github.com/grafana/grafana/commit/0168a0129a407dcbb6a9b7abd0bd7f0cc29a59cf) and [Doctolib, 2022](https://dev.to/doctolib/could-not-create-unique-index-how-to-solve-duplication-errors-44j9) | Grafana changed all emails to small letters, but left an account alone when another one already had that email. Doctolib's article counts the duplicates, stops new ones and cleans up before it adds the unique index. Its duplicates were shopping carts, made by two requests at once. Neither describes a lost balance |
| 021 | [Ubercart, 2010](https://classic.drupal.org/node/740296) and [Rollbar](https://rollbar.com/blog/daily-summary-email-bugfix/) | Sales reports of a shop module started each day at midnight GMT, so a shop's reports were eight hours off. Rollbar's daily emails counted too few errors, because a UTC time was treated as local time |
| 022 | None found | No public report of money lost this way was found. [Spring's documentation](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html) describes the default that causes it |
| 023 | None found | No company's own report that follows one request by its reference was found |
| 024 | [Monzo, 2019](https://monzo.com/blog/2019/08/05/weve-fixed-an-issue-storing-some-customers-pins) | The PINs of some customers were written to encrypted logs that engineers could open. Monzo fixed the apps, deleted the logs and asked customers to change their PIN. It doesn't say how the PINs got there or for how long |
| 025 | [GoCardless, 2020](https://gocardless.com/blog/incident-review-service-outage-on-25-october-2020/) | A certificate had been renewed, but the running program hadn't loaded it. The team first made another one. It doesn't say how many payments failed |
| 026 | [Stripe, 2019](https://stripe.com/rcas/2019-07-10) | Going back to an older version clashed with a newer setting and caused a second outage. The status that old code can't read is ours, after [Amazon's advice](https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments) |
| 027 | [GitLab, 2017](https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/) | The backup tool had the wrong version and stopped each time. Its emails were refused, and nobody was responsible for testing the backups. It doesn't say how long the backups had been failing |
| 028 | [GitHub, 2009](https://github.blog/news-insights/the-library/revenge-of-the-double-billing/) | Customers were charged twice. It is also the case behind 018. No public report that shows the first minutes of a double charge was found |

Most of the wrong answers are invented too. Don't present them as what real teams believed.

## Writing a new scenario

- Give each question one right answer and explain every choice, right or wrong.
- A false lead must be believable, and the evidence shown must rule it out.
- From intermediate on, ask once why the mistake could happen or why nobody caught it. Keep three things apart: what
  started it, what was wrong, and what let it through. "Someone wasn't careful" is never the right answer.
- Don't let the right answer stand out. Vary its position, and don't make it the longest choice every time.
- Number it so that the scenarios of its module go from easy to hard. `RealContentTest` fails when a harder one comes before
  an easier one in the same module.
- Don't insert it before a scenario that learners may have open already. It would lock that one again.
- `AcceptanceTest` plays every scenario from its file, so it needs no change.
