# Why is it slow?

**After this lesson you can:**

- explain why a query gets slower as its table grows
- read the important parts of a query plan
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

> [!check]
> One page sends 100 small queries, and each is fast. What helps?
>
> - [ ] An index for each query
> - [x] Loading the rows together with a join
> - [ ] A longer timeout
>
> The number of queries is the problem, not the speed of each one.

## A routine for slow queries

1. Find the exact query, with its real values. An account with 3 payments may be fast while one with 30,000 is slow.
2. Run `EXPLAIN ANALYZE` on data of a realistic size.
3. Look for many rows removed by a filter, and for a big difference between expected and real rows.
4. Change **one** thing.
5. Run it again and compare. Keep the index only if it helped.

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

## Summary

- A sequential scan reads every row, so it gets slower as the table grows.
- An index is a sorted list that leads straight to the rows.
- `EXPLAIN` shows the plan. `EXPLAIN ANALYZE` runs the query and shows real numbers.
- Put columns compared with `=` first in an index, then the one you sort by.
- Every index makes writes slower and takes space. Add one for a reason.

## Exercises

1. A plan says `Seq Scan on stores`, and the table has 12 rows. Should you add an index?
2. A plan says `Rows Removed by Filter: 4999990` and `rows=10`. What do you suspect?
3. Which index fits `WHERE status = 'failed' ORDER BY created_at DESC LIMIT 50`?
4. You have an index on `(account_id, created_at)`. A new report asks for all payments of last week, for every account. Does the index help?
5. A colleague wants to add an index on each of the 12 columns of `payments`, "to be safe". What do you answer?

### Answers

1. **No.** Reading 12 rows is as fast as it gets. The database would probably ignore the index.
2. **A missing index.** It read five million rows to find 10. Look at the column in `Filter`.
3. **`(status, created_at)`.** The `=` column comes first, then the one you sort by.
4. **Hardly.** The rows are sorted by account first, so last week's payments are spread over the whole index. An index on `created_at` would fit, if the report runs often enough to be worth it.
5. **Each one slows down every payment**, and most would never be used. Start from the slow queries and their plans.

## References

All sources were opened on 27 December 2026. The plans and times were measured on PostgreSQL 18.7 on the same day.

**Product documentation**

- PostgreSQL: [Introduction to indexes][pg-index-intro], [Multicolumn indexes][pg-multicolumn], [Indexes and ORDER BY][pg-ordering], [Unique indexes][pg-unique-index] and [Examining index usage][pg-examine]
- PostgreSQL: [Using EXPLAIN][pg-explain], with [EXPLAIN ANALYZE][pg-explain-analyze], and the [EXPLAIN command][pg-explain-ref]
- PostgreSQL: [CREATE INDEX][pg-create-index], [ANALYZE][pg-analyze] and [Foreign keys][pg-fk]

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
