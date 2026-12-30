# Joining tables

**After this lesson you can:**

- follow a foreign key from one table to another
- write a `JOIN` with the right condition and short aliases
- choose between `JOIN` and `LEFT JOIN`
- explain why a join can make a total too big, and fix it
- follow a relationship through a linking table
- prove that a total is right before someone else finds the mistake

**Before you start:** read [Reading the right rows](/lessons/reading-the-right-rows), or know `SELECT`, `WHERE` and `NULL`.

## The essentials

Finance sends you a message: "Mabini Mart sold for 1,305 pesos, but your report says 2,285." No charge is wrong. The query is.

The store names used to be in the table `charges`. Now each store has its own row in `stores`, so a name is saved only once:

| id | name |
|---|---|
| 1 | Mabini Mart |
| 2 | Rizal Bakery |
| 3 | Luna Pharmacy |
| 4 | Quiapo Books |

A row in `charges` keeps only the store's `id`:

| id | store_id | amount |
|---|---|---|
| 1 | 1 | 250 |
| 2 | 2 | 120 |
| 3 | 1 | 980 |
| 4 | 3 | 430 |
| 5 | 1 | 75 |

> [!definition]
> The column `store_id` is a **foreign key**. Its values [must match a row in another table][pg-fk], here the primary key of `stores`. Charge 3 has `store_id` 1, so it belongs to Mabini Mart.

`JOIN` puts the matching rows side by side. `ON` says what counts as a match:

```sql
SELECT c.id, s.name, c.amount
FROM charges AS c
JOIN stores AS s ON c.store_id = s.id;
```

You get all five charges, each with the name of its store.

> [!definition]
> `c` and `s` are **aliases**: [short names for the tables][pg-alias] in this query. Both tables have a column called `id`, so you must say which one you mean: `c.id` or `s.id`.

Now the wrong total. Some charges were partly refunded. One charge can have **several** refunds:

| id | charge_id | amount |
|---|---|---|
| 1 | 3 | 100 |
| 2 | 3 | 50 |
| 3 | 4 | 30 |

A join returns [one row for each matching pair][pg-join]. Charge 3 has two refunds, so it comes back twice:

```sql
SELECT c.id, c.amount, r.amount AS refund
FROM charges AS c
JOIN refunds AS r ON r.charge_id = c.id;
```

| id | amount | refund |
|---|---|---|
| 3 | 980 | 100 |
| 3 | 980 | 50 |
| 4 | 430 | 30 |

`SUM` adds up a column. It adds **every row it is given**, so 980 is counted twice. That is Finance's problem: 1,305 + 980 = 2,285.

> [!key idea]
> **Before you add anything up, ask: can one row match several rows on the other side?**

That is enough for the quick check. The rest of the lesson shows how to fix the total, and how to keep rows that have no match.

## Follow a join row by row

A join looks like magic until you do one by hand. Take each charge and look for refunds with its id:

> [!steps]
> 1. **Charge 1.** No refund has `charge_id` 1. There is no pair, so a plain `JOIN` returns nothing for it.
> 2. **Charge 2.** The same: nothing.
> 3. **Charge 3.** Refunds 1 and 2 match. That makes two pairs, so two rows, and each carries the full amount.
>
>    | charge | amount | refund |
>    |---|---|---|
>    | 3 | 980 | 100 |
>    | 3 | 980 | 50 |
>
> 4. **Charge 4.** One refund matches: one row.
>
>    | charge | amount | refund |
>    |---|---|---|
>    | 4 | 430 | 30 |
>
> 5. **Charge 5.** Nothing.

Five charges went in, and three rows came out. Two things happened at the same time: charges without a refund disappeared, and charge 3 was repeated. This is why the number of rows alone proves nothing. It could even be right by accident.

> [!key idea]
> For every join, ask two questions. How **few** rows can match: none, or always one? How **many** can match: one, or several? "None" loses rows, and "several" repeats them.

### When you only ask whether

Often you don't want the refunds at all. You only want to know **whether** a charge has one. Then a join is the wrong tool:

> [!compare]
> List the charges that were refunded.
>
> - A join returns charge 3 twice:
>
>   ```sql
>   SELECT c.id
>   FROM charges AS c
>   JOIN refunds AS r
>     ON r.charge_id = c.id;
>   -- 3, 3 and 4
>   ```
>
> - `EXISTS` asks a yes or no question:
>
>   ```sql
>   SELECT c.id
>   FROM charges AS c
>   WHERE EXISTS (
>     SELECT 1 FROM refunds AS r
>     WHERE r.charge_id = c.id
>   );
>   -- 3 and 4
>   ```

`EXISTS` is true when the subquery [returns at least one row][pg-exists]. It can't repeat a charge, however many refunds there are. `SELECT 1` is a habit: the value doesn't matter, only whether there is a row. `NOT EXISTS` finds the charges without a refund.

> [!check]
> A charge has four refunds. How often does it appear with `JOIN refunds`, and how often with `EXISTS`?
>
> - [ ] Once and once
> - [x] Four times and once
> - [ ] Four times and four times
>
> A join returns one row for each pair. `EXISTS` only decides whether the charge stays.

## When a total is too big

> [!example]
> This is the query behind the report:
>
> ```sql
> SELECT SUM(c.amount) AS sales, SUM(r.amount) AS refunded
> FROM charges AS c
> LEFT JOIN refunds AS r ON r.charge_id = c.id
> WHERE c.store_id = 1;
> ```
>
> It returns sales of 2,285 and refunds of 150. The refunds are right and the sales are not. There is no error, because the database did what it was asked.

`LEFT JOIN` also keeps the charges without refunds. The next section explains it.

### Find it

Look at the rows before you add them up. Replace the sums with the columns:

```sql
SELECT c.id, c.amount, r.amount AS refund
FROM charges AS c
LEFT JOIN refunds AS r ON r.charge_id = c.id
WHERE c.store_id = 1
ORDER BY c.id, r.id;
```

You get four rows for three charges. A repeated `c.id` is the sign to look for.

### Fix it

> [!key idea]
> Make sure that each charge can match **at most one row**. Add up the refunds of each charge first, then join the result:

```sql
SELECT SUM(c.amount) AS sales, SUM(r.refunded) AS refunded
FROM charges AS c
LEFT JOIN (
  SELECT charge_id, SUM(amount) AS refunded
  FROM refunds
  GROUP BY charge_id
) AS r ON r.charge_id = c.id
WHERE c.store_id = 1;
```

Now sales are 1,305 and refunds are 150.

> [!definition]
> The part in parentheses is a **subquery**, a query whose result is used like a table. `GROUP BY charge_id` [makes one row for each charge that has refunds][pg-group], so charge 3 has one row with 150.

If you don't need the refunds, don't join them at all.

### Why DISTINCT is not a fix

> [!caution]
> `SUM(DISTINCT c.amount)` also gives 1,305 here, but only by luck. It adds each different **amount** once, not each charge once. As soon as Mabini Mart has two charges of 250, one of them is lost.

> [!check]
> A charge has two refunds. How do you keep its amount from being counted twice?
>
> - [ ] Use `SUM(DISTINCT c.amount)`
> - [x] Add up the refunds of each charge first, then join
> - [ ] Use `JOIN` instead of `LEFT JOIN`
>
> Each charge then matches at most one row. `DISTINCT` would lose two charges of the same amount.

## Rows without a match

Quiapo Books has no charges yet. A plain `JOIN`, also called an **inner join**, drops every row without a match. So a list of stores with their charges would leave Quiapo Books out.

> [!definition]
> A `LEFT JOIN` [keeps every row of the left table][pg-tutorial-join], the one before the words `LEFT JOIN`. Where there is no match, the columns of the other table are `NULL`:
>
> ```sql
> SELECT s.name, c.id AS charge
> FROM stores AS s
> LEFT JOIN charges AS c ON c.store_id = s.id
> ORDER BY s.id, c.id;
> ```
>
> | name | charge |
> |---|---|
> | Mabini Mart | 1 |
> | Mabini Mart | 3 |
> | Mabini Mart | 5 |
> | Rizal Bakery | 2 |
> | Luna Pharmacy | 4 |
> | Quiapo Books | `NULL` |

That gives you a way to find what is **missing**. This lists the stores without charges:

```sql
SELECT s.name
FROM stores AS s
LEFT JOIN charges AS c ON c.store_id = s.id
WHERE c.id IS NULL;
```

### WHERE can undo a LEFT JOIN

You want every store, with its charges over 200 if it has any. This looks right:

```sql
SELECT s.name, c.amount
FROM stores AS s
LEFT JOIN charges AS c ON c.store_id = s.id
WHERE c.amount > 200;
```

> [!caution]
> Rizal Bakery and Quiapo Books are missing. `WHERE` [runs after the join][pg-join]. For Quiapo Books, `c.amount` is `NULL`, so the condition is unknown and the row is dropped. Put the condition in `ON` instead:

```sql
SELECT s.name, c.amount
FROM stores AS s
LEFT JOIN charges AS c ON c.store_id = s.id AND c.amount > 200
ORDER BY s.id, c.id;
```

Now all four stores are there. Rizal Bakery and Quiapo Books have `NULL`.

> [!check]
> You want every store, with only its charges over 200. Where does `c.amount > 200` go?
>
> - [x] In `ON`
> - [ ] In `WHERE`
> - [ ] Either, the result is the same
>
> In `WHERE`, it would drop the stores whose amount is `NULL`.

## The wrong condition

The database can't tell that a condition makes no sense. This one compares two columns that are both called `id`:

```sql
SELECT c.id, s.name
FROM charges AS c
JOIN stores AS s ON c.id = s.id;
```

It says that charge 3 belongs to Luna Pharmacy. It belongs to Mabini Mart. Charge 5 is missing, because no store has the id 5.

> [!caution]
> With no condition at all, every row is paired with every other row. This is called a [cross join][pg-join]:
>
> ```sql
> SELECT COUNT(*) FROM charges CROSS JOIN stores;
> ```

It counts 5 × 4 = 20 rows. The older style `FROM charges, stores` does the same when you forget the condition in `WHERE`. `JOIN` is safer, because PostgreSQL refuses it without a condition.

| What you see | Likely cause |
|---|---|
| Far too many rows | No condition, or only part of one |
| Some rows repeated | One row matches several on the other side |
| Rows missing | An inner join, or a `WHERE` that undoes a `LEFT JOIN` |
| The right number of rows, but wrong names | The wrong columns are compared |

> [!check]
> 5 charges and 4 stores are joined without a condition. How many rows come back?
>
> - [ ] 5
> - [ ] 9
> - [x] 20
>
> Every row is paired with every other row: 5 × 4.

## Many on both sides

A charge belongs to one store, so a column in `charges` is enough. But a store can have several owners, and an owner can have several stores. No single column can hold that. It needs a table of its own, with one row for each connection.

> [!definition]
> A **linking table** holds pairs of ids. Here, `owners` has Ana Cruz (1) and Ben Santos (2), and `store_owners` says who owns what:
>
> | store_id | owner_id |
> |---|---|
> | 1 | 1 |
> | 1 | 2 |
> | 2 | 1 |
> | 3 | 2 |

To get from a store to its owners, take two steps, so two joins:

```sql
SELECT s.name AS store, o.name AS owner
FROM stores AS s
JOIN store_owners AS so ON so.store_id = s.id
JOIN owners AS o ON so.owner_id = o.id
ORDER BY s.id, o.id;
```

| store | owner |
|---|---|
| Mabini Mart | Ana Cruz |
| Mabini Mart | Ben Santos |
| Rizal Bakery | Ana Cruz |
| Luna Pharmacy | Ben Santos |

Mabini Mart appears twice, and that is right: it has two owners. Read long queries like this one join at a time, and ask the two questions at each step.

### Two right totals that don't add up

How much did each owner's stores sell?

```sql
SELECT o.name, SUM(c.amount) AS sales
FROM owners AS o
JOIN store_owners AS so ON so.owner_id = o.id
JOIN charges AS c ON c.store_id = so.store_id
GROUP BY o.id, o.name
ORDER BY o.id;
```

| name | sales |
|---|---|
| Ana Cruz | 1425 |
| Ben Santos | 1735 |

> [!caution]
> Both lines are right, and their sum is not. 1,425 + 1,735 = 3,160, but all stores together sold for 1,855. Mabini Mart's 1,305 is in both lines, because it belongs to both owners. If a report shows such lines, don't put a total below them, or calculate it from `charges` alone.

> [!check]
> A student can take many courses, and a course has many students. Where do you save who takes what?
>
> - [ ] In a column of `students`
> - [ ] In a column of `courses`
> - [x] In a table with a student id and a course id
>
> One column holds one value. A linking table has one row for each connection.

## Totals for every store

`GROUP BY` makes one row for each group, and `SUM` and `COUNT` then work inside each group:

```sql
SELECT s.name, COUNT(c.id) AS charges, COALESCE(SUM(c.amount), 0) AS sales
FROM stores AS s
LEFT JOIN charges AS c ON c.store_id = s.id
GROUP BY s.id, s.name
ORDER BY sales DESC, s.id;
```

| name | charges | sales |
|---|---|---|
| Mabini Mart | 3 | 1305 |
| Luna Pharmacy | 1 | 430 |
| Rizal Bakery | 1 | 120 |
| Quiapo Books | 0 | 0 |

Three details matter:

- `COUNT(c.id)` counts [only values that aren't `NULL`][pg-aggregate]. `COUNT(*)` counts rows, so Quiapo Books would get 1.
- The sum of no values is [`NULL`, not 0][pg-aggregate]. `COALESCE` replaces `NULL` with the next value, here 0.
- Group by the store's `id`, not only its name. Two stores may have the same name.

> [!check]
> Quiapo Books has no charges. What does `COUNT(c.id)` give for it after a `LEFT JOIN`?
>
> - [ ] 1
> - [x] 0
> - [ ] `NULL`
>
> `COUNT(c.id)` counts only values that aren't `NULL`. `COUNT(*)` would count the row and give 1.

## Prove that a total is right

Finance found the mistake because they had a second number. You can have one too. Ask the same question in a simpler way, and compare:

> [!steps]
> 1. **Add up the table alone.** No join, so nothing can be repeated.
>
>    ```sql
>    SELECT SUM(amount)
>    FROM charges;
>    -- 1855
>    ```
>
> 2. **Add up the same column after the join.** The difference is 980.
>
>    ```sql
>    SELECT SUM(c.amount)
>    FROM charges AS c
>    LEFT JOIN refunds AS r
>      ON r.charge_id = c.id;
>    -- 2835
>    ```
>
> 3. **Find the repeated rows.** `HAVING` [chooses groups][pg-group], as `WHERE` chooses rows.
>
>    ```sql
>    SELECT c.id, COUNT(*) AS times
>    FROM charges AS c
>    LEFT JOIN refunds AS r
>      ON r.charge_id = c.id
>    GROUP BY c.id
>    HAVING COUNT(*) > 1;
>    -- charge 3, 2 times
>    ```
>
> 4. **Fix the query**, and compare again. With the refunds added up first, sales are 1,855.
> 5. **Keep the check.** Run both queries each time the report is made, and stop the report when they differ.

A plain `JOIN` hides rows as well, so its total can be too small. Comparing with the table alone finds both mistakes.

> [!check]
> The sum after a join is higher than the sum of the table alone. What is the most likely reason?
>
> - [x] Some rows are repeated
> - [ ] Some rows are missing
> - [ ] The table has no primary key
>
> Missing rows make a sum smaller, at least when all amounts are positive. Repeated rows make it larger.

## What a foreign key does for you

> [!example]
> You can join any two columns. A foreign key is a rule for the **data**. It makes the database refuse a charge for a store that doesn't exist:
>
> ```sql
> INSERT INTO charges (id, store_id, amount) VALUES (6, 9, 300);
> ```
>
> ```text
> ERROR:  insert or update on table "charges" violates foreign key constraint "charges_store_id_fkey"
> DETAIL:  Key (store_id)=(9) is not present in table "stores".
> ```

It also refuses to delete a store that still has charges, [unless you chose another rule][pg-fk]. Without a foreign key, such a charge would stay behind, and an inner join would silently leave it out of every report.

- A foreign key [may be `NULL`][pg-fk], unless you also declare it `NOT NULL`. An inner join drops those rows.
- PostgreSQL [doesn't create an index][pg-fk] on the foreign key column for you. [Why is it slow?](/lessons/why-is-it-slow) shows why that matters.

> [!check]
> You add a charge for store 9, which does not exist. What does the foreign key do?
>
> - [x] It makes the database refuse the charge
> - [ ] It creates store 9
> - [ ] It saves the charge without a store
>
> The value must match a row in `stores`.

## Trade-offs and limits

- **More tables mean more joins.** In return, each fact is saved once. A store that changes its name changes one row.
- **Sometimes a copy is right.** A receipt should show the store's name on the day of the sale, even if it changes later. That is a different fact, so it may have its own column.
- **Two small queries can be clearer than one big join.** One for the sales and one for the refunds can't inflate each other.
- **There are other joins.** `RIGHT JOIN` and `FULL JOIN` keep unmatched rows of the other table, or of both. You will need them less often.

> [!check]
> A receipt must show the store's name on the day of the sale. Where does the name belong?
>
> - [ ] Only in `stores`
> - [x] In a column of the receipt's own
> - [ ] In the foreign key
>
> The name on that day is a different fact from the name today.

## Common mistakes

- Joining `id` to `id` because the names match.
- Adding up amounts after joining a table that can match several times.
- Hiding repeated rows with `DISTINCT` instead of asking where they come from.
- Using `JOIN` for a list that must include everything, such as "all stores and their sales".
- Filtering the right table of a `LEFT JOIN` in `WHERE`.
- Using a column name that both tables have, without an alias. PostgreSQL answers that it is ambiguous.
- Testing only with charges that have one refund. The mistake shows only with two.
- Joining a table only to ask whether something exists. Use `EXISTS`.
- Adding up lines that share the same store.

## Summary

- A foreign key holds the primary key of a row in another table.
- `JOIN ... ON` returns one row for each matching pair.
- One row that matches several is repeated, and `SUM` counts every repeat.
- Reduce the other side to one row for each key before you join and add up.
- `LEFT JOIN` keeps the rows without a match and fills in `NULL`.
- When both sides can have many, a linking table holds the pairs.
- Compare a total after a join with the total of the table alone.
- Look at the rows before you trust a total.

## Exercises

All of them use the tables `stores`, `charges` and `refunds` above.

1. Write a query for the id and amount of every charge at Luna Pharmacy, using the store's name.
2. How many rows does `stores JOIN charges ON charges.store_id = stores.id` return? And with `LEFT JOIN`?
3. A report joins `charges` to `refunds` with a plain `JOIN` and adds up `c.amount` for all stores. What does it return, and what is the real total?
4. Write a query that lists the charges without a refund.
5. A colleague fixes a total with `SUM(DISTINCT c.amount)`, and the number is now right. What do you answer?
6. Write a query that lists the stores with at least one refund, each store once.
7. Rizal Bakery gets Ben Santos as a second owner. Which row do you add, and where? What changes in the sales of each owner, and in the real total?

### Answers

1. `SELECT c.id, c.amount FROM charges AS c JOIN stores AS s ON c.store_id = s.id WHERE s.name = 'Luna Pharmacy';` It returns charge 4 with 430.
2. **5 and 6.** Every charge has a store, so the join returns 5 rows. The `LEFT JOIN` adds one for Quiapo Books.
3. **It returns 2,390** (980 + 980 + 430). The real total is 1,855. This time there are two mistakes: charge 3 is counted twice, and the charges without a refund are missing.
4. `SELECT c.id FROM charges AS c LEFT JOIN refunds AS r ON r.charge_id = c.id WHERE r.id IS NULL;` It returns 1, 2 and 5.
5. **It is right by luck.** Two different charges with the same amount would be counted once. Add up the refunds for each charge first, then join.
6. `SELECT s.name FROM stores AS s WHERE EXISTS (SELECT 1 FROM charges AS c JOIN refunds AS r ON r.charge_id = c.id WHERE c.store_id = s.id);` It returns Mabini Mart and Luna Pharmacy. Mabini Mart comes once, although it has two refunds.
7. **Add the pair (2, 2) to `store_owners`.** Ben's sales rise by 120 to 1,855, and Ana's stay at 1,425. The real total stays at 1,855, because no charge was added.

## References

All sources were opened on 27 December 2026. The sources behind the newest parts were opened on 30 December 2026.

**Product documentation**

- PostgreSQL: [Joins between tables][pg-tutorial-join], [Joined tables][pg-join] and [Table aliases][pg-alias]
- PostgreSQL: [Foreign keys][pg-fk], [GROUP BY][pg-group] and [Aggregate functions][pg-aggregate]
- PostgreSQL: [EXISTS][pg-exists]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [SQL Joins Basics (Visually Explained)](https://www.youtube.com/watch?v=aY7z4HcHm5M), Data with Baraa, 40 min
- [SQL Joins Explained: INNER, LEFT, RIGHT, FULL JOIN](https://www.youtube.com/watch?v=7k5wL2S-Btk), NexByte, 8 min
- [SQL Joins Explained: INNER, LEFT, RIGHT, FULL and SELF JOIN](https://www.youtube.com/watch?v=Muyao9tqaOw), SQL Academy, 10 min

[pg-fk]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK
[pg-alias]: https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-TABLE-ALIASES
[pg-join]: https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN
[pg-tutorial-join]: https://www.postgresql.org/docs/current/tutorial-join.html
[pg-group]: https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-GROUP
[pg-aggregate]: https://www.postgresql.org/docs/current/functions-aggregate.html
[pg-exists]: https://www.postgresql.org/docs/current/functions-subquery.html#FUNCTIONS-SUBQUERY-EXISTS
