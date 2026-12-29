# Reading the right rows

**After this lesson you can:**

- read a table and say what its primary key is for
- write a `SELECT` that returns only the rows and columns you need
- find missing values without being caught out by `NULL`
- ask for the newest or largest rows in a reliable order

**Before you start:** you need to be able to read simple code. No database experience is needed.

## The essentials

Support sends you a message: "A store says some customers haven't paid. Can you list the unpaid charges?" The answer is in the database.

> [!definition]
> A database keeps data in **tables**. Each **row** is one thing, here one charge. Each **column** is one fact about it. This is the table `charges`:
>
> | id | store | amount | created_at | paid_at |
> |---|---|---|---|---|
> | 1 | Mabini Mart | 250 | 2026-12-01 09:15 | 2026-12-01 09:16 |
> | 2 | Rizal Bakery | 120 | 2026-12-01 10:02 | `NULL` |
> | 3 | Mabini Mart | 980 | 2026-12-02 14:40 | `NULL` |
> | 4 | Luna Pharmacy | 430 | 2026-12-03 08:05 | 2026-12-03 08:30 |
> | 5 | Mabini Mart | 75 | 2026-12-03 17:55 | 2026-12-03 17:55 |

> [!definition]
> The column `id` is the **primary key**. Its value is different in every row and is never missing, so it [points to exactly one row][pg-pk]. Two charges can have the same store and amount, but never the same `id`.

You read a table with `SELECT`:

```sql
SELECT id, store, amount
FROM charges
WHERE store = 'Mabini Mart';
```

- `SELECT` chooses the **columns**.
- `FROM` names the **table**.
- `WHERE` chooses the **rows**. A row is [kept only if the condition is true][pg-where].

Text goes in [single quotes][pg-strings].

> [!definition]
> Now the unpaid charges. A charge that nobody has paid has no payment time. SQL writes "no value here" as **`NULL`**. It isn't zero, and it isn't empty text. It means "unknown", so you can't compare it with `=`. You [test it with `IS NULL`][pg-compare]:
>
> ```sql
> SELECT id, store, amount
> FROM charges
> WHERE paid_at IS NULL;
> ```

> [!caution]
> This returns charges 2 and 3. With `paid_at = NULL` you get **no rows and no error**, which looks like "everyone has paid".

Last, the order. A table has no order you can rely on. Without `ORDER BY`, rows come back in [whatever order is fastest][pg-select]. Say what you want:

```sql
SELECT id, store, amount, created_at
FROM charges
ORDER BY created_at DESC
LIMIT 3;
```

`DESC` means largest or newest first. `LIMIT 3` keeps [at most 3 rows][pg-limit]. This returns charges 5, 4 and 3.

That is enough for the quick check. The rest of the lesson shows where these queries go wrong.

## Choosing columns

`SELECT *` means every column. It is handy while you explore. In application code, name the columns you use:

```sql
SELECT id, amount FROM charges;
```

A new column then doesn't silently travel to the app, and a reader sees what the code depends on.

> [!example]
> You can rename a column in the result with `AS`, and calculate new ones:
>
> ```sql
> SELECT id, amount * 100 AS amount_in_centavos
> FROM charges;
> ```

This changes only what you see. The stored values stay the same.

> [!check]
> What does `SELECT amount * 100 AS centavos FROM charges` change in the table?
>
> - [x] Nothing
> - [ ] It multiplies every amount by 100
> - [ ] It adds a column `centavos`
>
> It changes only what you see. The stored values stay the same.

## Combining conditions

| You want | Write |
|---|---|
| Both must be true | `amount > 100 AND store = 'Mabini Mart'` |
| Either may be true | `store = 'Rizal Bakery' OR store = 'Luna Pharmacy'` |
| One of a list | `store IN ('Rizal Bakery', 'Luna Pharmacy')` |
| A range, [both ends included][pg-compare] | `amount BETWEEN 100 AND 500` |
| Text that starts with | `store LIKE 'Mabini%'` |

In `LIKE`, `%` stands for [any number of characters][pg-like] and `_` for exactly one.

### AND comes before OR

`AND` [binds more tightly than `OR`][pg-precedence], as multiplication does before addition. Suppose you want the unpaid charges of two stores:

```sql
SELECT id FROM charges
WHERE store = 'Mabini Mart' OR store = 'Rizal Bakery' AND paid_at IS NULL;
```

> [!caution]
> The database reads this as "every Mabini Mart charge, **or** the unpaid Rizal Bakery ones". It returns 1, 2, 3 and 5, including two that were paid. Add parentheses:

```sql
SELECT id FROM charges
WHERE (store = 'Mabini Mart' OR store = 'Rizal Bakery') AND paid_at IS NULL;
```

Now you get 2 and 3.

> [!check]
> How does the database read `A OR B AND C`?
>
> - [ ] `(A OR B) AND C`
> - [x] `A OR (B AND C)`
> - [ ] From left to right
>
> `AND` binds more tightly than `OR`. Parentheses make it say what you mean.

## NULL has three answers

A condition can be true, false or [unknown][pg-logic]. Comparing anything with `NULL` gives unknown, and `WHERE` keeps only what is true.

| Condition on a row where `paid_at` is `NULL` | Result | Row kept? |
|---|---|---|
| `paid_at = NULL` | Unknown | No |
| `paid_at <> NULL` | Unknown | No |
| `paid_at > '2026-12-02'` | Unknown | No |
| `NOT (paid_at > '2026-12-02')` | Unknown | No |
| `paid_at IS NULL` | True | Yes |
| `paid_at IS NOT NULL` | False | No |

> [!key idea]
> The fourth line surprises people. The opposite of "unknown" is still "unknown". So these two queries **don't add up to the whole table**:
>
> ```sql
> SELECT id FROM charges WHERE paid_at > '2026-12-02';        -- 4 and 5
> SELECT id FROM charges WHERE NOT (paid_at > '2026-12-02');  -- 1 only
> ```

Charges 2 and 3 are in neither. If you want them, say so:

```sql
SELECT id FROM charges
WHERE paid_at > '2026-12-02' OR paid_at IS NULL;
```

A column can be declared `NOT NULL`, and then it always has a value. A primary key is [always `NOT NULL`][pg-pk]. For every other column, check before you trust your condition.

> [!check]
> A charge has no `paid_at`. Does `WHERE NOT (paid_at > '2026-12-02')` return it?
>
> - [ ] Yes, it was not paid after that date
> - [ ] Only with `ORDER BY`
> - [x] No, the result is unknown
>
> The opposite of unknown is still unknown, and `WHERE` keeps only what is true.

## Sorting and limiting

`ORDER BY` sorts from smallest to largest (`ASC`) unless you say `DESC`. You can sort by several columns. The second one decides between rows that tie on the first:

```sql
SELECT id, store, amount
FROM charges
ORDER BY store, amount DESC;
```

### Where NULL sorts

> [!caution]
> PostgreSQL sorts `NULL` [as larger than any value][pg-order]. So `ORDER BY paid_at DESC` puts the **unpaid** charges first, not the most recent payment. Two ways to get what you meant:
>
> ```sql
> SELECT id, paid_at FROM charges ORDER BY paid_at DESC NULLS LAST;
>
> SELECT id, paid_at FROM charges WHERE paid_at IS NOT NULL ORDER BY paid_at DESC;
> ```

Other databases may place `NULL` differently.

### LIMIT needs a full order

If two rows have the same `created_at`, the database may return them either way round, so `LIMIT 1` could pick either. Add a column that never ties, usually the primary key:

```sql
SELECT id, store, amount
FROM charges
ORDER BY created_at DESC, id DESC
LIMIT 1;
```

> [!key idea]
> The PostgreSQL manual asks for [an order that is unique][pg-limit] whenever you use `LIMIT`.

> [!check]
> Why add `id DESC` after `ORDER BY created_at DESC` when you use `LIMIT 1`?
>
> - [x] To decide between rows with the same time
> - [ ] To make the query faster
> - [ ] To leave out rows with `NULL`
>
> Without it, the database may return either of two rows that tie.

## Trade-offs and limits

- **This is one table.** Real data is spread over several, such as charges, customers and stores. Joining them is the next lesson.
- **SQL differs between databases.** The examples here are for PostgreSQL. The basics carry over, but details such as sorting `NULL` may not.
- **`NULL` is sometimes the right choice.** "Not paid yet" has no time to store. A made-up date such as 1900-01-01 would be worse, because queries would treat it as real.
- **Reading is not free.** On a large table, a query can be slow even when it returns few rows. A later lesson covers why.

> [!check]
> A charge is not paid yet. What should `paid_at` hold?
>
> - [ ] 1900-01-01
> - [x] `NULL`
> - [ ] The time of the charge
>
> A made-up date would be treated as real. `NULL` says that there is no value.

## Common mistakes

- Writing `= NULL` instead of `IS NULL`.
- Using `==`. SQL compares with a single `=`.
- Putting text in double quotes. In PostgreSQL, [double quotes name a table or column][pg-identifiers].
- Mixing `AND` and `OR` without parentheses.
- Expecting rows in the order they were added.
- Using `LIMIT` without `ORDER BY` to get "the latest".
- Trusting an empty result. It can mean that nothing matches, or that the condition can never be true.

## Summary

- A table has rows and columns. The primary key identifies one row.
- `SELECT` picks columns, `FROM` the table and `WHERE` the rows.
- `NULL` means no value. Test it with `IS NULL` or `IS NOT NULL`.
- `AND` comes before `OR`. Use parentheses.
- Only `ORDER BY` gives an order. Use it with `LIMIT`, and break ties with the primary key.

## Exercises

All of them use the five charges above.

1. Write a query for the store and amount of every charge over 200, largest first.
2. A report uses `WHERE paid_at <> NULL` to list the paid charges. What does it return, and what should it say?
3. Which rows does `WHERE amount < 100 OR amount > 400 AND paid_at IS NULL` return?
4. A screen shows "your last payment" with `ORDER BY paid_at DESC LIMIT 1`. What goes wrong?
5. A colleague says `SELECT * FROM charges` always lists the oldest charge first, because it did every time they tried. What do you answer?

### Answers

1. `SELECT store, amount FROM charges WHERE amount > 200 ORDER BY amount DESC;` It returns 980, 430 and 250.
2. **No rows.** Every comparison with `NULL` is unknown. It should say `WHERE paid_at IS NOT NULL`.
3. **Charges 3 and 5.** `AND` is applied first, so the query asks for amounts under 100, or unpaid amounts over 400.
4. **It shows an unpaid charge**, because `NULL` sorts first in descending order. Add `WHERE paid_at IS NOT NULL`, and `id DESC` to break ties.
5. **It isn't promised.** The order can change as the table is updated or grows. Add `ORDER BY created_at, id`.

## References

All sources were opened on 27 December 2026.

**Product documentation**

- PostgreSQL: [SELECT][pg-select], [Table expressions][pg-where], [Sorting rows][pg-order] and [LIMIT and OFFSET][pg-limit]
- PostgreSQL: [Comparison functions and operators][pg-compare], [Logical operators][pg-logic] and [Pattern matching][pg-like]
- PostgreSQL: [Constraints][pg-pk] and [Lexical structure][pg-strings]

[pg-pk]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-PRIMARY-KEYS
[pg-select]: https://www.postgresql.org/docs/current/sql-select.html
[pg-where]: https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-WHERE
[pg-strings]: https://www.postgresql.org/docs/current/sql-syntax-lexical.html#SQL-SYNTAX-STRINGS
[pg-identifiers]: https://www.postgresql.org/docs/current/sql-syntax-lexical.html#SQL-SYNTAX-IDENTIFIERS
[pg-precedence]: https://www.postgresql.org/docs/current/sql-syntax-lexical.html#SQL-PRECEDENCE
[pg-compare]: https://www.postgresql.org/docs/current/functions-comparison.html
[pg-logic]: https://www.postgresql.org/docs/current/functions-logical.html
[pg-like]: https://www.postgresql.org/docs/current/functions-matching.html#FUNCTIONS-LIKE
[pg-order]: https://www.postgresql.org/docs/current/queries-order.html
[pg-limit]: https://www.postgresql.org/docs/current/queries-limit.html
