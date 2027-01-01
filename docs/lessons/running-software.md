# Running software module: roadmap and sources

Status: **built** (2027-01-01). All six lessons and six scenarios are in the app. Learners have not tried them yet.

## Why this module

Before this module, learners could build an API, store its data and test it, but no lesson showed what happens after the code
goes live. This module teaches how to find out what a running system did, change it without breaking it, and act when it breaks.

What supports it:

| Evidence | Where it comes from | Its limits |
|---|---|---|
| In 84% of 198 failures, every event that set the failure off was in the log. The hard part was the noise around it | [Yuan and others, 2014](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf) | Five open-source data systems, not payment apps |
| New program versions set off 37% of outages, and new settings 31% | [Google, 2010 to 2017](https://sre.google/workbook/postmortem-analysis/) | One very large company |
| About 81% of the secrets found on public GitHub were still there two weeks later | [Meli and others, 2019](https://ndss-symposium.org/wp-content/uploads/2019/02/ndss2019_04B-3_Meli_paper.pdf) | Public code only |
| Automated building and releasing (CI/CD) was in 19.4% of entry-level tech job adverts in 2025, up from 12.2% in 2020 | [Burning Glass Institute, 2026](https://cdn.prod.website-files.com/693f37195f5b90aff2c22f0a/6af366d680401b0ac77ae28f_Consequence-Gap-11032026%20VF.pdf) | United States, 32 occupations, not only backend |

What doesn't:

- **Evidence about beginners is thin.** The studies found were small, and none looked at beginners reading production logs,
  releasing or handling alerts.
- **Nothing was found for the Philippines** that separates entry-level jobs and says how it counted.
- **Nobody has tested** whether reading and choosing, as in this app, makes people better at the real work.
- We haven't asked our own learners. That would be the best next evidence.

## Roadmap

The order is our own judgment: each lesson uses evidence from the ones before it. No study that compares orders was found.

| # | Lesson | Goal | Incident | Needs | Scenario | Status |
|---|---|---|---|---|---|---|
| 1 | Reading logs | Find what happened to one request | One payment failed, among thousands of lines | HTTP basics | 023 | **Built** |
| 2 | Logs that help | Write a line that answers the next question, and leaks nothing | The log says only "failed", and it also holds PINs | 1 | 024 | **Built** |
| 3 | Settings and secrets | Keep what differs per environment, and what is secret, out of the code | A certificate was renewed, but the service still uses the old one | 1 | 025 | **Built** |
| 4 | Releasing while customers use it | Change code and tables so that the old and new versions both work | Going back to the old version makes it worse | 3 | 026 | **Built** |
| 5 | Knowing that it is broken | Pick the numbers to watch, and wake someone only when it matters | A nightly job failed for weeks, and the warnings reached nobody | 1 | 027 | **Built** |
| 6 | When it breaks | Stop the harm, keep the evidence and tell people | Customers are being charged twice right now | 1, 4 | 028 | **Built** |

## What each lesson covers

| # | Teaches | Leaves out |
|---|---|---|
| 1 | What a line holds; time and time zones; following one request by its reference; the first error against the errors it causes; what changed just before; why the loudest line may be unrelated | Search languages of log tools |
| 2 | Levels; who, what, where and the reference; one useful line against ten; an error that is logged and then ignored; what must stay out, and what to do when it got in | Setting up a logging library |
| 3 | What differs between a laptop, a test server and production; stopping at the start when a setting is missing; a file that changed against a program that loaded it; a leaked key: make it useless first; expiry dates with an owner | Products that store secrets |
| 4 | Old and new code running side by side; adding, moving, then removing a column; when going back is safe and when it isn't; comparing the new version with the old one at the same moment | Writing a pipeline, containers |
| 5 | Errors, slow requests, traffic and how full things are; percentiles; what should wake someone; an alert for a success that didn't come; testing the alarm | Dashboards, exact limits for a service |
| 6 | How bad is it; stopping the harm before looking for the cause; what to keep; who decides and who tells customers; handing over; writing the timeline | Running a large incident, security incidents |

## What is already taught

These lessons must link, not repeat:

| Already taught | Where | What this module adds |
|---|---|---|
| Smoke tests and canary releases | [Unit, integration or end-to-end?](../../content/backend/lessons/unit-integration-or-end-to-end.md) | Lesson 4: what to compare, and tables that two versions share |
| Going back first, feature flags, looking for what let a bug through | [Fixing a bug so it stays fixed](../../content/backend/lessons/fixing-a-bug-so-it-stays-fixed.md) | Lesson 4: when going back is not safe. Lesson 6: the first minutes |
| A reference in an error answer, and no passwords in logs | [Errors people can act on](../../content/backend/lessons/errors-people-can-act-on.md) | Lesson 1: following that reference. Lesson 2: cleaning up after a leak |
| An average hides the spread | [Counting and summarizing](../../content/backend/lessons/counting-and-summarizing.md) | Lesson 5: percentiles |

"Go back first" needs a condition that the older lesson only hints at: the old version must be able to read what the new one
has written. Lesson 4 says so.

## Scenarios

One for each lesson. The stories, people and logs are invented. [The scenario list](../scenarios.md) has the scores for
difficulty and the real cases behind the stories.

| | Story | What misleads | What is right | Difficulty |
|---|---|---|---|---|
| 023 | A customer's payment failed at 09:14. The log mixes her request with many others | A red line in the same second belongs to someone else | Follow her reference back to the first line that went wrong | Beginner |
| 024 | To find a fault, a developer logs whole requests. Now 30 people can read customers' PINs | "The log is encrypted", and "deleting the lines is enough" | Close the log, stop writing them, delete what was written, and have the PINs changed | Beginner |
| 025 | Every payment fails at 07:22. The certificate expired, but the log says that it was renewed yesterday | Renew it again | The running program still holds the old file. Load the new one, then watch what is served and not only the file | Intermediate |
| 026 | A release saves a new payment status. An hour later the team goes back to the old version, and a page that worked now fails | "The old version was fine yesterday" | The old code can't read the new status. First teach every version to read it, and only then write it | Intermediate |
| 027 | A table must be restored, and the last nightly backup is more than three weeks old. The job has failed every night since | "We would have got an email" | The emails were refused. Alert when the success doesn't arrive, and practise a restore | Intermediate |
| 028 | A retry bug is charging customers twice at this moment | Find the cause first, or restart everything | Switch the feature off, check that it has stopped, keep the logs, tell customers, and then look for the cause and refund | Intermediate |

Scenario 028 must say that money is being taken right now. Without that, more than one order of steps can be defended.

### Real cases in the lessons

Each report was opened on 2027-01-01. Long reports were read in part. Besides the cases behind the scenarios, the lessons use:

- [Square, 2017](https://developer.squareup.com/blog/incident-summary-2017-03-16/), for lessons 1 and 6. The team undid the
  release that they suspected, and it didn't help.
- [Atlassian, 2022](https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage), for lesson 6. The
  review names late communication as a mistake.
- [Knight Capital, 2012](https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf), from the US regulator, for lessons 4
  and 5. One of eight servers didn't get the new code, and going back on the other seven made it worse. An internal system
  sent 97 emails before the market opened. They weren't meant as alerts, and staff generally didn't read them.
- [GitHub, 2023](https://github.blog/news-insights/company-news/we-updated-our-rsa-ssh-host-key/), for lesson 3. A private key
  was briefly public. GitHub replaced it, although it had no sign that anyone had used it.

### Stories that are often told wrong

The reports don't support the popular version of these. Check them before you change a lesson:

| Often said | What the report says |
|---|---|
| GoCardless forgot to renew a certificate | It was renewed, but not loaded |
| Knight ignored 97 alerts | They were emails that weren't designed as alerts |
| GitLab mixed up its test and live systems | It mixed up two database servers, the main one and its copy. Both were live |
| GitLab lost its customers' code | It lost about six hours of database records, such as comments. The code was safe |

## Wrong answers

Each has a source for why it is wrong. Only the ones about secrets have data on how common they are. Don't present the others
as what real teams believed.

| # | Believable wrong answer | Why it is wrong |
|---|---|---|
| 1 | The loudest or last error is the cause | [Symptoms that have nothing to do with it mislead](https://sre.google/sre-book/effective-troubleshooting/) |
| 2 | Log everything, to be safe | Noise was the hard part in the study of 198 failures |
| 2 | Log the whole request | It may hold [tokens, card numbers or personal data](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) |
| 3 | Delete the leaked key in a new commit | It stays in the history. In [a survey of 109 developers](https://arxiv.org/pdf/2211.06213), 54.1% named renewing or revoking the key as a remedy, and 11.0% removing it from the code without cleaning the history |
| 3 | It is only a setting, so nobody has to check it | New settings set off 31% of the outages in Google's count |
| 4 | Rename the column and release the code together | [Old code still runs for a while](https://martinfowler.com/bliki/ParallelChange.html) |
| 4 | We can always go back | Not when the old version [can't read the new data](https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments) |
| 5 | The average is fine, so customers are fine | [One request in a hundred may take seconds](https://sre.google/sre-book/monitoring-distributed-systems/) |
| 5 | More alerts are safer | In [a study at Huawei](https://arxiv.org/abs/2204.09670), 17 of 18 engineers were very tired by floods of alerts |
| 6 | Find the cause before doing anything | [Make the system work again first](https://sre.google/sre-book/effective-troubleshooting/) |
| 6 | Restart it and delete the old logs | [The logs are evidence](https://sre.google/sre-book/effective-troubleshooting/) for finding the cause later |

## Decisions

| Decision | Reason |
|---|---|
| The module id is `running-software` | The app turns it into the heading "Running software", with no code change |
| It comes before Testing in the lessons, and last in the scenarios | Lessons are sorted by the name of the module, and scenarios by file number. Learners may take them in any order, so each lesson explains its incident from the start |
| Ideas before tools | Named tools change quickly, and the app can't run them. Learners read evidence, choose and put steps in order |
| Environment variables are shown as better than secrets in code, and not as the best place | The guides disagree. [Twelve-Factor](https://12factor.net/config) recommends them, and [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) prefers a store for secrets |
| No separate lesson about canaries or reviews | The Testing module teaches both |
| Each lesson says that reading about incidents doesn't replace practice | In [interviews with 14 teachers of DevOps](https://arxiv.org/pdf/2203.10324), practical work was the most frequent recommendation. Half of them named it |

## How it was fitted into the app

| Part | Change |
|---|---|
| Lessons menu, lessons page, dashboard and progress page | None. They read the modules from the content files |
| Front page | The six scenarios are added to `frontend/src/pages/landingScenario.ts` |
| HTTP basics | Stays the first lesson of REST APIs. Reading logs asks for it, and Logs that help links to it |
| Order of scenarios | 023 to 028, so nothing that learners have open is locked again |

## Checked while writing

- **A missing setting doesn't always stop Spring Boot.** With 4.2.1, a `@NotBlank` property set to `${NO_SUCH_VAR}` starts, and
  holds that text. Lesson 3 says so.
- The table changes and the error messages of lesson 4 were run on PostgreSQL 18 and Java 25, on a tiny table.
- On 2027-01-01 every link was opened again and compared with its sentence, by separate checks that didn't see the writer's notes. The
  largest mistake was in lesson 4: copying only into empty rows could keep a wrong amount.
- The times in lesson 3 for certificates change on 2027-03-15 and 2029-03-15. The table already has both dates.
- The levels of log lines are our own suggestion. The libraries define their order, and describe their use only roughly.

## Still open

1. Ask three to five learners what they do when something works on their laptop and fails on a server. Change the order if
   their answers don't fit it.
2. Watch where learners get stuck in lesson 1 and scenario 023.
3. Have a second person score the scenarios.
4. Watch the videos in full. They were chosen by title, length and channel.

## Changelog

| Date | Change |
|---|---|
| 2027-01-01 | Roadmap proposed |
| 2027-01-01 | All six lessons and scenarios 023 to 028 built |
| 2027-01-01 | Claims checked against their sources and corrected |
