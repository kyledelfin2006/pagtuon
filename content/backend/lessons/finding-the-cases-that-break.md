# Finding the cases that break

**After this lesson you can:**

- sort inputs into groups that should behave alike
- pick the values at the edge of each group
- list the missing, empty and too long cases
- use a table when several conditions decide
- test steps that come at the wrong moment
- check that the parts of a split add up
- write one test that runs with many inputs

**Before you start:** read [What a test should prove](/lessons/what-a-test-should-prove).

## The essentials

Support writes to you: "A customer tried to pay exactly 10,000 pesos. The app says that it is over the limit." The rule says: **a payment may be at most 10,000.00 pesos.** This is the code:

```java
boolean allows(BigDecimal amount) {
    return amount.signum() > 0 && amount.compareTo(LIMIT) < 0;
}
```

It uses `<` where the rule needs `<=`. There was a test, with a payment of 5,000 pesos. It passes with either sign.

You can't test every amount, so choose:

1. **Make groups** of inputs that should be treated alike. Here: zero or less, allowed amounts, and too much.
2. **Test one value from each group**, and also the groups that must be refused.
3. **Test the edges**, where one group ends and the next begins.

| Amount | Expected | Why this one |
|---|---|---|
| 0.00 | Refused | The last amount that is too small |
| 0.01 | Allowed | The first allowed amount |
| 10,000.00 | Allowed | The last allowed amount |
| 10,000.01 | Refused | The first amount that is too big |

Then ask what else can arrive: nothing at all, an empty text, or a text that is far too long.

> [!key idea]
> **Don't test more values. Test different ones.** One from each group, and both sides of every edge.

That is enough for the quick check. The rest of the lesson looks at each step, at money and dates, and at rules with several conditions.

## Groups that behave alike

If 5,000 pesos works, 5,001 almost certainly works too. The program has no reason to treat them differently. Testers call such a group an [equivalence partition][istqb]: in theory, one value can speak for all of it.

For the payment there are more groups than it seems:

| Group | One example | Expected |
|---|---|---|
| Zero or less | -50.00 | Refused |
| Allowed | 5,000.00 | Allowed |
| Over the limit | 25,000.00 | Refused |
| Not a number | `ten` | Refused |
| Missing | nothing | Refused |

People often test the allowed group three times and the others never. Give the refusals the same care.

> [!caution]
> The groups come from the rule. The code may have others that you can't see, for example a special path for amounts over 5,000. If you know of one, add a group for it.

> [!check]
> Which three amounts tell you the most?
>
> - [ ] 100, 200 and 300
> - [x] -50, 5,000 and 25,000
> - [ ] 4,999, 5,000 and 5,001
>
> They come from three different groups. The other sets test the allowed group three times.

## The edges

Mistakes with `<` and `<=` show only at the edge of a group. The ISTQB, which certifies testers, says that [developers are more likely to make errors there][istqb]. So test the edge and its neighbour across the line.

How far away is a neighbour? One step. For pesos and centavos that is 0.01. For a number of items it is 1.

Sometimes both neighbours are worth it. Look at which value finds which mistake:

| The code says | 9,999.99 | 10,000.00 | 10,000.01 |
|---|---|---|---|
| `<=`, correct | Allowed | Allowed | Refused |
| `<` | Allowed | **Refused** | Refused |
| `==` | **Refused** | Allowed | Refused |
| No limit at all | Allowed | Allowed | **Allowed** |

Each wrong answer is in bold. The edge and the value above it find two of the three mistakes. Only 9,999.99 finds the third. Whether that is worth another value depends on what a mistake would cost.

> [!check]
> A password must have at least 12 characters. Which lengths test the edge?
>
> - [ ] 1 and 100
> - [ ] 12 and 20
> - [x] 11 and 12
>
> 11 is the last length that is refused, and 12 is the first that is allowed.

## When the rule is unclear

"Payments under 10,000 pesos" and "payments up to 10,000 pesos" are different rules. If the text doesn't say what happens at the edge, ask. You have found a gap before any code was written.

> [!check]
> The rule says "free delivery over 500 pesos". An order is exactly 500. What do you expect?
>
> - [x] By these words no, but ask to be sure
> - [ ] Free delivery, to be kind
> - [ ] Whatever the code does now
>
> "Over 500" leaves 500 out. People often write "over" when they mean "from", so it is worth a question.

## Missing, empty and too long

Some cases come back for almost every field. Keep a list:

| Case | For a note on a payment |
|---|---|
| Missing | `null` |
| Empty | `""` |
| Only spaces | `" "` |
| The longest allowed | 140 characters |
| One too long | 141 characters |
| Unusual, but valid | `Niño's lunch` |

`null`, `""` and `" "` are three different things in Java. A check for one of them can miss the others.

> [!caution]
> Decide what counts as a character. Java's [`length()`][java-length] says 2 for the single emoji 👍. So a limit of 140 may refuse a note that looks short enough. Test the limit with an emoji too.

Failures of other parts belong on the list as well: the database is down, or the bank doesn't answer. A [study from 2014][yuan-2014] looked at 198 failures in five large distributed systems, such as Cassandra and Redis. 48 of them were catastrophic. In 92% of those 48, the software had noticed an error and then handled it wrongly. Payment apps are different systems, but the warning is useful: **test what happens after the error.**

> [!check]
> A test sends a note of `""`, and it is refused. Is a note of three spaces refused too?
>
> - [ ] Yes, both are empty
> - [x] You don't know yet
> - [ ] No, spaces are always allowed
>
> They are different texts. `isEmpty()` lets the spaces through, and `isBlank()` catches both.

## Money and dates

Both have edges that are easy to forget.

**Money.** A `BigDecimal` remembers its number of decimals. So [`equals` says that 100 and 100.00 are different][java-equals], and this test fails:

```java
assertEquals(new BigDecimal("100"), new BigDecimal("100.00"));
```

```text
expected: <100> but was: <100.00>
```

Write the expected value with the decimals that the rule promises. In code that compares amounts, use [`compareTo`][java-compareto], which looks only at the value. Create amounts from text, because [`new BigDecimal(0.1)` is not exactly 0.1][java-double].

**Dates.** Months and years have different lengths:

| Question | Java's answer |
|---|---|
| 31 March plus one month | [30 April][java-months] |
| 29 February 2028 plus one year | [28 February 2029][java-years] |

Java picks the last day that exists. Whether that is right for a subscription is a question about your rule.

Midnight is an edge too. If the limit is for each day, which day does a payment at 00:00:00 belong to, and in which time zone?

> [!check]
> A monthly payment starts on 31 January. Which date should you test next?
>
> - [ ] 15 February
> - [ ] 1 January
> - [x] The payment in February
>
> There is no 31 February, so the rule has to say something special. That is where code goes wrong.

## When several conditions decide

A payment is accepted if the account is active, the amount is within the limit, and there is enough money. Three yes-or-no questions make eight combinations. A [decision table][istqb] puts them in order. If the app checks from left to right and stops at the first problem, four rows are enough:

| Account active | Within the limit | Enough money | Result |
|---|---|---|---|
| No | Any | Any | Refused: account closed |
| Yes | No | Any | Refused: over the limit |
| Yes | Yes | No | Refused: balance too low |
| Yes | Yes | Yes | Accepted |

The table often finds a gap in the rule itself. What should a customer see who is over the limit **and** has too little money?

Break one condition at a time. If a test payment breaks two, you can't tell which check refused it.

> [!example]
> How many conditions have to combine before something fails? The US standards institute NIST [compared failures in several kinds of systems][nist-800-142]. One value alone was enough for 17% to 68% of them, and one or two values for 62% to 97%. The authors call their data "not conclusive". So single values are a good start, and pairs are worth a look.

> [!check]
> You want to test the refusal for a low balance. Which payment do you use?
>
> - [ ] Closed account, low balance
> - [x] Active account, within the limit, low balance
> - [ ] Active account, over the limit, low balance
>
> Only the balance is wrong, so only that check can refuse it.

## One test with many inputs

You don't need five copies of a test. JUnit can [run one test method once for each row][junit-csv]:

```java
@ParameterizedTest
@CsvSource({
    "    0.00, false",
    "    0.01, true",
    " 9999.99, true",
    "10000.00, true",
    "10000.01, false"
})
void allowsPaymentsUpToTheLimit(BigDecimal amount, boolean allowed) {
    assertEquals(allowed, rule.allows(amount));
}
```

With the wrong `<`, four rows pass and one fails:

```text
allowsPaymentsUpToTheLimit(BigDecimal, boolean)[4]
expected: <true> but was: <false>
```

`[4]` is the fourth row: 10000.00. The expected result stands beside each input, so the test needs no logic of its own.

For missing and empty texts there is [a ready-made source][junit-null]. It gives `null` and `""`, but not spaces, so add those:

```java
@ParameterizedTest
@NullAndEmptySource
@ValueSource(strings = {" ", "\t"})
void refusesAPaymentWithoutANote(String note) {
    assertFalse(rule.validNote(note));
}
```

> [!compare]
> How to cover many inputs:
>
> - **A loop inside one test.** It stops at the first wrong value, and the message doesn't say which one it was:
>
>   ```java
>   for (String amount : allowed) {
>       assertTrue(rule.allows(new BigDecimal(amount)));
>   }
>   ```
>
> - **One row for each input.** Every row runs, and each failure names its row:
>
>   ```java
>   @ParameterizedTest
>   @ValueSource(strings = {"0.01", "10000.00"})
>   void allows(BigDecimal amount) {
>       assertTrue(rule.allows(amount));
>   }
>   ```

> [!check]
> You use `@NullAndEmptySource` alone. Which case is **not** tested?
>
> - [ ] `null`
> - [ ] `""`
> - [x] `" "`
>
> A space is neither missing nor empty. Add it with `@ValueSource`.

## Splitting and rounding

Three friends split a bill of 100 pesos. Each share is rounded to the centavo:

| Total | People | Each share | Sum of the shares |
|---|---|---|---|
| 100.00 | 4 | 25.00 | 100.00 |
| 100.00 | 3 | 33.33 | **99.99** |
| 200.00 | 3 | 66.67 | **200.01** |
| 0.01 | 3 | 0.00 | **0.00** |

One centavo is lost, or appears from nowhere. Martin Fowler describes this as [a classic problem with money][fowler-money]. The rule to test is short: **the parts add up to the whole.**

```java
@ParameterizedTest
@CsvSource({"100.00, 4", "100.00, 3", "200.00, 3", "0.01, 3"})
void sharesAddUpToTheTotal(BigDecimal total, int people) {
    BigDecimal sum = split(total, people).stream()
            .reduce(BigDecimal.ZERO, BigDecimal::add);

    assertEquals(total, sum);
}
```

The first row passes. The second one shows the problem:

```text
expected: <100.00> but was: <99.99>
```

One cure is to count in centavos and hand out what is left over: 33.34, 33.33 and 33.33. Who pays the extra centavo is a question for the business.

The same goes for rounding itself. Half a centavo can go up, or [to the nearest even digit][java-rounding]: 2.345 becomes 2.35 or 2.34. If the rule doesn't say which, ask. The fee rule in [the first lesson](/lessons/what-a-test-should-prove) doesn't, and its code simply chose one.

> [!caution]
> The sum alone doesn't prove a fair split. 100, 0 and 0 also add up. Test too that the shares differ by one centavo at most.

> [!check]
> A bill is split between three people. Which total tests the rounding?
>
> - [ ] 300.00
> - [x] 100.00
> - [ ] 90.00
>
> The other two divide evenly, so no centavo is left over.

## The right step at the wrong moment

Sometimes the input is fine, but it comes too early, too late or twice. A payment can be refunded. Can it be refunded again?

Write down the **states** of a payment, and what each step does in each state. This rule is simplified:

| State now | Pay | Fail | Refund |
|---|---|---|---|
| Pending | Paid | Failed | **Refused** |
| Paid | **Refused** | **Refused** | Refunded |
| Refunded | **Refused** | **Refused** | **Refused** |
| Failed | **Refused** | **Refused** | **Refused** |

Three steps are allowed, and nine are not. Most people test the three. This is called [state transition testing][istqb], and the table is what makes the nine visible.

JUnit can [go through all states][junit-enum] and leave one out:

```java
@ParameterizedTest
@EnumSource(value = Status.class, names = "PAID", mode = EnumSource.Mode.EXCLUDE)
void refusesARefundUnlessPaid(Status now) {
    Payment payment = new Payment(now);

    assertThrows(IllegalStateException.class, payment::refund);
    assertEquals(now, payment.status());
}
```

The code refuses a refund for pending and failed payments. Someone forgot the third state:

```text
[2] REFUNDED
Expected java.lang.IllegalStateException to be thrown, but nothing was thrown.
```

The customer gets the money back twice. If a new state is added later, this test tries it by itself.

Try one forbidden step in each test. And keep one test that walks the whole way: pending, paid, refunded.

> [!caution]
> "Refused" is a decision too. If the app only repeats a request because the reply was lost, the first answer may be the better one. [Idempotency](/lessons/idempotency) explains when.

> [!check]
> Paying and refunding each have a green test. Which new test is most likely to find something?
>
> - [ ] Refund another paid payment
> - [ ] Pay another pending payment
> - [x] Refund a payment that is already refunded
>
> The first two repeat steps that work. The third tries a step that must be refused.

## A real case

On 29 February 2012, Microsoft's Azure cloud failed for many customers. [Microsoft's report][azure-2012] explains the start of it. Each new virtual machine made a certificate that was valid for one year. The code took today's date and added one to the year. That gave 29 February 2013, a day that doesn't exist.

Creating the certificate failed. After several failed tries, healthy servers were marked as broken. Their work moved to other servers, which then failed too. Microsoft promised better tests for bugs with dates.

The date was no secret. It comes every four years. It was an edge that no test had visited in time.

> [!check]
> Which test date could have shown the mistake?
>
> - [x] 29 February
> - [ ] 28 February
> - [ ] 31 December
>
> Only 29 February plus one year gives a day that doesn't exist.

## Trade-offs and limits

- **More rows are not always better.** Ten amounts from one group cost time and find the same thing.
- **Groups are a guess** about how the program behaves. A surprise can hide inside one.
- **Combinations grow fast.** Ten yes-or-no conditions make 1,024. Choose by what a mistake would cost.
- **The table is only as good as the rule.** Show it to someone who knows the business.

> [!check]
> A test has 40 rows, all between 100 and 9,000 pesos. What would you do?
>
> - [ ] Add 40 more
> - [x] Keep one or two, and add the edges and refusals
> - [ ] Delete the test
>
> They all come from one group. The other groups and the edges are missing.

## Common mistakes

- Testing only values from the middle.
- Forgetting the groups that must be refused.
- Testing the edge without its neighbour.
- Breaking two conditions in one test.
- Treating `null`, empty and spaces as the same thing.
- Comparing amounts with `equals`.
- Guessing what an unclear rule means at its edge.
- Testing dates only with today's date.
- Testing each step only once, from the state where it works.
- Testing a split only with numbers that divide evenly.

## Summary

- Sort the inputs into groups, and take one from each.
- Test both sides of every edge.
- Missing, empty and too long belong on every list.
- Months, years and midnight are edges too.
- Use a table for several conditions, and break one at a time.
- List the states, and test the steps that must be refused.
- After a split, the parts must add up to the whole.
- Write one test with a row for each case.

## Exercises

A cash machine has this rule: **a customer can take out 100 to 20,000 pesos, in steps of 100.** The message to the customer depends on what is wrong: too little, too much, or not a step of 100.

1. Which groups of amounts are there?
2. Which amounts test the edges at the bottom and at the top?
3. Why is 99 a poor choice to test "too little"?
4. Which amount tests "not a step of 100", and nothing else?
5. The code says `amount > 100` where it should say `amount >= 100`. Which amount finds that?
6. The rule is now "20,000 pesos for each day". Name two new cases.
7. Is it enough to test the machine with 500 pesos and with an empty input?
8. A card can be active, blocked or expired. A blocked card can be made active again, and an expired one can't. Which test is easily forgotten?

### Answers

1. **Four:** less than 100, allowed, more than 20,000, and amounts that are not a step of 100. A missing amount is a fifth.
2. **0 and 100 at the bottom, 20,000 and 20,100 at the top.** The step is 100, so the neighbours are 100 away.
3. **It breaks two rules.** It is too little, and it is not a step of 100. You can't tell which check refused it.
4. **An amount inside the range, such as 150.**
5. **Exactly 100.** The wrong code refuses it, and the rule allows it.
6. **Two withdrawals that reach the limit together**, such as 15,000 and then 5,000, and then one more. **And one just before and one just after midnight.**
7. **No.** That is one allowed amount and one missing one. The edges, too little, too much and the steps are not tested.
8. **Making an expired card active again.** It must be refused, and the card must stay expired.

## References

All sources were opened on 31 December 2026.

**Research**

- Yuan and others: [Simple Testing Can Prevent Most Critical Failures][yuan-2014], 2014
- Kuhn, Kacker and Lei: [Practical Combinatorial Testing][nist-800-142], NIST, 2010

**Product documentation**

- JUnit: [Rows of values][junit-csv], [Null and empty sources][junit-null] and [All values of an enum][junit-enum]
- Java: [`BigDecimal.equals`][java-equals], [`compareTo`][java-compareto] and [creating one from a `double`][java-double]
- Java: [`LocalDate.plusMonths`][java-months] and [`plusYears`][java-years]
- Java: [`String.length`][java-length] and [`RoundingMode`][java-rounding]

**Practice**

- ISTQB: [Foundation Level syllabus 4.0.1][istqb], section 4.2
- Martin Fowler: [Money][fowler-money]

**Incident report**

- Microsoft: [Summary of Windows Azure Service Disruption on Feb 29th, 2012][azure-2012]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Equivalence Partitioning In Testing-Boundary Value Analysis In Testing With Example-Software Testing](https://www.youtube.com/watch?v=uydAyjqTSiw), Software and Testing Training, 10 min
- [Parameterized Tests in JUnit 5: CsvSource, MethodSource, ArgumentsSource](https://www.youtube.com/watch?v=_b9LYhzzdHg), Alexander Sergeenko, 10 min, uses JUnit 5
- [What is Boundary Value Analysis in Testing? (with examples)](https://www.youtube.com/watch?v=tfQx-IWyGvI), Nicola Lindgren, 4 min

[istqb]: https://www.istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf
[yuan-2014]: https://files.usenix.org/s3fs-public/cdn/osdi14-paper-yuan.pdf
[nist-800-142]: https://nvlpubs.nist.gov/nistpubs/legacy/sp/nistspecialpublication800-142.pdf
[junit-csv]: https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html#sources-CsvSource
[junit-null]: https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html#sources-null-and-empty
[junit-enum]: https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html#sources-EnumSource
[java-length]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/String.html#length()
[java-rounding]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/math/RoundingMode.html
[fowler-money]: https://martinfowler.com/eaaCatalog/money.html
[java-equals]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/math/BigDecimal.html#equals(java.lang.Object)
[java-compareto]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/math/BigDecimal.html#compareTo(java.math.BigDecimal)
[java-double]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/math/BigDecimal.html#%3Cinit%3E(double)
[java-months]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/LocalDate.html#plusMonths(long)
[java-years]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/LocalDate.html#plusYears(long)
[azure-2012]: https://azure.microsoft.com/en-gb/blog/summary-of-windows-azure-service-disruption-on-feb-29th-2012/#the-leap-day-bug
