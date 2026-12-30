# Designing your tables

**After this lesson you can:**

- choose a primary key that never has to change
- pick a type that fits each value
- decide whether a column may be `NULL`
- put the foreign key on the right side
- spot a fact that is stored twice, and split the table
- tell a copy apart from a different fact

**Before you start:** read [Joining tables](/lessons/joining-tables), or know foreign keys and linking tables.

## The essentials

Finance sends you a message: "Mabini Mart moved last month, and the report shows it in two cities." This is the table behind the report:

| charge | store | city | amount |
|---|---|---|---|
| 1 | Mabini Mart | Manila | 250 |
| 2 | Rizal Bakery | Cebu | 120 |
| 3 | Mabini Mart | Manila | 980 |
| 4 | Mabini Mart | Pasig | 75 |

The city of a store is written on **every one of its charges**. Somebody changed it on some rows and not on others, and now the table disagrees with itself.

Split it in two, so that each fact has one place:

| id | name | city |
|---|---|---|
| 1 | Mabini Mart | Pasig |
| 2 | Rizal Bakery | Cebu |

| id | store_id | amount |
|---|---|---|
| 1 | 1 | 250 |
| 2 | 2 | 120 |
| 3 | 1 | 980 |
| 4 | 1 | 75 |

> [!definition]
> **Normalization** is arranging tables so that each fact is stored once. Then a change happens in one place, and the data can't disagree.

Four decisions come with every table:

- **The type** of each column. Use `numeric` for money, because it [stores exact values][pg-numeric].
- **`NULL` or not.** `NULL` means that there is no value. Allow it only when you can say what that means.
- **The side of the foreign key.** One store has many charges, so `store_id` goes in `charges`, the "many" side.
- **Facts about a pair.** The quantity of a product on an order belongs to neither alone. It goes in the table that links them.

> [!key idea]
> **Store each fact once, in the table of the thing that the fact is about.**

That is enough for the quick check. The rest of the lesson goes through each decision, and then splits a messy table step by step.

## Choosing a key

A **primary key** says which row you mean. It is [unique and not `NULL`][pg-pk]. Other tables copy it, so it should never change.

```sql
CREATE TABLE stores (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name  text NOT NULL
);
```

`GENERATED ALWAYS AS IDENTITY` makes PostgreSQL [fill in the number for you][pg-identity]. It doesn't make the column unique by itself, so keep `PRIMARY KEY`.

> [!definition]
> A **natural key** is a value from the real world, such as an email or a product code. A **surrogate key** is a number that exists only to identify the row.

Real values change. A store gets a new email, and a product code is corrected. With a surrogate key that is one `UPDATE` of one row. Keep the real value too, and mark it `UNIQUE`.

A key can be made of [several columns][pg-pk]. A table of who owns which store needs no id of its own: the pair of ids is the key.

### Numbers run out, and have holes

An `integer` reaches about [2.1 billion][pg-int]. That sounds far away. In 2019 Let's Encrypt, which issues certificates for websites, [stopped issuing them for over five hours][letsencrypt] when an `integer` key reached its limit. They run MariaDB, and PostgreSQL's `integer` has the same size. Use `bigint` for ids.

Generated numbers can also skip. A transaction that is rolled back still uses up its number. Don't use an id to count rows or to promise an unbroken list, such as receipt numbers.

> [!check]
> A store's email is unique. Why not make it the primary key?
>
> - [ ] PostgreSQL doesn't allow a text key
> - [x] It can change, and every row that refers to it must change too
> - [ ] A unique column can't be searched
>
> A key should be stable. Keep the email `UNIQUE` next to a number that never changes.

## Choosing a data type

The type decides which values the database accepts, and what you can do with them.

| Type | Use it for |
|---|---|
| `text` | Names, emails, [any text][pg-character] |
| `bigint` | Ids and [whole numbers][pg-int] |
| `numeric(10,2)` | [Money and other exact amounts][pg-numeric] |
| `date` | A day, such as a birthday |
| `timestamptz` | [A moment in time][pg-datetime], such as when a payment arrived |
| `boolean` | [Yes or no][pg-boolean] |
| `uuid` | An id that [can be made anywhere][pg-uuid], without asking the database |

Some choices look right and cause trouble later:

- **Phone numbers and postal codes are text.** You never add them up, and a leading 0 matters.
- **A date in a `text` column** accepts `next Tuesday`, and sorts `12/01` before `2/01`.
- **`double precision` is not exact.** `SELECT 0.1::float8 + 0.2::float8` gives `0.30000000000000004`.
- The PostgreSQL wiki advises against [`money`, `char(n)`, `serial` and `timestamp` without a time zone][pg-dont].

> [!check]
> Which type holds the moment when a payment arrived?
>
> - [ ] `text`
> - [ ] `date`
> - [x] `timestamptz`
>
> A `date` loses the time, and `text` accepts anything. `timestamptz` keeps one exact moment.

## May this column be NULL?

Ask for each column: can a real row have **no** value here, and what would that mean?

```sql
CREATE TABLE orders (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers,
  placed_at   timestamptz NOT NULL,
  paid_at     timestamptz
);
```

`paid_at` may be `NULL`, and it means "not paid yet". That is a state you can name. `placed_at` may not: an order without a time makes no sense.

> [!caution]
> `NULL` is not zero and not empty text. A discount of 0 means "no discount". A `NULL` discount means "nobody knows". Summaries [skip `NULL`](/lessons/counting-and-summarizing), so the two give different numbers.

Comparing with `NULL` gives neither true nor false. To treat two `NULL`s as equal, PostgreSQL has [`IS NOT DISTINCT FROM`][pg-comparison].

A foreign key column [may be `NULL`][pg-fk] unless you say `NOT NULL`. That is right for an optional link, such as the coupon of an order. It is wrong for the customer.

> [!check]
> Every order must have a customer. How do you declare `customer_id`?
>
> - [x] `bigint NOT NULL REFERENCES customers`
> - [ ] `bigint REFERENCES customers`
> - [ ] `bigint UNIQUE REFERENCES customers`
>
> A foreign key alone accepts `NULL`. `UNIQUE` would allow only one order for each customer.

## One-to-many and many-to-many

First ask how many there can be, in both directions:

> [!steps]
> 1. **Can one customer have several orders?** Yes.
> 2. **Can one order have several customers?** No. So this is **one-to-many**, and `orders` gets `customer_id`.
> 3. **Can one order hold several products?** Yes.
> 4. **Can one product be on several orders?** Yes. So this is **many-to-many**, and it needs a table of its own.

```sql
CREATE TABLE order_items (
  order_id   bigint  NOT NULL REFERENCES orders,
  product_id bigint  NOT NULL REFERENCES products,
  quantity   integer NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

CREATE INDEX ON order_items (product_id);
```

The primary key stops the same product from appearing twice on one order. It also gives an index that starts with `order_id`. PostgreSQL [doesn't index a foreign key for you][pg-fk], so `product_id` gets its own.

> [!compare]
> Save the products of an order.
>
> - As a list in one column:
>
>   ```text
>   order   products
>   1001    '3,7,9'
>   ```
>
> - As one row for each product:
>
>   ```text
>   order_id   product_id   quantity
>   1001       3            1
>   1001       7            2
>   1001       9            1
>   ```

In a list, the database can't check that product 7 exists, there is no place for a quantity, and removing one product means editing text. Columns named `product1`, `product2` and `product3` have the same problem, and run out.

> [!check]
> Product ids are saved as `'3,7,9'` in one column. What is lost?
>
> - [ ] Nothing, it is only shorter
> - [ ] The ids can no longer be read
> - [x] The database can't check that each id exists
>
> A foreign key checks one value in one column. It can't look inside a text.

## Store each fact once

A fact stored twice causes three kinds of trouble, called [anomalies][aalto-anomalies]. This sheet keeps everything about each sale in one row:

| order | product | product_name | store |
|---|---|---|---|
| 1001 | RC-05 | Rice 5 kg | Mabini Mart |
| 1002 | CF-01 | Coffee | Mabini Mart |

> [!definition]
> - **Update anomaly:** you rename a product on one row and miss another.
> - **Insert anomaly:** you can't add a new product until somebody orders it.
> - **Delete anomaly:** you delete the only order of a product, and its name is gone too.

Three rules, called normal forms, help you find such places. In plain words:

| Rule | Ask | Broken by |
|---|---|---|
| First normal form | Does each cell hold one value? | `'3,7,9'` |
| Second normal form | Does each column depend on the **whole** key? | `product_name` in `order_items` |
| Third normal form | Does it depend on the key **and nothing else**? | `store_city` in `orders` |

In `order_items` the key is the order and the product together. The name of a product depends on the product alone, so it [belongs in `products`][kent]. In `orders`, the store's city depends on the store, which is not the key.

> [!check]
> `order_items` has `order_id`, `product_id` and `product_name`. Which rule does `product_name` break?
>
> - [x] Every column depends on the whole key
> - [ ] Each cell holds one value
> - [ ] Every column must have a value
>
> The name is about the product only, and the key is the order and the product.

## Splitting a messy table

A shop kept its sales in a spreadsheet:

| order_no | order_date | customer_email | customer_name | customer_city | sku | product_name | list_price | unit_price | quantity |
|---|---|---|---|---|---|---|---|---|---|
| 1001 | 2026-03-02 | ana@example.com | Ana Cruz | Manila | RC-05 | Rice 5 kg | 280 | 250 | 1 |
| 1001 | 2026-03-02 | ana@example.com | Ana Cruz | Manila | CF-01 | Coffee | 95 | 95 | 2 |
| 1002 | 2026-03-05 | ben@example.com | Ben Santos | Cebu | CF-01 | Coffee | 95 | 95 | 1 |
| 1003 | 2026-04-11 | ana@example.com | Ana Cruz | Manila | RC-05 | Rice 5 kg | 280 | 280 | 1 |
| 1003 | 2026-04-11 | ana@example.com | Ana Cruz | Manila | SG-01 | Sugar 1 kg | 90 | 90 | 1 |

`list_price` is the price today. `unit_price` is what the customer paid, and rice was on sale on 2 March.

> [!steps]
> 1. **List the things** that the rows talk about: customers, products, orders, and the lines of an order.
> 2. **Give each column to one thing.** Ask what it depends on. The city depends on the customer. The list price depends on the product. The quantity and the paid price depend on a product **on an order**.
> 3. **Make a table for each thing**, with a key:
>
>    ```sql
>    CREATE TABLE customers (
>      id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
>      email text NOT NULL UNIQUE,
>      name  text NOT NULL,
>      city  text NOT NULL
>    );
>    CREATE TABLE products (
>      id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
>      sku        text NOT NULL UNIQUE,
>      name       text NOT NULL,
>      list_price numeric(10,2) NOT NULL
>    );
>    ```
>
> 4. **Add the foreign keys** on the "many" side:
>
>    ```sql
>    CREATE TABLE orders (
>      id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
>      order_no    integer NOT NULL UNIQUE,
>      customer_id bigint NOT NULL REFERENCES customers,
>      order_date  date NOT NULL
>    );
>    CREATE TABLE order_items (
>      order_id   bigint  NOT NULL REFERENCES orders,
>      product_id bigint  NOT NULL REFERENCES products,
>      quantity   integer NOT NULL,
>      unit_price numeric(10,2) NOT NULL,
>      PRIMARY KEY (order_id, product_id)
>    );
>    ```
>
> 5. **Move the data, and join it back.** You should get the same five rows as the sheet. A missing or extra row means that something went to the wrong table.

The result is 2 customers, 3 products, 3 orders and 5 order lines.

### A price is two facts

`list_price` and `unit_price` look like the same thing. They are not. One says what rice costs today, and the other what Ana paid on 2 March. The sheet's sales come to **905**. Calculated with `list_price`, they would come to 935, and every future price change would alter the past.

> [!check]
> A product costs 95 today, and it was sold last month at 90. Where do the numbers go?
>
> - [ ] Only in `products`
> - [x] 95 in `products`, and 90 on the order line
> - [ ] Only in `orders`
>
> They are two different facts. Storing both is not storing one fact twice.

## Trade-offs and limits

- **More tables mean more joins** when you read. In return, a change happens in one place.
- **A copy can be worth it**, such as a comment count on a post. This is called **denormalizing**. Do it after you measured, and name who keeps the copy right.
- **History is not a copy.** The address that an order was sent to stays on the order, even if the customer moves. Call it `shipping_city`, so that nobody "cleans it up".
- **Designs change.** A new requirement can turn a one-to-many into a many-to-many. [Changing data safely](/lessons/changing-data-safely) helps when data has to move.

> [!check]
> A post saves its number of comments, so that pages load faster. What must you decide?
>
> - [ ] Which comments to delete
> - [ ] Nothing, the database updates it
> - [x] Who keeps the number correct
>
> A copy does not update itself. Without an owner, it drifts away from the truth.

## Common mistakes

- Believing that a foreign key creates an index.
- Using a name or an email as the primary key.
- Storing a list in one cell, or in columns such as `item1` and `item2`.
- Using floating point for money, or `text` for dates.
- Using `NULL` to mean zero or empty text.
- Moving the price of a sale into `products`.
- Keeping the customer's current city on every order.
- Splitting so far that a single value needs its own table for no reason.

## Summary

- Use a `bigint` identity as the key, and mark the real-world value `UNIQUE`.
- Choose the type that matches the value.
- Write `NOT NULL` unless you can say what "no value" means.
- For one-to-many, the foreign key goes on the "many" side.
- For many-to-many, a linking table holds the pairs and their facts.
- Store each fact once. A value from the past is its own fact.

## Exercises

All of them use the shop's spreadsheet above.

1. Name three facts that are written more than once.
2. Give one update, one insert and one delete anomaly for the sheet.
3. Which columns of the sheet go into `customers`?
4. Where does `unit_price` go, and why?
5. A colleague adds a column `products` to `orders`, holding `'RC-05,CF-01'`. What do you answer?
6. When may `orders` have a column with a city?
7. What stops the same product from appearing twice on one order?

### Answers

1. **Ana's name and city, the name and list price of Coffee and Rice, and the date and customer of each order with two lines.**
2. **Update:** changing Ana's city only on order 1003 gives her two cities. **Insert:** a new product can't be listed until someone orders it. **Delete:** removing order 1002 removes everything about Ben.
3. `customer_email`, `customer_name` and `customer_city`, with an `id` of their own.
4. **Into `order_items`**, because it is the price of that product in that sale.
5. **No key can check it**, and removing one product means editing text. Use one row for each product.
6. **When it records something about that order**, such as where it was sent. The customer's current city stays in `customers`.
7. **The primary key `(order_id, product_id)`.** If the shop wants two lines for one product, the key needs a line number instead.

## References

All sources were opened on 30 December 2026.

**Product documentation**

- PostgreSQL: [Primary keys][pg-pk], [Foreign keys][pg-fk] and [Identity columns][pg-identity]
- PostgreSQL: [Integer types][pg-int], [Numeric types][pg-numeric] and [Character types][pg-character]
- PostgreSQL: [Date and time types][pg-datetime], [Boolean][pg-boolean], [UUID][pg-uuid] and [Comparisons][pg-comparison]

**Design and practice**

- William Kent: [A Simple Guide to Five Normal Forms][kent]
- Aalto University: [Redundancy and anomalies][aalto-anomalies]
- PostgreSQL wiki: [Don't Do This][pg-dont]
- Let's Encrypt: [The incident of 17 November 2019][letsencrypt]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Database Design: ER Modeling & Normalization](https://www.youtube.com/watch?v=bcU4f2RVjJU), Chalkrivet Software, 12 min
- [SQL 101: Fundamentals of Database Design](https://www.youtube.com/watch?v=KDMaOjL0o6s), Vikas Agrawal, 43 min
- [Easy explanation of Normalization](https://www.youtube.com/watch?v=Ipr9ws2bPEU), OdinTree, 1 h 7 min

[pg-pk]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-PRIMARY-KEYS
[pg-fk]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK
[pg-identity]: https://www.postgresql.org/docs/current/ddl-identity-columns.html
[pg-int]: https://www.postgresql.org/docs/current/datatype-numeric.html#DATATYPE-INT
[pg-numeric]: https://www.postgresql.org/docs/current/datatype-numeric.html#DATATYPE-NUMERIC-DECIMAL
[pg-character]: https://www.postgresql.org/docs/current/datatype-character.html
[pg-datetime]: https://www.postgresql.org/docs/current/datatype-datetime.html
[pg-boolean]: https://www.postgresql.org/docs/current/datatype-boolean.html
[pg-uuid]: https://www.postgresql.org/docs/current/datatype-uuid.html
[pg-comparison]: https://www.postgresql.org/docs/current/functions-comparison.html
[kent]: https://www.bkent.net/Doc/simple5.htm
[aalto-anomalies]: https://opencs.aalto.fi/en/courses/databases/part-4/2-data-distribution-and-redundancy
[pg-dont]: https://wiki.postgresql.org/wiki/Don%27t_Do_This
[letsencrypt]: https://community.letsencrypt.org/t/2019-11-17-autoincrement-maxed-out/106563
