# Changing data safely

**After this lesson you can:**

- add, change and delete rows, and say in advance how many will change
- try a change in a transaction, then keep it or undo it
- use constraints so that the database refuses bad data
- keep the old value, so that a mistake can be undone
- change thousands of rows without blocking everyone else
- react well when a wrong change has already been saved

**Before you start:** read [Reading the right rows](/lessons/reading-the-right-rows), or know `SELECT`, `WHERE` and primary keys.

## The essentials

Customer Support asks you to unfreeze Ana's account. You run one line. A minute later, Mang Tomas can use his account again too, although the bank froze it for an investigation.

This was the table `accounts` before:

| id | owner | balance | status |
|---|---|---|---|
| 1 | Aling Nena | 500 | active |
| 2 | Mang Tomas | 1200 | frozen |
| 3 | Ana Cruz | 80 | frozen |
| 4 | Ben Santos | 0 | active |

Three statements change data:

```sql
INSERT INTO accounts (id, owner, balance, status)
VALUES (5, 'Liza Reyes', 0, 'active');

UPDATE accounts SET status = 'active' WHERE id = 3;

DELETE FROM accounts WHERE id = 5;
```

- `INSERT` adds rows.
- `UPDATE` changes the columns after `SET`, in [every row that matches `WHERE`][pg-update].
- `DELETE` removes [every row that matches `WHERE`][pg-delete].

> [!example]
> This is the line that you ran:
>
> ```sql
> UPDATE accounts SET status = 'active';
> ```
>
> It has **no `WHERE`**, so it changed every account. The database gives no warning, but it does answer with the [number of rows][pg-update]: `UPDATE 4`. You expected `UPDATE 1`.

> [!definition]
> By default, PostgreSQL [saves each statement at once][pg-begin]. A **transaction** gives you a chance to look first:
>
> ```sql
> BEGIN;
> UPDATE accounts SET status = 'active';
> ROLLBACK;
> ```
>
> - `BEGIN` starts the transaction. Nothing is final yet, and [others can't see your changes][pg-transactions].
> - `COMMIT` saves everything since `BEGIN`.
> - `ROLLBACK` undoes everything since `BEGIN`.

> [!key idea]
> After `COMMIT`, a `ROLLBACK` does nothing. So check the number **before** you commit.

> [!definition]
> The database can also refuse bad data by itself. A **constraint** is a rule that belongs to the table, such as `CHECK (balance >= 0)`. A change that breaks it [fails with an error][pg-constraints], whichever program sent it.

That is enough for the quick check. The rest of the lesson gives you a routine, more constraints, and a plan for when it has already gone wrong.

## A safe routine

Use this for every change that you make by hand.

> [!steps]
>
> 1. **Write it as a `SELECT` first**, with the same `WHERE`. Read the rows.
>
>    ```sql
>    SELECT id, owner, status FROM accounts WHERE id = 3;
>    ```
>
> 2. **Say the number aloud**, or write it in the ticket: "This changes 1 row."
> 3. **Run the change in a transaction**, and let it show what it did:
>
>    ```sql
>    BEGIN;
>    UPDATE accounts SET status = 'active' WHERE id = 3
>    RETURNING id, owner, status;
>    ```
>
> 4. **Compare.** If it is one row and it is Ana's, `COMMIT`. If not, `ROLLBACK`.

`RETURNING` [shows the rows that were changed][pg-returning], with their new values.

> [!caution]
> Decide quickly. Until you commit or roll back, anyone who wants to change the same row [has to wait][pg-iso]. Don't leave a transaction open while you get coffee.

### See the old value too

Since version 18, PostgreSQL can show the value [before and after the change][pg-returning]:

```sql
UPDATE accounts SET status = 'active' WHERE id = 3
RETURNING id, old.status AS before, new.status AS after;
```

| id | before | after |
|---|---|---|
| 3 | frozen | active |

Copy this into the ticket. If someone asks tomorrow what the status was, the answer is there.

### Better: don't do it by hand

- Put the change in a script, and have a second person read it.
- Try it on a copy of the data first.
- If Support needs it every week, build a button for it. A button can't forget the `WHERE`.

> [!check]
> Your `UPDATE` in a transaction was meant for 1 row, and the answer is `UPDATE 3`. What now?
>
> - [ ] `COMMIT`, then correct the other two
> - [x] `ROLLBACK`, then look at the `WHERE`
> - [ ] Run it again
>
> Nothing is final before `COMMIT`, so undoing it costs nothing.

## All or nothing

> [!example]
> A transaction also keeps steps together that belong together. Aling Nena sends 200 pesos to Ben:
>
> ```sql
> BEGIN;
> UPDATE accounts SET balance = balance - 200 WHERE id = 1;
> UPDATE accounts SET balance = balance + 200 WHERE id = 4;
> COMMIT;
> ```
>
> If the server stops between the two updates, [neither of them counts][pg-transactions]. Without the transaction, 200 pesos could be gone.

After an error, PostgreSQL refuses every further statement in that transaction:

```sql
BEGIN;
UPDATE accounts SET balance = balance + 900 WHERE id = 4;
UPDATE accounts SET balance = balance - 900 WHERE id = 1;
SELECT balance FROM accounts WHERE id = 4;
COMMIT;
```

```text
ERROR:  new row for relation "accounts" violates check constraint "accounts_balance_check"
ERROR:  current transaction is aborted, commands ignored until end of transaction block
ROLLBACK
```

Aling Nena has only 500 pesos, so the second update fails. The answer to `COMMIT` is `ROLLBACK`: Ben doesn't get the 900 either.

### What two people see

You and a colleague work on Ana's account at the same time. Each of you has a window open:

> [!steps]
> 1. **You change the row**, and don't commit yet.
>
>    ```text
>    you         BEGIN
>    you         UPDATE ... WHERE id = 3
>                UPDATE 1
>    ```
>
> 2. **Your colleague reads it.** They still see the old value, because nothing is final.
>
>    ```text
>    colleague   SELECT status ... id = 3
>                frozen
>    ```
>
> 3. **Your colleague changes it too.** Their window stops and waits for you.
>
>    ```text
>    colleague   UPDATE ... WHERE id = 3
>                (waiting)
>    ```
>
> 4. **You commit.** Now their change continues, on top of yours.
>
>    ```text
>    you         COMMIT
>    colleague   UPDATE 1
>    ```

Reading never had to wait here. Only the second change to the **same row** did. A change to another row would have gone through at once.

### What a transaction doesn't do

[Idempotency](/lessons/idempotency) covers two limits in detail. In short:

- **It doesn't stop two requests from reading the same balance.** Check and subtract in one `UPDATE ... WHERE balance >= 500`, then look at the number of changed rows.
- **It can't take back what happened outside the database**, such as an email or a payment at a bank.

> [!caution]
> All or nothing also depends on who sends the `COMMIT`. In Java, Spring's `@Transactional` sends it for you. When your code throws an exception, Spring [by default undoes the transaction][spring-rollback] only for a `RuntimeException` or an `Error`. After any other exception, it commits what was done so far. `@Transactional(rollbackFor = Exception.class)` changes that.

> [!check]
> The second of two updates in a transaction fails. What happens to the first when you send `COMMIT`?
>
> - [ ] It is saved
> - [ ] It waits for the second
> - [x] It is undone too
>
> After an error, the answer to `COMMIT` is `ROLLBACK`. All of the steps count, or none.

## Adding a row that may exist already

Scripts are run twice. Messages arrive twice. A plain `INSERT` then stops with an error:

```text
ERROR:  duplicate key value violates unique constraint "accounts_pkey"
DETAIL:  Key (id)=(4) already exists.
```

That is good: the primary key protected you. But sometimes "it is there already" is fine, and you want to say so.

> [!compare]
> Add account 4, unless it exists.
>
> - Look first, then insert. Another program can add the row in between:
>
>   ```sql
>   SELECT id FROM accounts
>   WHERE id = 4;
>   -- no row, so go on
>
>   INSERT INTO accounts ...
>   -- may still fail
>   ```
>
> - Say it in one statement. The database decides:
>
>   ```sql
>   INSERT INTO accounts
>     (id, owner, balance, status)
>   VALUES
>     (4, 'Ben Santos', 0, 'active')
>   ON CONFLICT (id) DO NOTHING;
>   ```

The answer tells you what happened: `INSERT 0 1` means that one row was added, and `INSERT 0 0` means none. The last number counts. The first is always 0 today.

If you want to update the row that is there, use [`DO UPDATE`][pg-on-conflict]. `EXCLUDED` is the row that you tried to add:

```sql
INSERT INTO accounts (id, owner, balance, status)
VALUES (4, 'Ben D. Santos', 0, 'active')
ON CONFLICT (id) DO UPDATE SET owner = EXCLUDED.owner;
```

> [!caution]
> Name only the columns that should change. With `balance = EXCLUDED.balance`, this statement would set Ben's balance to 0.

> [!check]
> An `INSERT ... ON CONFLICT DO NOTHING` answers `INSERT 0 0`. What happened?
>
> - [ ] The statement failed
> - [x] The row existed already, so nothing was added
> - [ ] The row was replaced
>
> It isn't an error. If your code needs to know, it must look at the number.

## Constraints: rules that can't be forgotten

Your code may check the data too. But there are also scripts, other services and people with a SQL prompt. The table is the one place that all of them go through.

```sql
CREATE TABLE members (
  id       bigint PRIMARY KEY,
  email    text NOT NULL UNIQUE,
  balance  integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
  status   text NOT NULL CHECK (status IN ('active', 'frozen'))
);
```

| Constraint | Refuses |
|---|---|
| `NOT NULL` | A missing value |
| `UNIQUE` | A value that another row already has |
| `CHECK` | A value that breaks your condition |
| `PRIMARY KEY` | A missing or repeated id |
| `REFERENCES` (foreign key) | A row that points to nothing |

Two of them let `NULL` through:

- A `CHECK` is [satisfied when its result is unknown][pg-check]. So `CHECK (balance >= 0)` accepts `NULL`. Add `NOT NULL`.
- `UNIQUE` [allows several rows with `NULL`][pg-unique], because `NULL` doesn't equal `NULL`.

> [!key idea]
> A constraint stops values that are **impossible**. It can't stop one that is possible but wrong. Every account set to `active` breaks no rule.

### A new rule for old data

The table `cards` has been used for years, and now you want a rule: no limit below 0. If any row breaks it, the database refuses the rule itself. On a large table it also has to read every row, and others wait. You can do it in steps:

> [!steps]
> 1. **Add the rule for new data only.** `NOT VALID` [skips the check of old rows][pg-not-valid].
>
>    ```sql
>    ALTER TABLE cards
>      ADD CONSTRAINT cards_limit_check
>      CHECK (day_limit >= 0) NOT VALID;
>    ```
>
> 2. **Look for old rows that break it.** From now on there can't be new ones.
>
>    ```sql
>    SELECT id, day_limit
>    FROM cards
>    WHERE day_limit < 0;
>    -- card 2 has -1
>    ```
>
> 3. **Find out what they mean.** Somebody may have used -1 for "no limit". Ask before you change it, then correct the rows.
> 4. **Check the old rows.** Other people [can keep changing data][pg-not-valid] while this runs.
>
>    ```sql
>    ALTER TABLE cards
>      VALIDATE CONSTRAINT cards_limit_check;
>    ```

> [!check]
> A column has only `CHECK (balance >= 0)`. Does it accept `NULL`?
>
> - [x] Yes
> - [ ] No
>
> A `CHECK` is satisfied when its result is unknown. Add `NOT NULL` to refuse it.

## Deleting

A foreign key protects rows that others depend on. The table `payouts` points to `accounts`:

```sql
DELETE FROM accounts WHERE id = 1;
```

```text
ERROR:  update or delete on table "accounts" violates foreign key constraint "payouts_account_id_fkey" on table "payouts"
DETAIL:  Key (id)=(1) is still referenced from table "payouts".
```

> [!caution]
> With `ON DELETE CASCADE`, the database [deletes the payouts too][pg-fk]. That fits lines of a shopping cart. For records about money, it is rarely what you want.

Many systems don't delete such rows at all. They set a status or a date, such as `closed_at`. The history stays, and a mistake is easy to undo. The price is that every query must leave the closed rows out. Personal data that you must erase by law needs a real delete.

> [!check]
> An account still has payouts that point to it, and the foreign key has no special rule. What does `DELETE` do?
>
> - [ ] It deletes the payouts too
> - [ ] It leaves the payouts without an account
> - [x] It fails with an error
>
> The foreign key protects rows that others depend on. `ON DELETE CASCADE` would delete the payouts.

## Changing many rows

You have to archive 8,759 old notices. One `UPDATE` can do it. But until it ends, everyone who wants to change one of those rows waits, and if it fails near the end, all the work is undone. For a few thousand rows that is fine. For millions, work in groups:

> [!steps]
> 1. **Count first.** This is the number that you must reach.
>
>    ```sql
>    SELECT COUNT(*) FROM notices
>    WHERE sent_at < '2026-01-01'
>      AND NOT archived;
>    -- 8759
>    ```
>
> 2. **Change one group.** The condition `NOT archived` leaves out what is done already.
>
>    ```sql
>    UPDATE notices SET archived = true
>    WHERE id IN (
>      SELECT id FROM notices
>      WHERE sent_at < '2026-01-01'
>        AND NOT archived
>      ORDER BY id
>      LIMIT 5000
>    );
>    ```
>
> 3. **Repeat it until nothing is left.** Each group is a transaction of its own.
>
>    ```text
>    UPDATE 5000
>    UPDATE 3759
>    UPDATE 0
>    ```
>
> 4. **Add the numbers up.** 5,000 and 3,759 make 8,759, as you expected.

> [!key idea]
> If the work stops halfway, start it again. It continues where it stopped, because finished rows no longer match. That works only when the condition can tell "done" from "not done". `SET balance = balance + 50` has no such sign, so a second run would add 50 again.

> [!check]
> You archive a million rows in groups, and the program crashes after 300,000. What now?
>
> - [ ] Restore a backup
> - [ ] Undo the 300,000 first
> - [x] Start it again
>
> The finished groups are saved, and their rows no longer match the condition.

## When it has already been saved

It is too late for `ROLLBACK`. Work calmly, in this order:

1. **Stop.** Don't try quick fixes. A second wrong change makes the first harder to undo.
2. **Tell people.** Say what changed, when, and how many rows. Others may be able to stop the damage, for example by pausing payouts.
3. **Save the current state.** Copy the table as it is now.
4. **Find the old values.** Look in a backup, a history table or the logs. Restore a backup **next to** the live database, not over it, or you lose everything that happened since.
5. **Correct only the wrong rows**, in a transaction, and check the number.
6. **Prevent it.** Ask what let one person do this with one line.

Here `accounts_backup` is a copy from before the mistake. This puts back every status except Ana's, which was meant to change:

```sql
UPDATE accounts AS a
SET status = b.status
FROM accounts_backup AS b
WHERE b.id = a.id
  AND a.id <> 3
  AND a.status <> b.status
RETURNING a.id, a.owner, a.status;
```

> [!caution]
> It changes one row, Mang Tomas's. In a real system, also check whether anyone changed a status **on purpose** since the backup. This statement would undo that too.

Whether you can undo a change depends on what it did:

| The change | The old value |
|---|---|
| `SET balance = balance + 50` | Can be worked out: subtract 50 |
| `SET status = 'active'` | Is gone. You need a copy |
| `DELETE` | Is gone. You need a copy |

### Keep the old value yourself

A backup is from last night. A history table is from one second ago. For columns that matter, save the old value in the **same statement** that changes it:

```sql
CREATE TABLE account_history (
  account_id  bigint NOT NULL,
  before      text NOT NULL,
  after       text NOT NULL,
  changed_at  timestamptz NOT NULL DEFAULT now()
);

WITH changed AS (
  UPDATE accounts SET status = 'active' WHERE id = 3
  RETURNING id, old.status AS before, new.status AS after
)
INSERT INTO account_history (account_id, before, after)
SELECT id, before, after FROM changed;
```

`WITH` gives the changed rows a name, and the `INSERT` copies them. Either both are saved or neither is.

> [!compare]
> A week later, someone asks why Ana's account is active.
>
> - Without a history:
>
>   ```text
>   id   status
>   3    active
>   ```
>
> - With one:
>
>   ```text
>   account   before   after    changed_at
>   3         frozen   active   1 Dec, 15:02
>   ```

In a real system, also save **who** made the change, and the number of the ticket.

> [!check]
> You find yesterday's backup after a wrong change. Where do you restore it?
>
> - [ ] Over the live database
> - [x] Next to the live database
> - [ ] Nowhere, it is too old
>
> Restoring over live data would lose everything that happened since. Copy back only the wrong rows.

## Values from users

> [!caution]
> Never build SQL by gluing a user's text into it. The text could contain SQL of its own, and the database would run it. This is called **SQL injection**. Use placeholders, and send the [values separately][owasp-sqli]:
>
> ```java
> var update = connection.prepareStatement(
>     "UPDATE accounts SET owner = ? WHERE id = ?");
> update.setString(1, newName);
> update.setLong(2, accountId);
> ```

> [!check]
> How should a user's text reach a SQL statement?
>
> - [x] As a separate value for a placeholder
> - [ ] Added to the SQL text
> - [ ] Added to the SQL text, in quotes
>
> A separate value is never run as SQL, whatever it contains.

## Trade-offs and limits

- **Constraints cost a little on every write**, and adding one to a table fails if the data already breaks it. You must clean up first.
- **Rules that change often** belong in your code. A daily limit that Marketing adjusts each month is not a good `CHECK`.
- **Transactions should be short.** A big update in one transaction can make many others wait. Large changes are often made in small groups of rows.
- **Backups help only if you can restore them.** Practise it before you need it.

> [!check]
> Marketing changes the daily limit every month. Where does that rule belong?
>
> - [ ] In a `CHECK`
> - [ ] In a foreign key
> - [x] In your code
>
> Constraints suit rules that rarely change.

## Common mistakes

- Running `UPDATE` or `DELETE` before writing the `WHERE`.
- Looking at the message `UPDATE 4` without reading the number.
- Writing `WHERE id = 3 OR status = 'frozen'` when you mean `AND`.
- Treating `UPDATE 0` as success. It is no error, but nothing was changed.
- Looking whether a row exists, then adding it in a second statement.
- Changing millions of rows in one transaction while people work.
- Opening a transaction and forgetting to end it.
- Restoring yesterday's backup over today's data.
- Checking a rule only in the web page or the app.

## Summary

- `UPDATE` and `DELETE` without `WHERE` apply to every row.
- `SELECT` first, then change in a transaction, then compare the number of rows.
- `ROLLBACK` works until `COMMIT`. After that you need the old values from somewhere else.
- A transaction keeps steps together: all of them happen, or none.
- Constraints refuse impossible data, whoever sends it.
- `ON CONFLICT` makes it safe to add the same row twice.
- Change many rows in groups, with a condition that knows what is done.
- Save the old value together with the change.

## Exercises

All of them use the table `accounts` as it was before the mistake.

1. How many rows does `UPDATE accounts SET status = 'frozen' WHERE balance < 100` change? Whose are they?
2. You run `DELETE FROM accounts WHERE id = 7`, and the answer is `DELETE 0`. What happened?
3. A script runs `UPDATE accounts SET balance = balance + 50` twice by accident. Only the first run was wanted. Can you repair it without a backup?
4. The column `email` is `UNIQUE` but not `NOT NULL`. Can two accounts have no email?
5. Someone runs `BEGIN`, a correct `UPDATE`, and then goes home. What do the others notice?
6. A script adds account 4 with `ON CONFLICT (id) DO UPDATE SET owner = EXCLUDED.owner, balance = EXCLUDED.balance`. It sends a balance of 0. Ben has 300 pesos in the meantime. What happens?
7. You must change 1,000,000 rows. A group of 5,000 takes 0.2 seconds. How long does the whole job take, and how long does anybody else wait at most?

### Answers

1. **Two rows:** Ana Cruz with 80 and Ben Santos with 0. Ana's account was frozen already, but a matching row [counts even if its value stays the same][pg-update].
2. **Nothing was deleted**, because no account has the id 7. It isn't an error, so your code has to look at the number.
3. **Yes, if you act carefully.** Subtract 50 from every account that got it twice. Someone may have spent the money already. Then `CHECK (balance >= 0)` refuses the whole update, and you have to decide what to do with those accounts.
4. **Yes.** `NULL` doesn't equal `NULL`, so the rows don't count as repeated.
5. **They don't see the change**, because it was never committed. Anyone who wants to change the same row waits.
6. **Ben loses his 300 pesos.** The row exists, so the statement updates it and sets the balance to 0. Update only the columns that the script really knows.
7. **About 40 seconds:** 200 groups of 0.2 seconds. Someone who wants one of those rows waits for one group at most, so about 0.2 seconds. In one transaction, they could wait for the whole job.

## References

All sources were opened on 27 December 2026. The sources behind the newest parts were opened on 30 and 31 December 2026.

**Product documentation**

- PostgreSQL: [UPDATE][pg-update], [DELETE][pg-delete], [BEGIN][pg-begin] and [Returning data from modified rows][pg-returning]
- PostgreSQL: [Transactions][pg-transactions] and [Transaction isolation][pg-iso]
- PostgreSQL: [Constraints][pg-constraints], with [Check constraints][pg-check], [Unique constraints][pg-unique] and [Foreign keys][pg-fk]
- PostgreSQL: [ON CONFLICT][pg-on-conflict] and [ALTER TABLE][pg-not-valid]
- Spring: [Rolling back a declarative transaction][spring-rollback]

**Practice**

- OWASP: [SQL Injection Prevention Cheat Sheet][owasp-sqli]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Transactions, ACID and Locking](https://www.youtube.com/watch?v=SdCcLeQNMXQ), 10-Minute IT Roadmap, 6 min
- [ROLLBACK in SQL in 3 Minutes](https://www.youtube.com/watch?v=ckzDccw4v6U), Jeevitha Ramsudha, 3 min
- [Transaction SQL tutorial: SQL Commit and Rollback](https://www.youtube.com/watch?v=0ieOVOpTONQ), edureka!, 14 min

[pg-update]: https://www.postgresql.org/docs/current/sql-update.html
[pg-delete]: https://www.postgresql.org/docs/current/sql-delete.html
[pg-begin]: https://www.postgresql.org/docs/current/sql-begin.html
[pg-returning]: https://www.postgresql.org/docs/current/dml-returning.html
[pg-transactions]: https://www.postgresql.org/docs/current/tutorial-transactions.html
[pg-iso]: https://www.postgresql.org/docs/current/transaction-iso.html#XACT-READ-COMMITTED
[pg-constraints]: https://www.postgresql.org/docs/current/ddl-constraints.html
[pg-check]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-CHECK-CONSTRAINTS
[pg-unique]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-UNIQUE-CONSTRAINTS
[pg-fk]: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK
[owasp-sqli]: https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
[pg-on-conflict]: https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT
[pg-not-valid]: https://www.postgresql.org/docs/current/sql-altertable.html#SQL-ALTERTABLE-NOTES
[spring-rollback]: https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html
