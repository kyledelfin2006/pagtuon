# Databases module: roadmap and sources

Status: **lessons 1 to 7 and nine scenarios are built** (2026-12-31).

## Why this module

Pagtuon started with REST APIs, so its learners had never been taught the database behind an API. Public learning paths
teach databases first: [roadmap.sh](https://roadmap.sh/backend) puts a relational database before building an API, and
[The Odin Project](https://www.theodinproject.com/paths/full-stack-javascript/courses/nodejs) puts PostgreSQL before
authentication and APIs. In [3,721 job posts for junior backend developers](https://freehire.me/insights/roles/backend/junior)
that list skills, 33% mention SQL. The page doesn't say which countries they come from.

The order is reading, relating, summarizing, designing, changing, guarding, then speed. It starts from
[SQLBolt](https://sqlbolt.com/) and [CS50 SQL](https://cs50.harvard.edu/sql/), but the choice and order of seven lessons
is our own judgment. Design comes after querying, so that learners have joined given tables before they make their own.

## Roadmap

| # | Lesson | Incident | Scenario | Status |
|---|---|---|---|---|
| 1 | Reading the right rows | Unpaid charges are missing from a report | 008, 021 | **Built** |
| 2 | Joining tables | A join makes a store's sales total too big | 010 | **Built** |
| 3 | Counting and summarizing | An average leaves out the days without sales | 012 | **Built** |
| 4 | Designing your tables | A new fee changes the statements of past months | 013 | **Built** |
| 5 | Changing data safely | An `UPDATE` without `WHERE` changes every account | 009, 022 | **Built** |
| 6 | Keeping bad data out | A product with no stock number, and one email with two accounts | 020 | **Built** |
| 7 | Why is it slow? | The payment history times out as its table grows | 011 | **Built** |
| 8 | SQL injection | Text from a user runs as SQL | None yet | Proposed |

Lesson 5 has a short warning about SQL injection until lesson 8 exists.

## Decisions

| Decision | Reason |
|---|---|
| Databases comes before REST APIs in the list of lessons | Modules are sorted by name, and databases are the groundwork. The dashboard still suggests scenario 001 first |
| Each module unlocks its scenarios by itself | A beginner scenario can't follow the advanced 007. Inserting one earlier would lock scenarios that learners have open |
| Scenarios 010 and 011 come after 009, although lesson 2 comes before lesson 5 | An earlier place would lock 009 again for learners who have it open |
| Scenarios 012 and 013 come after 011, although they belong to lessons 3 and 4 | An earlier place would lock scenarios that learners have open |
| Scenarios 020 to 022 come after 013, for lessons 6, 1 and 5 | The same reason. Their numbers follow the Testing scenarios, because a file number is used once |
| Lesson 5 names Spring's rule for undoing a transaction | Scenario 022 needs it, and the rule surprises people who rely on `@Transactional` |
| Lesson 5 only recaps the conditional `UPDATE` | [Idempotency](../../content/backend/lessons/idempotency.md) and scenario 007 already teach it |
| Lessons 3, 4 and 6 recap lessons 1, 2 and 5 briefly and link back | Those lessons already introduce keys, `NULL`, `GROUP BY` and the basic constraints |
| All examples are for PostgreSQL | Pagtuon uses it, so every query could be run. The lessons say where other databases differ |
| Learners choose and order SQL, but don't type it | The app can't run a learner's query. A lesson must not claim more than that |

## Wrong answers

Some wrong answers come from [a study of 249 university students](https://repository.tudelft.nl/file/File_c26cfab0-036c-44f6-8b27-49fccf020be4),
for example using `==` to compare, or leaving out an alias. Those students are not our learners, so the study is a source of
ideas and not a prediction. The other wrong answers are our own. No comparable study was found for indexes.

## Ideas for more scenarios

None of these is planned in detail. Follow [the rules for scenarios](../scenarios.md#writing-a-new-scenario).

| Idea | Lesson | Note |
|---|---|---|
| Deleting one store also deletes its sales (`ON DELETE CASCADE`) | 6 | Close to 009, because the repair is similar |
| A check is slow only after a big load, because the statistics are old | 7 | The cure is `ANALYZE`, and not an index |
| A page sends 201 fast queries | 7 | The list of slow queries is empty |
| A payee is on two pages, because the order has ties | 1 | |
| A key of type `integer` reaches its limit | 4 | The lesson already tells the case of Let's Encrypt |
| A small `ALTER TABLE` waits, and every reader waits behind it | 5 | Advanced. The lesson needs a section on locks first |

## Verification

- Every query and every stated result was run on **PostgreSQL 18.7**, the major version that Pagtuon uses, on 2026-12-27.
- The plans, times and sizes in lesson 7 come from a table with a million made-up rows, in memory, on one computer. Times
  vary between runs: the query without an index took 26 to 32 ms with one worker.
- The totals in scenario 010 and the query plan in 011 come from PostgreSQL 18.7 on 2026-12-28. The plan uses three million
  made-up rows and one worker. The paydays and the notes from Operations in 011 are invented.
- The numbers in scenarios 012 and 013, for the right and the wrong answers, were run on PostgreSQL 18.7 on 2026-12-31.
- The queries, numbers and error messages in scenarios 020 to 022 were run on PostgreSQL 18 on 2026-12-31. The method in 022 was
  run with Spring Boot 4.2.1, as shown, with the exception caught, and with `rollbackFor`. The logs are invented.
- Every cited claim in the four lessons was compared with its source on 2026-12-28.
- Every cited page was opened on 2026-12-27, and a script checked that each `#section` exists on it.
- The new queries, results, plans and times of 2026-12-30 were also run on PostgreSQL 18.7. So was the example with two people
  changing one row. The table of daily totals and the trip of 2 ms in lesson 7 are invented, and the lesson says so.
- The queries and results of lessons 3, 4 and 6, including the exercise where 13 bad inserts must fail, were run on
  PostgreSQL 18 on 2026-12-30. The Java example in lesson 6 was not run. The opening messages are invented.
- The pages that lessons 3, 4 and 6 cite were opened on 2026-12-30, and their `#section` anchors were checked.
- The links use `/docs/current/`, which was PostgreSQL **19** on that day. Check the lessons again after an upgrade.

## Sources

| Source | Lessons | Supports |
|---|---|---|
| PostgreSQL: [SELECT](https://www.postgresql.org/docs/current/sql-select.html), [Table expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html), [Sorting rows](https://www.postgresql.org/docs/current/queries-order.html), [LIMIT](https://www.postgresql.org/docs/current/queries-limit.html) | 1, 2 | Choosing rows; order; joins, aliases and `GROUP BY` |
| PostgreSQL: [Comparison](https://www.postgresql.org/docs/current/functions-comparison.html), [Logical operators](https://www.postgresql.org/docs/current/functions-logical.html), [Pattern matching](https://www.postgresql.org/docs/current/functions-matching.html), [Lexical structure](https://www.postgresql.org/docs/current/sql-syntax-lexical.html) | 1 | `NULL`; `AND` before `OR`; `LIKE`; quotes |
| PostgreSQL: [Joins between tables](https://www.postgresql.org/docs/current/tutorial-join.html), [Aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html) | 2 | Inner and outer joins; `COUNT` and `SUM` with `NULL` |
| PostgreSQL: [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) | 1, 2, 5, 7 | Keys; `CHECK` and `UNIQUE` with `NULL`; no automatic index on a foreign key |
| PostgreSQL: [UPDATE](https://www.postgresql.org/docs/current/sql-update.html), [DELETE](https://www.postgresql.org/docs/current/sql-delete.html), [Returning data](https://www.postgresql.org/docs/current/dml-returning.html) | 5 | Which rows change; the row count; `RETURNING` |
| PostgreSQL: [BEGIN](https://www.postgresql.org/docs/current/sql-begin.html), [Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html), [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html) | 5 | Each statement commits by default; all or nothing; waiting for a changed row |
| OWASP: [SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html) | 5 | Placeholders |
| PostgreSQL: [Introduction to indexes](https://www.postgresql.org/docs/current/indexes-intro.html), [Multicolumn indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html), [Indexes and ORDER BY](https://www.postgresql.org/docs/current/indexes-ordering.html), [Unique indexes](https://www.postgresql.org/docs/current/indexes-unique.html), [Examining index usage](https://www.postgresql.org/docs/current/indexes-examine.html), [CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html) | 7 | How an index helps; column order; reading in sorted order and stopping early; which columns already have an index; when an index is ignored; its cost; `CONCURRENTLY` |
| PostgreSQL: [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html), [EXPLAIN](https://www.postgresql.org/docs/current/sql-explain.html), [ANALYZE](https://www.postgresql.org/docs/current/sql-analyze.html) | 7 | Reading a plan; `EXPLAIN ANALYZE` runs the statement; statistics |
| PostgreSQL: [NOT IN](https://www.postgresql.org/docs/current/functions-comparisons.html), [Dates and times](https://www.postgresql.org/docs/current/datatype-datetime.html) | 1 | `NULL` in a list; time zones |
| PostgreSQL: [Subqueries](https://www.postgresql.org/docs/current/functions-subquery.html) | 2 | `EXISTS` |
| PostgreSQL: [INSERT](https://www.postgresql.org/docs/current/sql-insert.html), [ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html) | 5 | `ON CONFLICT`; `NOT VALID` and `VALIDATE CONSTRAINT` |
| PostgreSQL: [Planner statistics](https://www.postgresql.org/docs/current/planner-stats.html), [LIMIT](https://www.postgresql.org/docs/current/queries-limit.html), [pg_stat_statements](https://www.postgresql.org/docs/current/pgstatstatements.html), [Logging](https://www.postgresql.org/docs/current/runtime-config-logging.html) | 7 | Old statistics; the cost of `OFFSET`; finding the queries to fix |
| PostgreSQL: [Aggregate tutorial](https://www.postgresql.org/docs/current/tutorial-agg.html), [Aggregate expressions](https://www.postgresql.org/docs/current/sql-expressions.html), [COALESCE](https://www.postgresql.org/docs/current/functions-conditional.html), [Math functions](https://www.postgresql.org/docs/current/functions-math.html) | 3 | `HAVING`; `DISTINCT` and `FILTER`; whole-number division |
| PostgreSQL: [Identity columns](https://www.postgresql.org/docs/current/ddl-identity-columns.html), [Numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html), [Character types](https://www.postgresql.org/docs/current/datatype-character.html), [Boolean](https://www.postgresql.org/docs/current/datatype-boolean.html), [UUID](https://www.postgresql.org/docs/current/datatype-uuid.html), [Don't Do This](https://wiki.postgresql.org/wiki/Don%27t_Do_This) | 4 | Keys and types |
| [William Kent](https://www.bkent.net/Doc/simple5.htm), [Aalto University](https://opencs.aalto.fi/en/courses/databases/part-4/2-data-distribution-and-redundancy), [Let's Encrypt](https://community.letsencrypt.org/t/2019-11-17-autoincrement-maxed-out/106563) | 4 | Normal forms; anomalies; an `integer` key that ran out |
| PostgreSQL: [Default values](https://www.postgresql.org/docs/current/ddl-default.html), [Indexes on expressions](https://www.postgresql.org/docs/current/indexes-expressional.html), [Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html), [Error codes](https://www.postgresql.org/docs/current/errcodes-appendix.html), [Error fields](https://www.postgresql.org/docs/current/protocol-error-fields.html) | 6 | Defaults; rules on some rows; reading a refusal |
| [Spring](https://docs.spring.io/spring-framework/reference/data-access/dao.html), [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html), [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html) | 6 | What an API does with a refused write |

## Videos

Each lesson ends its references with two or three videos, for learners who like to watch. They are **further viewing, not
sources**: no claim in a lesson may rest on one. The closest match to the lesson comes first, then the shorter ones.

- The links, titles, channels and lengths were checked on YouTube on 2026-12-31. **Nobody has reviewed what the videos say
  yet.** They were matched to the lessons by title and description.
- The lessons use PostgreSQL. A video that says it uses another database is marked in the lesson.
- They are links, because the site's Content Security Policy blocks embedded players and pictures from other sites.

## Changelog

| Date | Change |
|---|---|
| 2026-12-27 | Lessons 1 to 4 written |
| 2026-12-27 | Tables with many columns made to fit a phone, after lesson 1 scrolled sideways |
| 2026-12-27 | Scenarios unlock per module; scenarios 008 and 009 added |
| 2026-12-28 | Claim check: two sentences in lessons 2 and 4 corrected. Lesson 4 now explains `loops` and the limits of `CONCURRENTLY`. Three sources that it already cited added to the list above |
| 2026-12-28 | Scenarios 010 and 011 added |
| 2026-12-30 | All four lessons deepened: new sections, walkthroughs, comparisons, and two exercises each. The existing sentences stayed, because saved highlights depend on them |
| 2026-12-30 | Lessons 3, 4 and 6 written. Changing data safely moved from 3 to 5 and Why is it slow? from 4 to 7. Rows above use the old numbers |
| 2026-12-31 | Three videos added to the references of each lesson |
| 2026-12-31 | Scenarios 012 and 013 added |
| 2026-12-31 | Scenarios 020 to 022 added, and a note on Spring's rule in lesson 5 |
