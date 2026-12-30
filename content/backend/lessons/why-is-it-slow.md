# Why is it slow?

**After this lesson you can:**

- explain why a query gets slower as its table grows
- read the important parts of a query plan
- find the query that costs the most, not only the slowest one
- notice when the database guesses wrong
- choose an index that fits a query
- say what an index costs

**Before you start:** read [Reading the right rows](/lessons/reading-the-right-rows), or know `SELECT`, `WHERE`, `ORDER BY` and `LIMIT`.

## The essentials

The payment history worked well for a year. Now it often times out, and nobody has changed the code. What has changed is the table: `payments` has grown to a million rows.

| id | account_id | amount | created_at |
|---|---|---|---|
| 1 | 7920 | 51 | 2025-01-01 00:00:30 |
| 2 | 5839 | 52 | 2025-01-01 00:01:00 |
| 3 | 3758 | 53 | 2025-01-01 00:01:30 |

This is the query. It shows the 20 newest payments of one account:

```sql
SELECT id, amount, created_at
FROM payments
WHERE account_id = 7
ORDER BY created_at DESC
LIMIT 20;
```

> [!definition]
> Account 7 has only 100 payments. But the database doesn't know where they are, so it reads **all million rows** and throws away 999,900. This is called a **sequential scan**. Twice as many rows mean about twice as much work.

> [!definition]
> An **index** solves this. It works like [the index at the back of a book][pg-index-intro]: a sorted list that says where to look. You create it once, and the database keeps it up to date:
>
> ```sql
> CREATE INDEX payments_account_created ON payments (account_id, created_at);
> ```

Now the database goes straight to account 7 and reads 20 payments. The query stays the same.

How do you know what a query does? Put `EXPLAIN` in front of it. The database answers with its **plan**:

| In the plan | Meaning |
|---|---|
| `Seq Scan on payments` | [Reads the whole table][pg-explain] |
| `Index Scan using …` | Looks up the rows in the index named there |

Look at the plan **first**. Without it you are guessing.

> [!key idea]
> An index isn't free. Every `INSERT` must [update each index too][pg-index-intro], and each one takes up space. So add an index for a query that needs it, not for every column.

That is enough for the quick check. The rest of the lesson reads a real plan, and explains why this index has two columns.

## Reading a plan

`EXPLAIN` shows what the database intends to do. `EXPLAIN ANALYZE` [runs the query][pg-explain-ref] and shows what happened. This is the plan without the index, slightly shortened:

```text
Limit  (cost=19855.66..19855.71 rows=20) (actual time=25.860..25.864 rows=20)
  ->  Sort  (cost=19855.66..19855.91 rows=100) (actual time=25.857..25.860 rows=20)
        Sort Key: created_at DESC
        ->  Seq Scan on payments  (cost=0.00..19853.00 rows=100) (actual time=0.184..25.746 rows=100)
              Filter: (account_id = 7)
              Rows Removed by Filter: 999900
Execution Time: 25.925 ms
```

Start with the **innermost** line, the one furthest to the right. It runs first and hands its rows to the line above.

1. `Seq Scan` reads the table. `Filter` is your `WHERE`. It keeps 100 rows.
2. `Sort` sorts those 100 rows by date.
3. `Limit` keeps 20.

| Part | What it tells you |
|---|---|
| `cost` | An estimate [in units of its own][pg-explain], not in milliseconds |
| The first `rows` | How many rows the database expects |
| `actual time` | Milliseconds until the first and the last row |
| The last `rows` | How many rows there really were |
| `Rows Removed by Filter` | How many rows were [read and thrown away][pg-explain-analyze] |

A real plan also shows `loops`, how often a step ran. If it is more than 1, the actual time and rows are [averages for one run][pg-explain-analyze], so multiply them by `loops`.

> [!key idea]
> **A large number in the last line of that table is the best sign of a missing index.** Here the database read a million rows to keep 100.

With the index, the plan is:

```text
Limit  (cost=0.42..81.57 rows=20) (actual time=0.040..0.071 rows=20)
  ->  Index Scan Backward using payments_account_created on payments  (cost=0.42..406.16 rows=100) (actual time=0.039..0.068 rows=20)
        Index Cond: (account_id = 7)
Execution Time: 0.111 ms
```

`Index Cond` means that the index found the rows, so nothing was thrown away. There is no `Sort` either, and it stopped after 20 rows.

### Your numbers will be different

These times come from PostgreSQL 18 on one idle computer, with the whole table in memory. 26 milliseconds doesn't sound slow. But it is work that **every** visitor causes, and it grows with the table. With hundreds of visitors at once, or a table that must come from disk, they wait for each other until requests time out.

On a large table you may also see `Parallel Seq Scan` below `Gather`. Several workers then share the reading. It is still a sequential scan.

> [!caution]
> `EXPLAIN ANALYZE` really runs the statement. For an `UPDATE` or `DELETE`, [put it in a transaction][pg-explain-ref] and roll back.

> [!check]
> A plan shows `Rows Removed by Filter: 999900` and keeps 100 rows. What does it point to?
>
> - [x] A missing index
> - [ ] A `LIMIT` that is too low
> - [ ] An index that is too large
>
> The database read a million rows to find 100.

## How the work grows

> [!example]
> The same query, on tables of three sizes:
>
> | Payments in the table | Rows checked without an index | Rows read with the index |
> |---|---|---|
> | 10,000 | 10,000 | 1 |
> | 100,000 | 100,000 | 10 |
> | 1,000,000 | 1,000,000 | 20 |
>
> Account 7 has 1, 10 and 100 payments in them, and `LIMIT` stops at 20.

This is why slow queries reach production. On a developer's computer the table has 50 rows, and every query is fast. Test with a realistic number of rows. You can make them up:

```sql
CREATE TABLE payments_test AS
SELECT n AS id,
       1 + (n * 7919) % 10000 AS account_id,
       50 + n % 950 AS amount,
       timestamp '2025-01-01' + n * interval '30 seconds' AS created_at
FROM generate_series(1::bigint, 1000000) AS n;
```

Then run `ANALYZE payments_test;`. It [collects the statistics][pg-analyze] that the database uses to choose a plan.

> [!check]
> A query is fast on a developer's table of 50 rows. What does that tell you about a million rows?
>
> - [ ] It will be just as fast
> - [x] Very little
> - [ ] It will use an index
>
> With 50 rows, every query is fast. Test with a realistic number.

## When the database guesses wrong

Before it runs a query, the database guesses how many rows each step will return. It chooses the plan with these guesses. They come from [statistics][pg-stats], a small summary of the table that isn't updated with every change. So they can be old.

Here is a table of jobs. The statistics were collected when all 100,000 jobs were done. Then 50,000 waiting jobs arrived:

> [!compare]
> `EXPLAIN ANALYZE SELECT * FROM jobs WHERE status = 'waiting';`
>
> - With the old statistics, the database expects 1 row and gets 50,000:
>
>   ```text
>   Seq Scan on jobs
>     (cost=0.00..2684.85 rows=1)
>     (actual time=3.209..6.893 rows=50000)
>   ```
>
> - After `ANALYZE jobs;`, the guess is almost right:
>
>   ```text
>   Seq Scan on jobs
>     (cost=0.00..2686.00 rows=49975)
>     (actual time=2.915..5.595 rows=50000)
>   ```

For this small query the plan stays the same. In a larger one, the guess decides how tables are joined. A plan that is fine for 1 row can be terrible for 50,000.

PostgreSQL normally collects statistics by itself in the background, after enough rows have changed. Right after a large import, it may not have done so yet.

> [!key idea]
> Compare the two `rows` in each line of a plan. A difference of two or three times is normal. If it is a hundred times or more, run `ANALYZE` on the table before you try anything else.

> [!check]
> A plan says `rows=1`, and the actual rows are 50,000. What do you do first?
>
> - [ ] Create an index
> - [x] Run `ANALYZE` on the table
> - [ ] Buy a larger server
>
> The plan was chosen with wrong numbers. Correct them, then look at the plan again.

## Choosing an index

### Two columns, in the right order

The query does two things: it finds one account, and it wants the newest payments first. The index `(account_id, created_at)` is sorted the same way: by account, and by date within each account.

> [!example]
> Think of a phone book, sorted by last name and then by first name. It is great for "Santos", and for "Santos, Ben". It is little help for "everyone called Ben".

| Condition | Does `(account_id, created_at)` fit? |
|---|---|
| `account_id = 7` | Yes |
| `account_id = 7 AND created_at > '2025-12-01'` | Yes |
| `account_id = 7 ORDER BY created_at DESC` | Yes, read backward |
| `created_at > '2025-12-01'` | Poorly. The [first column is missing][pg-multicolumn] |

> [!key idea]
> A useful order is: first the columns that you compare with `=`, then the one that you sort by or compare with `<` and `>`.

An index on `account_id` alone would help a lot too. The database would find the 100 payments, then sort them. The second column saves the sort, and it lets `LIMIT` [stop early][pg-ordering]. That matters most for accounts with many payments.

### What is indexed already

- The **primary key** and every `UNIQUE` column [have an index][pg-unique-index]. Don't add another one.
- A **foreign key** [has none][pg-fk], unless you create it. Joins often look rows up through it, and deleting a store must check whether any charge still points to it.

### When the database ignores your index

| Reason | Example |
|---|---|
| Most rows match, so reading everything is cheaper | `amount > 60`, which is true for 99 of 100 payments here |
| The table is [small][pg-examine] | 50 rows that fit in one page |
| The column is hidden in a calculation | `account_id + 0 = 7` |

> [!caution]
> The last one is common with dates and text. `WHERE date(created_at) = '2025-12-01'` can't use the index on `created_at`. Compare the column itself:
>
> ```sql
> SELECT COUNT(*)
> FROM payments
> WHERE account_id = 7
>   AND created_at >= '2025-12-01'
>   AND created_at < '2025-12-02';
> ```

Both queries below ask for the payments of one day, and there is an index on `created_at`:

> [!compare]
> 1 December has 2,880 payments.
>
> - The column is inside a function. The database reads everything:
>
>   ```text
>   WHERE date(created_at) = '2025-12-01'
>
>   Seq Scan on payments
>     Rows Removed by Filter: 997120
>   Execution Time: 37.620 ms
>   ```
>
> - The column stands alone. The index leads straight to the day:
>
>   ```text
>   WHERE created_at >= '2025-12-01'
>     AND created_at <  '2025-12-02'
>
>   Index Scan using payments_created
>   Execution Time: 0.445 ms
>   ```

A sequential scan isn't a mistake in itself. For a small table, or a report over every row, it is the best plan.

> [!check]
> Which index fits `WHERE account_id = 7 ORDER BY created_at DESC`?
>
> - [ ] `(created_at, account_id)`
> - [ ] `(created_at)`
> - [x] `(account_id, created_at)`
>
> First the column that you compare with `=`, then the one that you sort by.

## What an index costs

- **Writes.** We added 200,000 payments to a table without indexes and to one with four. It took about 0.12 seconds and 1.2 seconds, so ten times as long. Your numbers will differ, but the direction won't.
- **Space.** The index above takes 30 MB. The table itself has 57 MB.
- **Building it.** A plain `CREATE INDEX` [blocks every write to the table][pg-create-index] until it is done. On a busy system, use `CONCURRENTLY`. It takes longer and lets writes continue:

```sql
CREATE INDEX CONCURRENTLY payments_created ON payments (created_at);
```

> [!caution]
> It can't run [inside a transaction][pg-create-index]. If it fails, it leaves an invalid index behind, which still slows down writes. Drop it and try again.

An index that no query uses still costs something. [Remove it][pg-index-intro], unless it [enforces a primary key or a `UNIQUE` rule][pg-unique-index].

> [!check]
> You need a new index on a table that is written to all day. What lets the writes go on?
>
> - [x] `CREATE INDEX CONCURRENTLY`
> - [ ] A plain `CREATE INDEX`
> - [ ] Building it inside a transaction
>
> A plain `CREATE INDEX` blocks writes until it is done. The concurrent one can't run inside a transaction.

## When an index isn't the answer

- **The query asks for too much.** A history without `LIMIT` gets slower for the most loyal customers. Load it page by page.
- **Too many queries.** One page that sends 100 small queries can be slow although each is fast. Count them, and load the rows together with a join.
- **It waits for someone.** An `UPDATE` on a row that another transaction has changed waits until that one ends. No index helps. [Changing data safely](/lessons/changing-data-safely) explains why.

### A hundred small queries

A page lists 100 stores with their latest payment. The code looks harmless:

> [!compare]
> Say that a trip to the database and back takes 2 milliseconds.
>
> - One query for the list, and one more for each store. That is 101 trips, so about 200 ms:
>
>   ```text
>   stores = SELECT * FROM stores
>
>   for each store:
>     SELECT * FROM payments
>     WHERE account_id = ?
>     ORDER BY created_at DESC
>     LIMIT 1
>   ```
>
> - One query for all of them. That is 2 trips, so about 4 ms and the work itself:
>
>   ```text
>   stores = SELECT * FROM stores
>
>   SELECT DISTINCT ON (account_id) *
>   FROM payments
>   WHERE account_id IN (?, ?, ...)
>   ORDER BY account_id,
>            created_at DESC
>   ```

`DISTINCT ON` is a [PostgreSQL extension][pg-distinct-on] that keeps the first row for each account. This problem hides well, because no single query is slow. It often comes from a library that loads related rows for you, one at a time. Count the queries of a page while you test it.

### Skipping is work too

Page 25,001 of a list is slow even with an index, because the database [has to pass every row that it skips][pg-offset]:

> [!compare]
> Read 20 payments from the middle of the list, newest first.
>
> - `OFFSET` reads 500,020 rows and returns 20. It took 65 ms:
>
>   ```sql
>   SELECT id, amount
>   FROM payments
>   ORDER BY id DESC
>   LIMIT 20 OFFSET 500000;
>   ```
>
> - Remember the last id of the page before, and continue from there. It took 0.08 ms:
>
>   ```sql
>   SELECT id, amount
>   FROM payments
>   WHERE id < 500001
>   ORDER BY id DESC
>   LIMIT 20;
>   ```

The second form can't jump to a page number. [Resource-oriented design](/lessons/resource-oriented-design) explains what that means for an API.

> [!check]
> One page sends 100 small queries, and each is fast. What helps?
>
> - [ ] An index for each query
> - [x] Loading the rows together with a join
> - [ ] A longer timeout
>
> The number of queries is the problem, not the speed of each one.

## Which query comes first?

The slowest query isn't always the one that hurts. A query that takes 26 milliseconds and runs all day can cost more than a report that takes 4 seconds:

| Query | Average | Runs each day | Total each day |
|---|---|---|---|
| Payment history | 26 ms | 40,000 | 1,040 seconds |
| Report for Finance | 4,000 ms | 10 | 40 seconds |
| Login | 1 ms | 90,000 | 90 seconds |

> [!key idea]
> Multiply the time by the number of runs. Start with the largest total. The report is annoying for one person, and the payment history slows down everybody.

The numbers in the table are invented. PostgreSQL can collect real ones:

- [`pg_stat_statements`][pg-stat-statements] counts the runs and adds up the time of every query. Someone must switch it on, and that needs a restart.
- [`log_min_duration_statement`][pg-log-slow] writes each query to the log that takes longer than you allow, for example 250 ms. It misses the fast ones that run very often.

```sql
SELECT calls, mean_exec_time, total_exec_time, query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 5;
```

> [!check]
> Query A takes 2 ms and runs 100,000 times a day. Query B takes 5 seconds and runs 10 times. Which one costs the database more?
>
> - [x] A
> - [ ] B
> - [ ] Both cost the same
>
> A needs 200 seconds in total, and B needs 50.

## A routine for slow queries

1. Find the exact query, with its real values. An account with 3 payments may be fast while one with 30,000 is slow.
2. Run `EXPLAIN ANALYZE` on data of a realistic size.
3. Look for many rows removed by a filter, and for a big difference between expected and real rows.
4. Change **one** thing.
5. Run it again and compare. Keep the index only if it helped.

### The routine once, with real numbers

Someone wants the sum of all payments on one day:

> [!steps]
> 1. **The exact query.**
>
>    ```sql
>    SELECT SUM(amount)
>    FROM payments
>    WHERE created_at >= '2025-12-01'
>      AND created_at <  '2025-12-02';
>    ```
>
> 2. **The plan.** It reads a million rows to keep 2,880.
>
>    ```text
>    Seq Scan on payments
>      Rows Removed by Filter: 997120
>    Execution Time: 26.593 ms
>    ```
>
> 3. **The guess.** The database expected 2,906 rows and found 2,880. That is close, so the statistics are fine.
> 4. **One change.** No index starts with `created_at`, so create one.
>
>    ```sql
>    CREATE INDEX CONCURRENTLY payments_created
>      ON payments (created_at);
>    ```
>
> 5. **The plan again.** Nothing is thrown away any more.
>
>    ```text
>    Index Scan using payments_created
>      (actual ... rows=2880)
>    Execution Time: 0.385 ms
>    ```
>
> 6. **The decision.** The query is about 70 times as fast. If it runs once a month, that may still not be worth an index that every payment has to update.

> [!check]
> You changed two things, and the query is faster. What went wrong?
>
> - [ ] Nothing, it is faster
> - [ ] You should have changed three
> - [x] You don't know which change helped
>
> Change one thing, run it again and compare.

## Trade-offs and limits

- **Reads and writes compete.** A table that is read often and rarely changed can carry more indexes than a log that gets a thousand rows a second.
- **One index can serve several queries.** `(account_id, created_at)` usually makes a separate index on `account_id` unnecessary.
- **Plans change.** The database decides again as the data grows. A query can become slow, or fast, without a change in the code.
- **There are other kinds of index**, for example for searching in text. This lesson is about the normal one, the B-tree.

> [!check]
> You have an index on `(account_id, created_at)`. Do you also need one on `account_id`?
>
> - [x] Usually not
> - [ ] Yes, always
> - [ ] Only if the table is small
>
> The first column of the index already serves that search.

## Common mistakes

- Adding indexes without looking at the plan.
- Testing with a few rows and expecting the same speed in production.
- Reading `cost` as milliseconds.
- Putting the sort column first and the `=` column second.
- Wrapping the column in a function, so that its index can't be used.
- Raising the timeout. The query still does the same work, and now it holds on for longer.
- Building an index on a busy table without `CONCURRENTLY`.
- Working on the slowest query instead of the one that costs the most in total.
- Sending one query for each row of a list.

## Summary

- A sequential scan reads every row, so it gets slower as the table grows.
- An index is a sorted list that leads straight to the rows.
- `EXPLAIN` shows the plan. `EXPLAIN ANALYZE` runs the query and shows real numbers.
- Put columns compared with `=` first in an index, then the one you sort by.
- Every index makes writes slower and takes space. Add one for a reason.
- If expected and real rows are far apart, run `ANALYZE` first.
- Time multiplied by the number of runs shows which query to fix first.
- Many small queries and large offsets are slow for reasons that an index can't fix.

## Exercises

1. A plan says `Seq Scan on stores`, and the table has 12 rows. Should you add an index?
2. A plan says `Rows Removed by Filter: 4999990` and `rows=10`. What do you suspect?
3. Which index fits `WHERE status = 'failed' ORDER BY created_at DESC LIMIT 50`?
4. You have an index on `(account_id, created_at)`. A new report asks for all payments of last week, for every account. Does the index help?
5. A colleague wants to add an index on each of the 12 columns of `payments`, "to be safe". What do you answer?
6. Query A takes 800 ms and runs 50 times a day. Query B takes 12 ms and runs 30,000 times. Which do you look at first?
7. A nightly import adds two million rows. Every morning the first report is very slow, and by noon it is fast again, without any change. What do you suspect, and what do you try?

### Answers

1. **No.** Reading 12 rows is as fast as it gets. The database would probably ignore the index.
2. **A missing index.** It read five million rows to find 10. Look at the column in `Filter`.
3. **`(status, created_at)`.** The `=` column comes first, then the one you sort by.
4. **Hardly.** The rows are sorted by account first, so last week's payments are spread over the whole index. An index on `created_at` would fit, if the report runs often enough to be worth it.
5. **Each one slows down every payment**, and most would never be used. Start from the slow queries and their plans.
6. **Query B.** It costs 360 seconds a day, and A costs 40. If someone waits for A each time, it may still deserve a look afterwards.
7. **Old statistics.** After the import, the database still plans for the smaller table, until it collects statistics in the background. Compare expected and real rows in the morning plan, and run `ANALYZE` at the end of the import. Another possible reason is that the data must first come from disk, so check before you decide.

## References

All sources were opened on 27 December 2026. The plans and times were measured on PostgreSQL 18.7 on the same day. The sources behind the newest parts were opened on 30 December 2026. The newer measurements were made on that day, also on PostgreSQL 18.7, so their times differ slightly.

**Product documentation**

- PostgreSQL: [Introduction to indexes][pg-index-intro], [Multicolumn indexes][pg-multicolumn], [Indexes and ORDER BY][pg-ordering], [Unique indexes][pg-unique-index] and [Examining index usage][pg-examine]
- PostgreSQL: [Using EXPLAIN][pg-explain], with [EXPLAIN ANALYZE][pg-explain-analyze], and the [EXPLAIN command][pg-explain-ref]
- PostgreSQL: [CREATE INDEX][pg-create-index], [ANALYZE][pg-analyze] and [Foreign keys][pg-fk]
- PostgreSQL: [Statistics used by the planner][pg-stats], [LIMIT and OFFSET][pg-offset] and [DISTINCT ON][pg-distinct-on]
- PostgreSQL: [pg_stat_statements][pg-stat-statements] and [log_min_duration_statement][pg-log-slow]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Why Your Database Query Is Slow: Indexes and EXPLAIN](https://www.youtube.com/watch?v=22CFhPV07t8), TechWhistle, 9 min
- [SQL Indexes Explained: Why Your Query Is Still Slow](https://www.youtube.com/watch?v=uHo5g_Zff0w), StarCode Kh, 8 min
- [Advanced SQL Query Optimization](https://www.youtube.com/watch?v=Qzq3ykoZaDA), Manish Sharma, 16 min

[pg-index-intro]: https://www.postgresql.org/docs/current/indexes-intro.html
[pg-multicolumn]: https://www.postgresql.org/docs/current/indexes-multicolumn.html
[pg-ordering]: https://www.postgresql.org/docs/current/indexes-ordering.html
[pg-unique-index]: https://www.postgresql.org/docs/current/indexes-unique.html
[pg-examine]: https://www.postgresql.org/docs/current/indexes-examine.html
[pg-explain]: https://www.postgresql.org/docs/current/using-explain.html#USING-EXPLAIN-BASICS
[pg-explain-analyze]: https://www.postgresql.org/docs/current/using-explain.html#USING-EXPLAIN-ANALYZE
[pg-explain-ref]: https://www.postgresql.org/docs/current/sql-explain.html
[pg-create-index]: https://www.postgresql.org/docs/current/sql-createindex.html#SQL-CREATEINDEX-CONCURRENTLY
[pg-analyze]: https://www.postgresql.org/docs/current/sql-analyze.html
[pg-fk]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK
[pg-stats]: https://www.postgresql.org/docs/current/planner-stats.html
[pg-offset]: https://www.postgresql.org/docs/current/queries-limit.html
[pg-distinct-on]: https://www.postgresql.org/docs/current/sql-select.html#SQL-DISTINCT
[pg-stat-statements]: https://www.postgresql.org/docs/current/pgstatstatements.html
[pg-log-slow]: https://www.postgresql.org/docs/current/runtime-config-logging.html#GUC-LOG-MIN-DURATION-STATEMENT
