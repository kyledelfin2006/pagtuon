# Keeping bad data out

**After this lesson you can:**

- say what `NOT NULL` does that `DEFAULT` does not
- write rules with `UNIQUE` and `CHECK`, and name what they can't hold
- choose what a delete does to the rows that point to it
- turn a refused write into a clear answer
- try to break your own tables, and see that they hold

**Before you start:** read [Changing data safely](/lessons/changing-data-safely) and [Designing your tables](/lessons/designing-your-tables).

## The essentials

Support writes to you: "There is a product with no stock number, and two accounts for the same email." Both got in through code that someone believed was checking them.

[Changing data safely](/lessons/changing-data-safely) introduced constraints: rules that belong to the table, so that every program has to follow them. This lesson builds a whole schema from them.

```sql
CREATE TABLE products (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku   text NOT NULL UNIQUE,
  price numeric(10,2) NOT NULL CHECK (price > 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0)
);
```

- `DEFAULT` [fills in a value when none is sent][pg-default]. It does not refuse anything.
- `NOT NULL` [refuses a missing value][pg-notnull].
- `UNIQUE` [refuses a value that another row has][pg-unique].
- `CHECK` [refuses a value that breaks your condition][pg-check].

A foreign key says what happens when the row it points to is deleted. With `ON DELETE CASCADE`, the rows that point to it [are deleted too][pg-fk].

When a rule refuses a write, the statement fails with an error. Your API catches it and answers with its own message, for example `409 Conflict` for an email that is taken.

> [!key idea]
> **Code checks give friendly messages. Constraints give the guarantee.** You want both.

That is enough for the quick check. The rest of the lesson looks closely at each rule, at deleting, and at what your code does with a refusal.

## NOT NULL and DEFAULT

There are three ways to leave the stock out, and they don't do the same:

```sql
INSERT INTO products (sku, price) VALUES ('CF-01', 95);
INSERT INTO products (sku, price, stock) VALUES ('RC-05', 280, DEFAULT);
INSERT INTO products (sku, price, stock) VALUES ('SG-01', 90, NULL);
```

| Statement | Stock |
|---|---|
| The column is left out | 0, from the default |
| The word `DEFAULT` | 0, from the default |
| An explicit `NULL` | The statement fails |

```text
ERROR:  null value in column "stock" of relation "products" violates not-null constraint
```

> [!caution]
> Without `NOT NULL`, the third statement saves `NULL`, although the column has a default. Code that copies every field of a form into an `INSERT` sends `NULL` for the empty ones.

A default can be a calculation, such as `DEFAULT now()`. It is [worked out each time a row is added][pg-default], not when the table is made.

> [!check]
> A missing stock should become 0, and a `NULL` stock should be refused. Which declaration does that?
>
> - [x] `NOT NULL DEFAULT 0`
> - [ ] `DEFAULT 0`
> - [ ] `CHECK (stock >= 0)`
>
> `DEFAULT` fills the gap, and `NOT NULL` guards it. A `CHECK` alone accepts `NULL`.

## UNIQUE and CHECK

A `CHECK` can compare columns of the same row. Give it a name, because the name appears in the error:

```sql
CREATE TABLE orders (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status     text NOT NULL DEFAULT 'new'
             CHECK (status IN ('new', 'paid', 'shipped')),
  shipped_at timestamptz,
  CONSTRAINT shipped_has_date
    CHECK (status <> 'shipped' OR shipped_at IS NOT NULL)
);
```

The last rule reads: either the order is not shipped, or it has a shipping date.

`UNIQUE` compares values exactly. `ada@example.com` and `Ada@example.com` are two different texts. To treat them as one, put a [unique index on an expression][pg-expression-index]:

```sql
CREATE UNIQUE INDEX customers_email_lower ON customers (lower(email));
```

A rule can also cover only some rows. This allows one open cart for each customer, and any number of finished ones, with a [partial unique index][pg-partial]:

```sql
CREATE UNIQUE INDEX one_open_cart ON carts (customer_id) WHERE closed_at IS NULL;
```

### What a CHECK can't do

A `CHECK` sees **only the row that is being written**. PostgreSQL [does not support checks that look at other rows][pg-check]. "At most 3 open orders for each customer" can't be a `CHECK`. It needs a unique index where the rule fits one, or code in a transaction that locks the customer's row.

Both `CHECK` and `UNIQUE` let `NULL` through. Add `NOT NULL` when a value is required.

> [!check]
> `ada@example.com` is saved, and the column is `UNIQUE`. Is `Ada@example.com` refused?
>
> - [ ] Yes, emails ignore capital letters
> - [x] No, the two texts differ
> - [ ] Only if the column is also `NOT NULL`
>
> The database compares the text. A unique index on `lower(email)` would refuse it.

## What happens to the rows that point there

An order line points to an order and to a product. You [choose what a delete does][pg-fk], for each foreign key:

| Rule | Deleting the row that is pointed to |
|---|---|
| `NO ACTION`, the default | Fails while rows still point to it |
| `RESTRICT` | Fails at once. It can't be checked later |
| `CASCADE` | Deletes those rows too |
| `SET NULL` | Keeps them, and empties the column |
| `SET DEFAULT` | Keeps them, and writes the column's default |

```sql
CREATE TABLE order_items (
  order_id   bigint  NOT NULL REFERENCES orders ON DELETE CASCADE,
  product_id bigint  NOT NULL REFERENCES products ON DELETE RESTRICT,
  quantity   integer NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, product_id)
);
```

> [!compare]
> Which rule for which parent?
>
> - A line is **part of** its order. Without the order it means nothing, so `CASCADE` fits:
>
>   ```text
>   DELETE order 1
>   → its lines are deleted
>   ```
>
> - A product is **its own thing**. Old orders must keep it, so `RESTRICT` fits:
>
>   ```text
>   DELETE product 1
>   → refused, a line uses it
>   ```

> [!caution]
> A cascade continues. If customers cascade to orders, and orders to lines, then deleting one customer deletes their whole history, and the answer still says `DELETE 1`.

With `SET NULL`, the column must allow `NULL`. A rule can't break the column's other constraints.

PostgreSQL 18 tells the two refusals apart: `RESTRICT` gives the error code 23001, and `NO ACTION` gives 23503.

> [!check]
> Old order lines point to a product that the shop no longer sells. Which rule fits?
>
> - [ ] `CASCADE`
> - [ ] `SET DEFAULT`
> - [x] `RESTRICT`
>
> The sales history must stay. Mark the product as no longer sold instead of deleting it.

## When the database says no

Every refusal has an [error code][pg-errcodes], and usually the [name of the constraint][pg-error-fields]. Your code should read those, not the text of the message.

| Code | Refused by | A reasonable answer from an API |
|---|---|---|
| 23505 | `UNIQUE` or primary key | 409, it exists already |
| 23001, or 23503 on a delete | A row is still in use | 409 |
| 23503 on an insert or update | The row that it points to is missing | 404 or 422 |
| 23502 or 23514 | `NOT NULL` or `CHECK` | 400 or 422 |

The status codes are a choice, not a rule. [409 means that the request conflicts][rfc-409] with what is stored now. A `NOT NULL` or `CHECK` error often means that the API's own check of the request has a gap.

> [!example]
> In Spring, the refusal arrives as a [data access exception][spring-dao], usually a `DataIntegrityViolationException`:
>
> ```java
> try {
>     accounts.create(email, name);
> } catch (DataIntegrityViolationException e) {
>     throw new EmailTakenException();
> }
> ```
>
> Check the constraint name first if the table has more than one rule. Otherwise a missing name would be reported as a taken email.

Three things to get right:

- **Don't look first and then insert.** Two requests can both see that the email is free. Only the constraint sees both writes. `ON CONFLICT DO NOTHING` [says it in one statement][pg-on-conflict].
- **Roll back.** After an error, a transaction [refuses every further statement][pg-transactions].
- **Don't send the database's text to the user.** It can hold table names and other people's values. [Log it, and answer with your own message][owasp-errors]. On a sign-up page, even "email taken" tells a stranger that an account exists, so decide that on purpose.

> [!check]
> Two sign-ups with the same email arrive at the same moment. What stops the second account?
>
> - [ ] A `SELECT` before the `INSERT`
> - [x] A `UNIQUE` constraint
> - [ ] A button that can't be pressed twice
>
> Both requests can pass the `SELECT`. The database sees both writes and refuses one.

## Try to break your tables

A rule that was never tested may not be there. Treat your schema like code:

> [!steps]
> 1. **Write the good rows.** A customer, a product, an order. They must all be accepted.
> 2. **Write the bad rows.** One for each rule: a missing email, a negative price, an order for nobody.
> 3. **Run each bad row on its own.** In one transaction, the first error hides the rest.
> 4. **Read which rule refused it.** A row that fails for the wrong reason proves nothing.
>
>    ```text
>    ERROR:  new row for relation "products" violates check constraint "products_price_check"
>    ```
>
> 5. **Keep the list.** Run it again after every change to the schema.

For a table that already holds bad rows, add the rule in steps, as in [A new rule for old data](/lessons/changing-data-safely).

> [!check]
> You run your bad inserts in one transaction, and the first one fails. What do the others report?
>
> - [ ] Each one its own error
> - [ ] Success
> - [x] That the transaction is aborted
>
> After an error, PostgreSQL ignores every statement until the transaction ends.

## Trade-offs and limits

- **Rules that change often** belong in code. A daily limit that changes each month is not a good `CHECK`.
- **Some rules span several rows or other systems.** Constraints can't hold them.
- **Every constraint costs a little on each write.** That is usually far cheaper than repairing data.
- **Adding a rule to a busy table can make writes wait.** Plan it like any other change.

> [!check]
> Can a `CHECK` hold "at most 3 open orders for each customer"?
>
> - [x] No, it sees only its own row
> - [ ] Yes, with a subquery
> - [ ] Only with `NOT NULL`
>
> The rule is about several rows. PostgreSQL does not allow a `CHECK` to look at them.

## Common mistakes

- Trusting `DEFAULT` to refuse `NULL`.
- Checking that an email is free with a `SELECT`.
- Cascading between things that exist on their own.
- Matching the text of an error message instead of its code and constraint name.
- Returning the database's error to the user.
- Going on in a transaction after an error.
- Writing a `CHECK` for a rule about several rows.
- Adding constraints and never trying a bad row.

## Summary

- `DEFAULT` fills a gap. `NOT NULL` refuses one.
- `UNIQUE` compares rows, and `CHECK` looks at one row.
- Cascade only to rows that are part of the deleted thing.
- Read the error code and the constraint name, and answer in your own words.
- The constraint settles the race that a `SELECT` can't.
- Test your schema with rows that should fail.

## Exercises

This schema has no rules at all:

```sql
CREATE TABLE customers (id integer, email text, name text);
CREATE TABLE products (id integer, name text, price numeric(10,2), stock integer);
CREATE TABLE orders (id integer, customer_id integer, status text, created_at timestamptz, shipped_at timestamptz);
CREATE TABLE order_items (order_id integer, product_id integer, quantity integer);
```

These rows are good and must still be accepted afterwards:

```sql
INSERT INTO customers (id, email, name) VALUES (1, 'ada@example.com', 'Ada');
INSERT INTO products (id, name, price) VALUES (1, 'Keyboard', 40.00);
INSERT INTO products (id, name, price) VALUES (10, 'Dock', 30.00);
INSERT INTO orders (id, customer_id) VALUES (1, 1);
INSERT INTO order_items (order_id, product_id, quantity) VALUES (1, 1, 2);
```

These are bad, and the schema accepts every one of them:

```sql
INSERT INTO customers (id, email, name) VALUES (2, NULL, 'Ben');                      -- 1
INSERT INTO customers (id, email, name) VALUES (3, 'ada@example.com', 'Another Ada'); -- 2
INSERT INTO customers (id, email, name) VALUES (4, 'cy@example.com', '   ');          -- 3
INSERT INTO customers (id, email, name) VALUES (1, 'dee@example.com', 'Dee');         -- 4
INSERT INTO products (id, name, price) VALUES (2, 'Mouse', -5);                       -- 5
INSERT INTO products (id, name, price) VALUES (3, 'Cable', NULL);                     -- 6
INSERT INTO products (id, name, price, stock) VALUES (4, 'Screen', 90, NULL);         -- 7
INSERT INTO orders (id, customer_id) VALUES (2, 999);                                 -- 8
INSERT INTO orders (id, customer_id, status) VALUES (3, 1, 'shiped');                 -- 9
INSERT INTO orders (id, customer_id, status) VALUES (4, 1, 'shipped');                -- 10
INSERT INTO order_items (order_id, product_id, quantity) VALUES (1, 1, 1);            -- 11
INSERT INTO order_items (order_id, product_id, quantity) VALUES (1, 999, 1);          -- 12
INSERT INTO order_items (order_id, product_id, quantity) VALUES (1, 10, 0);           -- 13
```

1. Write the four tables again, so that the good rows are accepted and all 13 bad ones fail.
2. Is `CHECK (price > 0)` alone enough to stop insert 6?
3. With your tables, what does `DELETE FROM products WHERE id = 1` do?
4. And `DELETE FROM orders WHERE id = 1`?
5. Why should you run each bad insert on its own?
6. Is `Ada@example.com` still accepted? How do you stop it?
7. What do the errors for inserts 1 and 2 name?

### Answers

1. One solution. An order needs a date of shipping only when it is shipped, and its status and date of creation have defaults.

   ```sql
   CREATE TABLE customers (
     id    integer PRIMARY KEY,
     email text NOT NULL UNIQUE,
     name  text NOT NULL CHECK (trim(name) <> '')
   );
   CREATE TABLE products (
     id    integer PRIMARY KEY,
     name  text NOT NULL,
     price numeric(10,2) NOT NULL CHECK (price > 0),
     stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0)
   );
   CREATE TABLE orders (
     id          integer PRIMARY KEY,
     customer_id integer NOT NULL REFERENCES customers ON DELETE RESTRICT,
     status      text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'paid', 'shipped')),
     created_at  timestamptz NOT NULL DEFAULT now(),
     shipped_at  timestamptz,
     CONSTRAINT shipped_has_date CHECK (status <> 'shipped' OR shipped_at IS NOT NULL)
   );
   CREATE TABLE order_items (
     order_id   integer NOT NULL REFERENCES orders ON DELETE CASCADE,
     product_id integer NOT NULL REFERENCES products ON DELETE RESTRICT,
     quantity   integer NOT NULL CHECK (quantity > 0),
     PRIMARY KEY (order_id, product_id)
   );
   ```

2. **No.** `NULL > 0` is unknown, and a check accepts that. `NOT NULL` is needed too.
3. **It is refused**, because an order line uses the keyboard.
4. **It deletes the order and its line.**
5. **After the first error, a transaction refuses the rest**, so you would not see whether their rules work.
6. **Yes, it is accepted.** Add `CREATE UNIQUE INDEX ON customers (lower(email));`
7. **Insert 1 names the column `email`. Insert 2 names the constraint `customers_email_key`.**

## References

All sources were opened on 30 December 2026.

**Product documentation**

- PostgreSQL: [Check constraints][pg-check], [Not-null constraints][pg-notnull], [Unique constraints][pg-unique] and [Foreign keys][pg-fk]
- PostgreSQL: [Default values][pg-default], [Indexes on expressions][pg-expression-index] and [Partial indexes][pg-partial]
- PostgreSQL: [Error codes][pg-errcodes], [Error fields][pg-error-fields], [ON CONFLICT][pg-on-conflict] and [Transactions][pg-transactions]
- Spring: [Data access exceptions][spring-dao]

**Practice**

- [RFC 9110: 409 Conflict][rfc-409]
- OWASP: [Error Handling Cheat Sheet][owasp-errors]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Constraints in SQL](https://www.youtube.com/watch?v=yKtRr-hleq8), infoYUG, 11 min
- [SQL Foreign Key Constraint: A Complete Tutorial](https://www.youtube.com/watch?v=P5YeE27xbLE), The SQL Guy, 8 min, uses SQL Server
- [SQL Foreign Key Explained](https://www.youtube.com/watch?v=kwoB-w3FtYw), KnowledgeUpgrad, 15 min, uses MySQL

[pg-check]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-CHECK-CONSTRAINTS
[pg-notnull]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-NOT-NULL
[pg-unique]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-UNIQUE-CONSTRAINTS
[pg-fk]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK
[pg-default]: https://www.postgresql.org/docs/current/ddl-default.html
[pg-expression-index]: https://www.postgresql.org/docs/current/indexes-expressional.html
[pg-partial]: https://www.postgresql.org/docs/current/indexes-partial.html
[pg-errcodes]: https://www.postgresql.org/docs/current/errcodes-appendix.html
[pg-error-fields]: https://www.postgresql.org/docs/current/protocol-error-fields.html
[pg-on-conflict]: https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT
[pg-transactions]: https://www.postgresql.org/docs/current/tutorial-transactions.html
[spring-dao]: https://docs.spring.io/spring-framework/reference/data-access/dao.html
[rfc-409]: https://www.rfc-editor.org/rfc/rfc9110.html#name-409-conflict
[owasp-errors]: https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html
