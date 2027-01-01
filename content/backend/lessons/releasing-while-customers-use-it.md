# Releasing while customers use it

**After this lesson you can:**

- explain why two versions of your program run at the same time
- change a table without breaking the old version
- introduce a new value that older code doesn't know
- say when going back is safe, and when it isn't
- compare a new version fairly with the old one

**Before you start:** read [Settings and secrets](/lessons/settings-and-secrets). [Unit, integration or end-to-end?](/lessons/unit-integration-or-end-to-end) explains smoke tests and the first few customers, and [Changing data safely](/lessons/changing-data-safely) explains changes to live data.

## The essentials

Nobody wants to close a payment app for an hour. So the servers get the new version **one after the other**. For some minutes, old and new code run side by side, and both use the **same database**.

> [!example]
> The new version calls a column `pesos` that used to be called `amount`. It renames the column when it starts.
>
> ```text
> 10:00:00  pay-1  new version, column renamed
> 10:00:02  pay-2  old version
>                  ERROR column "amount" does not exist
> ```
>
> `pay-2` was fine until `pay-1` changed the table under its feet.

The way out is to **add first and remove last**:

1. **Add** the new column. The old version doesn't notice it.
2. **Move** everyone over. Write both columns, copy the old values, read the new one.
3. **Remove** the old column when nobody uses it any more.

> [!key idea]
> **At every moment, two versions must be able to live with the same data**: the one that is running, and the one before it.

That is also the condition for going back. If something is wrong, you return to the old version. But **going back changes only the code. The data stays as the new version left it.** If the old version can't read it, going back makes things worse.

And look before you give the new version to everyone. Let a few customers use it, and compare it with the old version **at the same time**.

That is enough for the quick check. The rest of the lesson shows each of these step by step.

## Two versions at once

Replacing servers one by one is called a **rolling update**. Kubernetes, a system that runs programs on many servers, [does it by itself][k8s-rolling]: it starts a new copy, waits until it is ready, and then stops an old one.

Even with a single server you have two versions around:

| Who still has the old version? | For how long? |
|---|---|
| The other servers | Minutes |
| A web page that is open in a browser | Hours, or days |
| The app on a phone | Weeks, or for ever |
| A job that is still working through its list | Until it is finished |
| You, when you have to go back | Until you are sure |

So never remove something from your API on the day when the new app appears. Your log shows who still asks for it.

> [!check]
> Your new app no longer needs the address `/old-balance`. When do you remove it from the server?
>
> - [ ] On the same day
> - [x] When hardly anyone still uses an app that needs it
> - [ ] Never
>
> You can't update other people's phones. Count the requests to the old address, and wait until they fade.

## Rename a column in four releases

Four releases for one name sound like a lot. Each is small, and after each one you can go back by one step.

> [!steps]
> 1. **Add the column, and write to both.** Everyone still reads `amount`. Go on only when every server has this version.
>
>    ```sql
>    ALTER TABLE payments ADD COLUMN pesos integer;
>    ```
>
> 2. **Copy the old values, then read the new column.** Go on writing both.
>
>    ```sql
>    UPDATE payments SET pesos = amount
>    WHERE pesos IS DISTINCT FROM amount;
>    ```
>
> 3. **Stop using the old column** in the code. Nothing reads or writes `amount` any more.
> 4. **Remove it**, after some days without trouble.
>
>    ```sql
>    ALTER TABLE payments DROP COLUMN amount;
>    ```

The pattern is called [parallel change][parallel-change], or expand and contract. Its danger is the end: if nobody does step 4, you carry two columns around for years. Write the date for it into your calendar.

Three details:

- `IS DISTINCT FROM` finds the empty rows, and also those that differ. While step 1 was going live, an old server may have changed only `amount`. If you copy only into empty rows, you keep a wrong number.
- If `amount` must not be empty, then code that no longer fills it will fail. Before step 3, take away that rule, and give it to `pesos` instead.
- For a large table, copy the values in small portions. One huge `UPDATE` holds on to all the rows that it changes, and others who want to change them have to wait.

> [!check]
> Step 2 is live, and you find a mistake. Can you go back to step 1?
>
> - [x] Yes, because both columns are still written
> - [ ] No, because the new column has to go first
> - [ ] Only at night
>
> The version of step 1 reads `amount`, and `amount` is complete. That is why you go on writing both.

## Not every change locks the table for long

While PostgreSQL changes a table, [others may have to wait][pg-alter]. How long depends on the change:

| Change | On a large table |
|---|---|
| Add a column, empty or with a fixed value | [Very fast][pg-add-column] |
| Add a column with a value that is calculated for each row, such as `clock_timestamp()`. The usual `now()` is fast | Slow, because every row is written again |
| Add a rule, such as `CHECK (pesos > 0)` | Looks at every row, and everyone has to wait, even to read |
| Add the rule as `NOT VALID`, and check later with `VALIDATE` | Fast first, and then [without blocking changes][pg-notes] |

Even a fast change must wait until nobody is using the table, and everyone who comes after it waits behind it. So [set a limit][pg-lock-timeout]. If it doesn't get its turn within two seconds, it gives up, and you try again later:

```sql
SET lock_timeout = '2s';
ALTER TABLE payments ADD COLUMN pesos integer;
```

Try each change on a copy that is as large as the real table. [Why is it slow?](/lessons/why-is-it-slow) explains what takes the time.

> [!check]
> You want to add a rule to a table with 50 million payments, in the middle of the day. Which way is gentler?
>
> - [ ] Add it with one normal command
> - [x] Add it as `NOT VALID`, and validate it afterwards
> - [ ] Copy the table first
>
> New rows are checked from the first second. The old ones are checked afterwards, while customers go on paying.

## A new value is a change too

Tables aren't the only thing that two versions share. Say that a payment gets a new status, `REFUNDED`. Old code knows `PAID` and `FAILED`:

```java
enum Status { PAID, FAILED }

Status status = Status.valueOf("REFUNDED");
```

```text
IllegalArgumentException:
No enum constant Status.REFUNDED
```

Java's `valueOf` [throws an error][java-valueof] for a name that isn't in the list. Jackson, which turns JSON into Java, [does the same][jackson-enum] unless you tell it otherwise.

Amazon found that the most frequent reason why going back isn't possible is a change in how data is written or exchanged. For example, the old version [can't read what the new one wrote][aws-rollback]. Its answer is to split the change in two:

> [!steps]
> 1. **Release a version that can read the new value**, but never writes it. It shows, for example, "Refunded".
> 2. **Make sure that every server has it.** One forgotten server is enough for trouble.
> 3. **Only then write the value**, first for a few customers.

After step 1 you can go back, because no new value exists yet. After step 3 you can go back to step 1, because that version can read it. You can't go back by both at once.

> [!check]
> Why are reading and writing the new value two releases?
>
> - [ ] Because a release may hold only one change
> - [x] So that there is always a version before it that can read everything
> - [ ] So that the program gets faster
>
> If both come together, the version before knows nothing of the value, and the way back is blocked.

## Is the way back open?

"We can always go back" is true only if someone has checked it. Ask **before** the release:

| Question | If the answer is no |
|---|---|
| Can the old version read what the new one writes? | Split the release in two |
| Do its settings still fit? | Note them down with the version |
| Are all columns that it needs still there? | Remove them later |
| Has anyone tried to go back? | Try it on the test server |

[Fixing a bug so it stays fixed](/lessons/fixing-a-bug-so-it-stays-fixed) says: go back first, and look for the cause second. That is still right, if these answers are yes. If they aren't, the quickest way may be **forward**: a small release that only teaches the old version to read the new data.

> [!caution]
> Never make data fit by lying. If money was taken, don't change the status to `FAILED` only because the old version knows that word.

**Two real cases.** In July 2019, the payment company Stripe had an outage and returned a part of its database system to an older version. That went well for half an hour. Then the old version [didn't get along with a newer setting][stripe], and most requests failed once more.

In 2012, the trading company Knight Capital released new code, and [one of its eight servers was forgotten][knight]. There, a switch that the new code used for something else started very old code. The team then removed the new code from the seven servers where it was right. That made it worse, because the old code was there as well. The wrong orders ran for about 45 minutes. In the end they cost the company more than 460 million dollars.

> [!check]
> What do the two cases teach about going back?
>
> - [ ] Never go back
> - [ ] Going back is always the safest step
> - [x] The old version must fit the data and settings of today
>
> It worked yesterday, in yesterday's surroundings. Check what has changed since.

## Few customers first, and a fair comparison

Give the new version to 5% of the customers. Then look at two or three numbers, such as failed payments and waiting time.

> [!compare]
> At 20:00, 2% of the payments in the new version fail. Is that bad?
>
> - Compared with this morning. But the evening is different:
>
>   ```text
>   new version, 20:00   2.0%
>   old version, 09:00   0.5%
>   ```
>
> - Compared with the old version at the same hour:
>
>   ```text
>   new version, 20:00   2.0%
>   old version, 20:00   1.9%
>   ```

Google's teams warn about the first way: [time itself changes the numbers][canary-time]. In the evening more people pay, and the bank is slower. With the second way, both versions have the same evening.

Be careful with small numbers. If 5% are only 20 payments, one failure is 5%. Wait until there are enough, and decide beforehand when you would stop.

> [!check]
> The new version has run for ten minutes with 12 payments, and none failed. What do you know?
>
> - [x] Not much yet
> - [ ] That it is better than the old one
> - [ ] That it can be given to everyone
>
> Even if one in ten payments failed, 12 payments could easily all go well by chance. Wait for more.

## Switching off an old server

A server that is stopped may be in the middle of a payment. A good program first takes no new requests, finishes those that it has, and then ends. Spring Boot [does this by default][boot-shutdown], and waits [up to 30 seconds][boot-timeout]. If a payment takes longer than that, it is cut off.

So a payment must still be safe when it is cut off halfway. [Idempotency](/lessons/idempotency) and [Changing data safely](/lessons/changing-data-safely) explain how.

> [!check]
> What should a server do when it is told to stop?
>
> - [ ] End at once
> - [x] Take no new requests, and finish those that it has
> - [ ] Go on until nobody sends a request any more
>
> Otherwise every release cuts off a few customers. And waiting for silence could take for ever.

## Trade-offs and limits

- **Small steps cost time.** For a tool that three colleagues use, tell them and stop it for a minute.
- **Two ways in the code are confusing.** Clean up when the change is done.
- **Some changes have no way back.** What was deleted is gone, and an email that was sent stays sent. Do those last, and have a backup that someone has tested.
- **We tried the error message and the commands in small examples**, and not on a table with millions of rows. Try yours on a copy.

> [!check]
> An app for three colleagues needs a renamed column. What is sensible?
>
> - [ ] Four releases, always
> - [x] Tell them, stop it for a minute, and rename
> - [ ] Never rename a column
>
> The careful way is for programs that can't stop. Here a minute costs nobody anything.

## Common mistakes

- Renaming or deleting a column in the same release as the code.
- Writing a new value before every server can read it.
- Saying "we can go back" without having tried it.
- Forgetting one server.
- Forgetting the apps on the phones.
- Comparing this evening with this morning.
- Never removing the old column.

## Summary

- During a release, old and new versions share the same data.
- Add first, move everyone, remove last.
- First read a new value everywhere, and only then write it.
- Going back changes the code, not the data.
- Start with a few customers, and compare at the same time.
- Let a server finish its work before it stops.

## Exercises

1. Which of these can you release in one step: (a) add an empty column `note` that the code begins to fill; (b) delete the column `fax`, which old code still reads; (c) rename a table?
2. A payment gets the new status `EXPIRED`. Write down the two releases.
3. After a release, some requests fail and some don't, without any pattern among the customers. What do you check first?
4. The new version writes dates as `2027-01-05`, and the old one as `05/01/27`. After going back, a report is empty. What went wrong?
5. The new version has 3% errors at noon. What number do you need in order to judge that?
6. Your colleague wants to drop the old column right after the release, "so that we don't forget". What do you answer?

### Answers

1. **Only (a).** The old version doesn't know the column and isn't disturbed by it, as long as it may be empty. For (b), first release code that no longer reads it. For (c), go in steps, as with a column.
2. **First a version that can read and show `EXPIRED`. Then, when all servers have it, one that writes it.**
3. **Whether all servers run the same version and the same settings.** One server that differs looks just like this.
4. **The old version can't read the new dates.** It should have learned to read both first.
5. **The errors of the old version at noon**, and how many payments the 3% are.
6. **Then the way back is closed**, just when you need it most. Put a date into the calendar instead.

## References

All sources were opened on 1 January 2027, except the videos.

**Product documentation**

- PostgreSQL: [ALTER TABLE][pg-alter], [Adding a column][pg-add-column] and [lock_timeout][pg-lock-timeout]
- Kubernetes: [Performing a rolling update][k8s-rolling]
- Java: [Enum.valueOf][java-valueof]
- Jackson: [EnumFeature][jackson-enum], in its source code
- Spring Boot: [Graceful shutdown][boot-shutdown]

**Practice**

- Danilo Sato: [Parallel Change][parallel-change]
- Amazon: [Ensuring rollback safety during deployments][aws-rollback]
- Google's workbook on site reliability: [Canarying releases][canary-time]

**Incident reports**

- Stripe: [Root cause analysis of 10 July 2019][stripe]
- US Securities and Exchange Commission: [Order on Knight Capital][knight], 2013, paragraphs 1, 13 to 17 and 27

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Every engineer should know this.. (Expand-Contract Pattern)](https://www.youtube.com/watch?v=ONSCQWLD9d0), Software Developer Diaries, 7 min
- [Deployment Strategies Explained: Blue-Green vs. Canary vs. Rolling](https://www.youtube.com/watch?v=H5z70EBtEow), CodeLucky, 4 min
- [How do software projects achieve zero downtime database migrations?](https://www.youtube.com/watch?v=2XhMr0UvU0c), Visualcoders, 9 min

[k8s-rolling]: https://kubernetes.io/docs/tutorials/kubernetes-basics/update/update-intro/#updating-an-application
[parallel-change]: https://martinfowler.com/bliki/ParallelChange.html
[aws-rollback]: https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments
[java-valueof]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Enum.html#valueOf(java.lang.Class,java.lang.String)
[jackson-enum]: https://github.com/FasterXML/jackson-databind/blob/3.x/src/main/java/tools/jackson/databind/cfg/EnumFeature.java
[pg-alter]: https://www.postgresql.org/docs/current/sql-altertable.html
[pg-add-column]: https://www.postgresql.org/docs/current/ddl-alter.html#DDL-ALTER-ADDING-A-COLUMN
[pg-notes]: https://www.postgresql.org/docs/current/sql-altertable.html#SQL-ALTERTABLE-NOTES
[pg-lock-timeout]: https://www.postgresql.org/docs/current/runtime-config-client.html#GUC-LOCK-TIMEOUT
[canary-time]: https://sre.google/workbook/canarying-releases/#before-after-evaluation-is-risky
[boot-shutdown]: https://docs.spring.io/spring-boot/reference/web/graceful-shutdown.html
[boot-timeout]: https://docs.spring.io/spring-boot/appendix/application-properties/index.html#application-properties.core.spring.lifecycle.timeout-per-shutdown-phase
[stripe]: https://stripe.com/rcas/2019-07-10
[knight]: https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf
