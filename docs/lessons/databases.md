# Databases module: roadmap and sources

Status: **lessons 1 to 4 and two scenarios are built** (2026-12-27).

## Why this module

Pagtuon started with REST APIs, so its learners had never been taught the database behind an API. Public learning paths
teach databases first: [roadmap.sh](https://roadmap.sh/backend) puts a relational database before building an API, and
[The Odin Project](https://www.theodinproject.com/paths/full-stack-javascript/courses/nodejs) puts PostgreSQL before
authentication and APIs. In [3,721 job posts for junior backend developers](https://freehire.me/insights/roles/backend/junior)
that list skills, 33% mention SQL. The page doesn't say which countries they come from.

The order is reading, relating, changing, then speed. It follows [SQLBolt](https://sqlbolt.com/) and
[CS50 SQL](https://cs50.harvard.edu/sql/), but the choice of four lessons is our own judgment.

## Roadmap

| # | Lesson | Incident | Scenario | Status |
|---|---|---|---|---|
| 1 | Reading the right rows | Unpaid charges are missing from a report | 008 | **Built** |
| 2 | Joining tables | A join makes a store's sales total too big | None yet | **Built** |
| 3 | Changing data safely | An `UPDATE` without `WHERE` changes every account | 009 | **Built** |
| 4 | Why is it slow? | The payment history times out as its table grows | None yet | **Built** |
| 5 | SQL injection | Text from a user runs as SQL | None yet | Proposed |

Lesson 3 has a short warning about SQL injection until lesson 5 exists.

## Decisions

| Decision | Reason |
|---|---|
| Databases comes before REST APIs in the list of lessons | Modules are sorted by name, and databases are the groundwork. The dashboard still suggests scenario 001 first |
| Each module unlocks its scenarios by itself | A beginner scenario can't follow the advanced 007. Inserting one earlier would lock scenarios that learners have open |
| Lesson 3 only recaps the conditional `UPDATE` | [Idempotency](../../content/backend/lessons/idempotency.md) and scenario 007 already teach it |
| All examples are for PostgreSQL | Pagtuon uses it, so every query could be run. The lessons say where other databases differ |
| Learners choose and order SQL, but don't type it | The app can't run a learner's query. A lesson must not claim more than that |

## Wrong answers

Some wrong answers come from [a study of 249 university students](https://repository.tudelft.nl/file/File_c26cfab0-036c-44f6-8b27-49fccf020be4),
for example using `==` to compare, or leaving out an alias. Those students are not our learners, so the study is a source of
ideas and not a prediction. The other wrong answers are our own. No comparable study was found for indexes.

## Verification

- Every query and every stated result was run on **PostgreSQL 18.7**, the major version that Pagtuon uses, on 2026-12-27.
- The plans, times and sizes in lesson 4 come from a table with a million made-up rows, in memory, on one computer. Times
  vary between runs: the query without an index took 26 to 32 ms with one worker.
- Every cited page was opened on 2026-12-27, and a script checked that each `#section` exists on it.
- The links use `/docs/current/`, which was PostgreSQL **19** on that day. Check the lessons again after an upgrade.

## Sources

| Source | Lessons | Supports |
|---|---|---|
| PostgreSQL: [SELECT](https://www.postgresql.org/docs/current/sql-select.html), [Table expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html), [Sorting rows](https://www.postgresql.org/docs/current/queries-order.html), [LIMIT](https://www.postgresql.org/docs/current/queries-limit.html) | 1, 2 | Choosing rows; order; joins, aliases and `GROUP BY` |
| PostgreSQL: [Comparison](https://www.postgresql.org/docs/current/functions-comparison.html), [Logical operators](https://www.postgresql.org/docs/current/functions-logical.html), [Pattern matching](https://www.postgresql.org/docs/current/functions-matching.html), [Lexical structure](https://www.postgresql.org/docs/current/sql-syntax-lexical.html) | 1 | `NULL`; `AND` before `OR`; `LIKE`; quotes |
| PostgreSQL: [Joins between tables](https://www.postgresql.org/docs/current/tutorial-join.html), [Aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html) | 2 | Inner and outer joins; `COUNT` and `SUM` with `NULL` |
| PostgreSQL: [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) | 1 to 4 | Keys; `CHECK` and `UNIQUE` with `NULL`; no automatic index on a foreign key |
| PostgreSQL: [UPDATE](https://www.postgresql.org/docs/current/sql-update.html), [DELETE](https://www.postgresql.org/docs/current/sql-delete.html), [Returning data](https://www.postgresql.org/docs/current/dml-returning.html) | 3 | Which rows change; the row count; `RETURNING` |
| PostgreSQL: [BEGIN](https://www.postgresql.org/docs/current/sql-begin.html), [Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html), [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html) | 3 | Each statement commits by default; all or nothing; waiting for a changed row |
| OWASP: [SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html) | 3 | Placeholders |
| PostgreSQL: [Introduction to indexes](https://www.postgresql.org/docs/current/indexes-intro.html), [Multicolumn indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html), [CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html) | 4 | How an index helps; column order; its cost; `CONCURRENTLY` |
| PostgreSQL: [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html), [EXPLAIN](https://www.postgresql.org/docs/current/sql-explain.html), [ANALYZE](https://www.postgresql.org/docs/current/sql-analyze.html) | 4 | Reading a plan; `EXPLAIN ANALYZE` runs the statement; statistics |

## Changelog

| Date | Change |
|---|---|
| 2026-12-27 | Lessons 1 to 4 written |
| 2026-12-27 | Tables with many columns made to fit a phone, after lesson 1 scrolled sideways |
| 2026-12-27 | Scenarios unlock per module; scenarios 008 and 009 added |
