# Counting and summarizing

**After this lesson you can:**

- choose between `COUNT(*)`, `COUNT(column)` and `COUNT(DISTINCT column)`
- say what each summary does with `NULL` and with no rows
- group rows, and know which columns you may select
- put a condition in `WHERE`, `ON` or `HAVING`
- find what makes a number too high or too low
- check that the parts add up to the whole

**Before you start:** read [Joining tables](/lessons/joining-tables), or know `JOIN`, `LEFT JOIN` and foreign keys.

## The essentials

Your manager asks: "What is our average paid order, and who buys the most?" Every answer is one short query. It is also easy to get a number that looks fine and is wrong.

The table `customers` has four people. Two of them are called Ben:

| id | name |
|---|---|
| 1 | Ana |
| 2 | Ben |
| 3 | Carla |
| 4 | Ben |

The table `orders` has six orders. Order 106 was made by a guest, so it has no customer:

| id | customer_id | status | total |
|---|---|---|---|
| 101 | 1 | paid | 50 |
| 102 | 1 | paid | 50 |
| 103 | 1 | cancelled | 30 |
| 104 | 2 | paid | 80 |
| 105 | 3 | cancelled | 40 |
| 106 | `NULL` | paid | 25 |

An **aggregate function** reads many rows and [returns one value][pg-aggregate]:

```sql
SELECT COUNT(*), SUM(total), AVG(total), MIN(total), MAX(total)
FROM orders
WHERE status = 'paid';
```

| count | sum | avg | min | max |
|---|---|---|---|---|
| 4 | 205.00 | 51.25 | 25.00 | 80.00 |

PostgreSQL prints the average with more zeros. The tables here leave them out.

> [!definition]
> `GROUP BY` puts rows with the same value in one group, and the functions then [work once for each group][pg-tutorial-agg].

```sql
SELECT customer_id, SUM(total)
FROM orders
WHERE status = 'paid'
GROUP BY customer_id
ORDER BY customer_id;
```

| customer_id | sum |
|---|---|
| 1 | 100.00 |
| 2 | 80.00 |
| `NULL` | 25.00 |

The guest order makes a group of its own. Carla and the second Ben are missing, because the query read no paid order of theirs.

> [!definition]
> `HAVING` [chooses groups][pg-tutorial-agg], as `WHERE` chooses rows. `HAVING SUM(total) > 90` keeps only Ana.

> [!key idea]
> **A summary only knows the rows that reach it.** Before you trust a number, ask which rows went in.

That is enough for the quick check. The rest of the lesson shows the ways a number goes wrong.

## What each function counts

There are three ways to count, and they ask [different questions][pg-expressions]:

```sql
SELECT COUNT(*)                    AS orders,
       COUNT(customer_id)          AS with_customer,
       COUNT(DISTINCT customer_id) AS customers
FROM orders;
```

| orders | with_customer | customers |
|---|---|---|
| 6 | 5 | 3 |

| Form | It counts |
|---|---|
| `COUNT(*)` | Rows |
| `COUNT(customer_id)` | Rows where the column is not `NULL` |
| `COUNT(DISTINCT customer_id)` | Different values that are not `NULL` |

The other functions skip `NULL` too. `AVG` divides by the number of values that it used, not by the number of rows.

### When there are no rows

No order has the status `refunded`:

```sql
SELECT COUNT(*), SUM(total), MAX(total)
FROM orders
WHERE status = 'refunded';
```

| count | sum | max |
|---|---|---|
| 0 | `NULL` | `NULL` |

> [!caution]
> Except for `COUNT`, these functions [return `NULL` when no rows are selected][pg-aggregate]. A screen that expects 0 may show nothing, or your code may fail on the empty value. `COALESCE(SUM(total), 0)` [takes the first value that is not `NULL`][pg-coalesce].

With `GROUP BY` it is different. No rows means no groups, so you get an empty result and not one row with `NULL`.

### Whole numbers

Dividing two whole numbers [drops the rest][pg-math]. `SELECT 7 / 2` gives `3`. `AVG` of whole numbers keeps the decimals, so prefer it to `SUM(x) / COUNT(x)`.

> [!check]
> A column holds 10, 20, 20 and `NULL`. What is `COUNT(DISTINCT column)`?
>
> - [ ] 4
> - [ ] 3
> - [x] 2
>
> `NULL` is skipped, and 20 counts once.

## One row for each group

A grouped query returns one row for each group. So every column that you select must have **one** value in that row:

```sql
SELECT customer_id, status, SUM(total)
FROM orders
GROUP BY customer_id;
```

```text
ERROR:  column "orders.status" must appear in the GROUP BY clause or be used in an aggregate function
```

Ana has paid orders and a cancelled one. There is no single status to show for her. You can [group by the column, or put it inside a function][pg-select-group].

### Group by the key

> [!compare]
> Show each customer's name and paid total.
>
> - Group by the name, and the two Bens become one row:
>
>   ```sql
>   SELECT c.name, SUM(o.total)
>   FROM customers AS c
>   LEFT JOIN orders AS o
>     ON o.customer_id = c.id
>     AND o.status = 'paid'
>   GROUP BY c.name;
>   -- three rows
>   ```
>
> - Group by the primary key, and each customer keeps a row:
>
>   ```sql
>   SELECT c.name, SUM(o.total)
>   FROM customers AS c
>   LEFT JOIN orders AS o
>     ON o.customer_id = c.id
>     AND o.status = 'paid'
>   GROUP BY c.id;
>   -- four rows
>   ```

The second query selects `c.name` although it is not in `GROUP BY`. PostgreSQL [allows that when you group by the primary key][pg-select-group], because one id has one name. Other databases may ask you to list the name too.

> [!check]
> You group by `name`, and two customers are called Ben. What happens?
>
> - [x] They share one row
> - [ ] The query fails
> - [ ] Each of them gets a row
>
> A group is made from equal values. The database can't know that these are two people.

## WHERE or HAVING

The parts of a query run in this order, which is not the order that you write them:

> [!steps]
> 1. `FROM` and `JOIN` build the rows.
> 2. `WHERE` removes rows.
> 3. `GROUP BY` makes groups.
> 4. `HAVING` removes groups.
> 5. `SELECT` calculates the columns to show.
> 6. `ORDER BY` sorts them.

So `WHERE` [runs before grouping, and `HAVING` after it][pg-tutorial-agg]:

```sql
SELECT customer_id, SUM(total) AS paid
FROM orders
WHERE status = 'paid'
GROUP BY customer_id
HAVING SUM(total) > 90;
```

This returns customer 1 with 100. Two things follow from the order:

- An aggregate function can't stand in `WHERE`, because there are no groups yet.
- `HAVING` can't use the name `paid`, because `SELECT` has not run yet. [Write `SUM(total)` again][pg-select-group].

### Two sums side by side

`WHERE` removes rows for the whole query. To give one function its own condition, use [`FILTER`][pg-expressions]:

```sql
SELECT SUM(total) FILTER (WHERE status = 'paid')      AS paid,
       SUM(total) FILTER (WHERE status = 'cancelled') AS cancelled
FROM orders;
```

| paid | cancelled |
|---|---|
| 205.00 | 70.00 |

> [!check]
> Which condition belongs in `WHERE`?
>
> - [ ] `SUM(total) > 90`
> - [x] `status = 'paid'`
> - [ ] `COUNT(*) > 1`
>
> `WHERE` looks at one row at a time. The other two need a whole group.

## When NULL changes a number

The table `ratings` has four answers to "How was your order?". One customer skipped the question:

| score |
|---|
| 10 |
| 20 |
| 20 |
| `NULL` |

```sql
SELECT AVG(score), AVG(COALESCE(score, 0))
FROM ratings;
```

The first is 16.67 and the second is 12.5. Both are correct answers to different questions:

- **16.67** is the average of the answers that were given.
- **12.5** treats no answer as a score of 0.

> [!key idea]
> Whether `NULL` counts as zero is a question about the business, not about SQL. Decide it, and write the choice next to the number.

`MIN` and `MAX` skip `NULL` as well, so they give 10 and 20.

[Reading the right rows](/lessons/reading-the-right-rows) showed that `NOT IN` returns nothing when its list holds a `NULL`. The guest order causes that here: `id NOT IN (SELECT customer_id FROM orders)` finds [no customer at all][pg-not-in].

> [!check]
> What is the average of 10, 20, 20 and `NULL`?
>
> - [ ] 12.5
> - [ ] `NULL`
> - [x] About 16.67
>
> `AVG` divides the 50 by the three known values.

## When a join changes a number

The data goes through the join first, and only then into the function. Three things can go wrong on the way.

### Rows are lost

A `LEFT JOIN` keeps every customer, but a condition on the right table in `WHERE` [removes them again][pg-join]. Put it in `ON`. [Joining tables](/lessons/joining-tables) walks through this.

### Empty rows are counted

After a `LEFT JOIN`, a customer without orders still has one row, filled with `NULL`:

```sql
SELECT c.name, COUNT(*) AS rows, COUNT(o.id) AS orders
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id
ORDER BY c.id;
```

| name | rows | orders |
|---|---|---|
| Ana | 3 | 3 |
| Ben | 1 | 1 |
| Carla | 1 | 1 |
| Ben | 1 | 0 |

For the second Ben, `COUNT(*)` says 1 order. He has none. Count a column of the joined table, and best its primary key.

### Rows are repeated

The table `order_items` has one row for each product on an order. Join it as well, and every order comes once for each of its items:

```sql
SELECT c.name, SUM(o.total) AS paid
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.id
JOIN order_items AS i ON i.order_id = o.id
WHERE o.status = 'paid'
GROUP BY c.id
ORDER BY c.id;
```

| name | paid |
|---|---|
| Ana | 150.00 |
| Ben | 240.00 |

Ana paid 100, and Ben paid 80. Ben's order has three items, so its total is added three times.

> [!caution]
> `SUM(DISTINCT o.total)` is not a repair. It adds each different **value** once. Ana has two orders of 50, so she would get 50.

Reduce the items to one row for each order before you join:

```sql
SELECT o.customer_id, SUM(o.total) AS paid, SUM(i.items) AS items
FROM orders AS o
JOIN (
  SELECT order_id, COUNT(*) AS items
  FROM order_items
  GROUP BY order_id
) AS i ON i.order_id = o.id
WHERE o.status = 'paid'
GROUP BY o.customer_id
ORDER BY o.customer_id;
```

| customer_id | paid | items |
|---|---|---|
| 1 | 100.00 | 3 |
| 2 | 80.00 | 3 |
| `NULL` | 25.00 | 1 |

> [!check]
> Why doesn't `SUM(DISTINCT total)` repair a repeated total?
>
> - [x] It also drops two real orders with the same total
> - [ ] It can't be used after a join
> - [ ] It can't be used with `GROUP BY`
>
> It compares values, not orders.

## Check the parts against the whole

A report shows the sales for each customer. Ask the database for the total in a second way, and compare:

> [!steps]
> 1. **The whole.** No join and no groups.
>
>    ```sql
>    SELECT SUM(total) FROM orders
>    WHERE status = 'paid';
>    -- 205
>    ```
>
> 2. **The parts.** Add up the lines of the report: 100 for Ana and 80 for Ben makes 180.
> 3. **Explain the difference.** 25 pesos are missing.
> 4. **Look for rows that no part can hold.**
>
>    ```sql
>    SELECT id, total FROM orders
>    WHERE status = 'paid' AND customer_id IS NULL;
>    -- order 106, 25
>    ```
>
> 5. **Show it.** Add a line "Guest orders", or say under the table that they are left out.

Parts that add up to **less** than the whole mean that rows were lost. Parts that add up to **more** mean that rows were repeated or counted in two parts.

> [!check]
> The parts add up to 180 and the whole is 205. What do you look for first?
>
> - [ ] Rows that a join repeated
> - [x] Orders that belong to no customer
> - [ ] Customers without orders
>
> Repeated rows would make the parts larger. A customer without orders adds nothing.

## Trade-offs and limits

- **Summaries read many rows.** To add up a million orders, the database has to read them. [Why is it slow?](/lessons/why-is-it-slow) shows how to see what a query reads.
- **A saved total is faster and can be wrong.** Keep one only after you measured, and decide who updates it.
- **`NULL` or 0** is a choice. A sum of nothing and a sum that comes to zero look the same after `COALESCE`.
- **An average hides the spread.** Show the count, the lowest and the highest next to it.

> [!check]
> A new customer has no orders, and the screen needs a number. What do you add?
>
> - [ ] A `HAVING`
> - [ ] A `DISTINCT`
> - [x] `COALESCE(SUM(total), 0)`
>
> The sum of no values is `NULL`, and `COALESCE` turns it into 0.

## Common mistakes

- Using `COUNT(*)` after a `LEFT JOIN` to count the joined rows.
- Expecting 0 from the `SUM` of no rows.
- Filtering the right table of a `LEFT JOIN` in `WHERE`.
- Grouping by a name that two rows can share.
- Repairing a repeated total with `DISTINCT`.
- Putting an aggregate function in `WHERE`.
- Using a column's new name in `HAVING`.
- Forgetting the rows that have no customer.
- Showing an average without saying what `NULL` counted as.

## Summary

- `COUNT(*)` counts rows. `COUNT(column)` counts values.
- `SUM`, `AVG`, `MIN` and `MAX` skip `NULL`, and give `NULL` for no rows.
- Group by the primary key, not by a name.
- `WHERE` chooses rows before grouping. `HAVING` chooses groups after it.
- Add up each table with many rows before you join it.
- Compare the parts with the whole, and explain every difference.

## Exercises

All of them use `customers` and `orders` above. The table `order_items` has two items on order 101, one each on 102, 103, 105 and 106, and three on order 104.

1. Show every customer's id, name, paid total and number of paid orders. Show 0 if there is none.
2. You move `o.status = 'paid'` from `ON` to `WHERE`. What changes?
3. You replace `COUNT(o.id)` with `COUNT(*)` in the query of exercise 1. What changes?
4. You add a `LEFT JOIN` to `order_items` in that query. What are the totals of Ana and the first Ben?
5. The query groups by `c.name` only, and selects only `c.name` and the sum. How many rows come back?
6. Add each customer's number of items in paid orders, without changing the totals.
7. `SELECT name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)` returns nothing. Why, and what works?

### Answers

1. `SELECT c.id, c.name, COALESCE(SUM(o.total), 0) AS total_sales, COUNT(o.id) AS paid_orders FROM customers AS c LEFT JOIN orders AS o ON o.customer_id = c.id AND o.status = 'paid' GROUP BY c.id ORDER BY c.id;` Ana has 100 from 2 orders, the first Ben 80 from 1, Carla and the second Ben 0 from 0.
2. **Carla and the second Ben disappear.** `WHERE` removes their rows after the join, so only Ana and the first Ben are left.
3. **Carla and the second Ben show 1 order each**, because their empty row is counted.
4. **150 and 240**, instead of 100 and 80. Each order comes once for each item.
5. **Three rows.** The two Bens share one.
6. Add up the items of each order first: `SELECT c.id, c.name, COALESCE(SUM(o.total), 0) AS total_sales, COALESCE(SUM(i.items), 0) AS items FROM customers AS c LEFT JOIN orders AS o ON o.customer_id = c.id AND o.status = 'paid' LEFT JOIN (SELECT order_id, COUNT(*) AS items FROM order_items GROUP BY order_id) AS i ON i.order_id = o.id GROUP BY c.id ORDER BY c.id;` The items are 3, 3, 0 and 0.
7. **The guest order puts a `NULL` in the list**, so no comparison can be true. `SELECT name FROM customers AS c WHERE NOT EXISTS (SELECT 1 FROM orders AS o WHERE o.customer_id = c.id);` returns the second Ben.

## References

All sources were opened on 30 December 2026.

**Product documentation**

- PostgreSQL: [Aggregate functions][pg-aggregate], [Aggregate functions tutorial][pg-tutorial-agg] and [Aggregate expressions][pg-expressions]
- PostgreSQL: [GROUP BY clause][pg-select-group], [Joined tables][pg-join] and [NOT IN][pg-not-in]
- PostgreSQL: [COALESCE][pg-coalesce] and [Mathematical operators][pg-math]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [GROUP BY and HAVING in MySQL](https://www.youtube.com/watch?v=WKe56SDr34o), Placed Elite, 6 min, uses MySQL
- [Advanced Aggregate Functions in SQL](https://www.youtube.com/watch?v=nNrgRVIzeHg), Becoming a Data Scientist, 5 min
- [Intermediate SQL Tutorial: GROUP BY and HAVING](https://www.youtube.com/watch?v=eR6VsNgB_VU), Data Engineering With David, 10 min

[pg-aggregate]: https://www.postgresql.org/docs/current/functions-aggregate.html
[pg-tutorial-agg]: https://www.postgresql.org/docs/current/tutorial-agg.html
[pg-expressions]: https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-AGGREGATES
[pg-select-group]: https://www.postgresql.org/docs/current/sql-select.html#SQL-GROUPBY
[pg-join]: https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN
[pg-not-in]: https://www.postgresql.org/docs/current/functions-comparisons.html#FUNCTIONS-COMPARISONS-NOT-IN
[pg-coalesce]: https://www.postgresql.org/docs/current/functions-conditional.html
[pg-math]: https://www.postgresql.org/docs/current/functions-math.html
