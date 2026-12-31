# Unit, integration or end-to-end?

**After this lesson you can:**

- tell three sizes of test apart
- say what each size can and can't find
- explain why a stand-in database may hide a problem
- choose the smallest test that can still find a problem
- judge advice about the "right" mix of tests
- test a refusal through the API, with the login check in place
- look for a wrong setting right after a release

**Before you start:** read [What a test should prove](/lessons/what-a-test-should-prove).

## The essentials

A shop starts to use your payment service. Both teams have green tests. On the first day, a customer buys a pair of shoes for 500 pesos and is charged 5.

The shop's test checks what the shop sends:

```java
@Test
void sendsTheAmount() {
    assertEquals("amount=500", shop.bodyFor(500));
}
```

The payment service's test checks what the service reads:

```java
@Test
void readsTheAmount() {
    assertEquals(new BigDecimal("500.00"), service.pesosFrom("amount=50000"));
}
```

Both are right about their own part. The shop sends **pesos**, and the service reads **centavos**. Only a test that runs both parts together can see that they disagree:

```java
@Test
void theServiceReadsWhatTheShopSends() {
    String body = shop.bodyFor(500);

    assertEquals(new BigDecimal("500.00"), service.pesosFrom(body));
}
```

```text
expected: <500.00> but was: <5.00>
```

This lesson uses three names:

| Size | What runs | Good at |
|---|---|---|
| **Unit** | A small part of your code, alone | Rules and calculations. Fast, and it points at the mistake |
| **Integration** | Your code with a real neighbour, such as the database | Whether two parts agree |
| **End-to-end** | The whole system, used as a customer would | Whether the important paths work at all |

> [!key idea]
> **A test can find a problem only in the parts that it runs.** Pick the smallest test that includes the parts that could disagree.

That is enough for the quick check. The rest of the lesson looks at the names, at databases, and at how many tests of each size to write.

## The names are not fixed

Ask three teams what a unit test is, and you may get three answers. Martin Fowler calls the term [very ill-defined][fowler-unit]. For some, a unit test replaces every neighbour of the class. For others, it may use the real ones. "Integration test" [has at least two meanings][fowler-integration] as well.

Google sorts tests by [what they are allowed to use][swe-size]. That is easier to check:

| Google's size | Runs in | Roughly |
|---|---|---|
| Small | One process | Unit |
| Medium | One computer | Integration |
| Large | Several computers, if needed | End-to-end |

The name matters less than the question behind it: which parts really run, and which are replaced?

> [!check]
> A colleague says: "We have integration tests for that." What is the best next question?
>
> - [ ] "How many?"
> - [x] "Which parts really run in them?"
> - [ ] "What is their coverage?"
>
> Teams use the word differently. The parts that run decide what the tests can find.

## What each size can find

> [!compare]
> The rule is "a fee of 1.5%, at least 10 pesos". Which test is better for it?
>
> - **End-to-end.** It starts everything, logs in and pays. A failure could come from the login, the network, the page or the fee:
>
>   ```text
>   open the page → log in → pay 200
>   → read the fee on the receipt
>   ```
>
> - **Unit.** It runs only the calculation. A failure means that the fee is wrong:
>
>   ```java
>   assertEquals(new BigDecimal("10.00"),
>       calculator.feeFor(new BigDecimal("200.00")));
>   ```

For the disagreement about centavos it is the other way round. No unit test of either part can show it.

| Problem | Smallest test that can find it |
|---|---|
| The fee is calculated wrongly | Unit |
| A query leaves out rows with `NULL` | Integration, with the database |
| Two parts disagree about the format | Integration, with both parts |
| The app is started with a wrong setting | End-to-end, or a check after the release |
| The Pay button is hidden on a phone | End-to-end, in a browser |

Settings are easy to forget, and a unit test doesn't see them. One of Google's books calls changes to configuration [the number one reason for its major outages][swe-config]. In another count from Google, for 2010 to 2017, they [set off 31% of the outages][sre-triggers], second to new versions of programs with 37%.

> [!example]
> Do integration tests find different kinds of bugs? One study of open-source projects [found no evidence that one type finds certain kinds better][trautsch-2020]. It used mistakes that were planted on purpose, and [only libraries and frameworks][trautsch-2019]. So it can't tell us about a wrong database rule or a changed bank. It does warn us not to claim too much. What stays true is simple logic: a part that doesn't run can't fail.

> [!check]
> The login works with one server and fails with two, because each server remembers its own logins. Which test can show it?
>
> - [ ] A unit test of the login class
> - [ ] A test with one server and a real database
> - [x] A test that runs two servers
>
> The problem lives between the servers. [Statelessness](/lessons/statelessness) explains the bug itself.

## Why a real database matters

A list in memory can stand in for a table:

```java
class InMemoryCustomers {
    private final List<Customer> rows = new ArrayList<>();

    void save(Customer customer) {
        rows.add(customer);
    }
}
```

It is fast, and it accepts the same email twice. The real table has a `UNIQUE` rule and refuses the second one:

```text
ERROR:  duplicate key value violates unique constraint "customers_email_key"
```

A test with the list says that all is well. The list knows nothing about your constraints, your transactions or your SQL.

Another option is a small database that runs in memory, such as H2. It understands SQL, but not exactly the same SQL. H2 can imitate others, and its own documentation says that this covers [only a small part of the differences][h2-modes]. PostgreSQL's `ON CONFLICT DO NOTHING` [is a syntax error in H2 by default][tc-h2], for example, although H2 accepts it in its PostgreSQL mode.

Opinions differ. Spring's documentation says that in-memory databases [generally work well for tests][spring-jpa]. They need no installation. The question is what you want to prove:

| You want to prove | Use |
|---|---|
| That a calculation is right | No database |
| That your query, constraint or transaction works | The same database as in production |

Starting the real one is no longer hard. [Testcontainers][spring-tc] starts it in Docker for the tests and removes it afterwards.

> [!check]
> A test saves two customers with the same email in a list, and both are accepted. What does that prove about the real system?
>
> - [x] Nothing, because the list has no `UNIQUE` rule
> - [ ] Two accounts with one email are possible
> - [ ] The `UNIQUE` rule is broken
>
> The rule lives in the database, and the database didn't run.

## Refusals go through the door

Only customers who are logged in may ask for a refund. The refund code has a unit test, and a separate check in front of the API asks for the login. One day, someone forgets to connect that check to the new address.

| The test | Login check connected | Login check forgotten |
|---|---|---|
| Calls `refund("41")` directly | Green | **Green** |
| Sends a request without a login | Green | **Red** |

The first test went around the door, so it can't know whether the door is locked. The second one comes in the way a stranger would:

```java
@Test
void refusesARefundWithoutALogin() {
    Response answer = nobody.post("/payments/41/refunds");

    assertEquals(401, answer.status());
    assertEquals(0, refunds.countFor("41"));
}
```

```text
expected: <401> but was: <201>
```

The last line matters as well. A service can answer `401` after it has already saved the refund.

This is an integration test. It needs the API and its login check, but no browser. Spring Boot can [start a real server][spring-server] for it.

> [!caution]
> A login is not enough. The next question is whether this customer may touch **this** payment. OWASP puts that mistake [first on its list of API risks][owasp-bola]. [Prove it with a second user](/lessons/whos-asking) shows the test.

> [!check]
> A unit test calls `refund()` directly and passes. What does it say about callers without a login?
>
> - [x] Nothing, because the login check didn't run
> - [ ] They are refused
> - [ ] They can make refunds
>
> The test went around the check. Only a request through the API shows whether it is there.

## Choosing the size

> [!steps]
> 1. **Name the problem.** "A payment is saved twice when the app retries."
> 2. **List the parts that take part in it.** The API, the code and the table with its `UNIQUE` rule.
> 3. **Pick the smallest test with all of them.** Here: an integration test with the real database.
> 4. **Ask what is left out.** The customer's phone and the bank. Does another test cover them?

For most features this gives a mix:

- several unit tests for the rules and their edges
- a few integration tests for each query and each neighbour
- one or two end-to-end tests for the paths that the business can't live without

Don't test every edge at every size. If five unit tests cover the edges of the fee, the end-to-end test needs only one payment.

> [!check]
> The fee has six edge cases. Where do you test them?
>
> - [ ] All six end-to-end
> - [x] Six as unit tests, and one normal payment end-to-end
> - [ ] All six at every size
>
> The edges are about the calculation. The large test only has to show that the calculation is connected.

## Right after the release

The address of the bank is misspelled in one production setting. All tests are green, because they use their own settings. Without another check, the first customer finds it.

So ask the released service one harmless question. This is a **smoke test**: [very simple, but about something critical][sre-smoke].

```java
@Test
void theReleasedServiceCanReachTheBank() {
    Response answer = live.get("/checks/bank");

    assertEquals(200, answer.status());
}
```

```text
expected: <200> but was: <503>
```

`/checks/bank` is an address that you build for this. It uses the real settings, asks the bank for something harmless, and moves no money. A check that only opens the home page would be green here.

A **canary release** limits the harm of what is still missed. The new version first goes to [a small part of the traffic, for a limited time][sre-canary]. If something looks wrong, everyone goes back to the old one.

| What differs | Smoke test | Canary release |
|---|---|---|
| Who sends the requests | You | Some real customers |
| It finds | Wrong settings, broken basics | Problems that only real use shows |
| It costs | Seconds | A few customers may be hurt |

> [!caution]
> A canary isn't really a test, as [Google's engineers say themselves][sre-canary-test]. With few customers, a rare problem may not show up in time. A small team may do well with the smoke test and a quick way back.

> [!check]
> All tests are green. In production, the bank's address is misspelled. What finds it before the customers do?
>
> - [ ] More unit tests of the payment code
> - [ ] The same tests, run a second time
> - [x] A harmless request to the bank from the released service
>
> The tests use their own settings. Only the released service uses the wrong one.

## The pyramid and its critics

The best-known picture is the [test pyramid][fowler-pyramid]: many small tests at the bottom, fewer in the middle, and very few that use the whole system. The reasons are practical. Large tests are slower, break more often, and are harder to trace to a cause.

Others draw it differently. The [honeycomb][spotify], from Spotify, puts integration tests first for small services. The [trophy][trophy] does the same for web pages.

You will also hear numbers. Google's book mentions about 80% unit, 15% integration and 5% end-to-end, and calls that [a very rough guideline][swe-scope]. We found no study that shows that any mix is right.

Behind the pictures, they mostly agree:

- Test each problem with the smallest test that can find it.
- Don't rely mainly on end-to-end tests.
- Small tests with every neighbour replaced are not enough alone.

> [!caution]
> Fowler himself says that the pyramid [rests on a condition][fowler-pyramid]. If your large tests are fast, reliable and cheap to change, you need fewer small ones. Look at your own tests, not only at the picture.

> [!check]
> A manager asks for exactly 80% unit tests. What is a fair answer?
>
> - [ ] "Yes, research proves that number."
> - [ ] "No, 60% is right."
> - [x] "It is a guideline. Let's ask which problems we would miss."
>
> The number comes from one company's experience. What the tests can find matters more than their share.

## A real case

In September 1999, NASA lost the Mars Climate Orbiter as it reached Mars. [The investigation][mco] found the root cause in two programs that worked together. One wrote its results in English units, pound-seconds. The other expected metric units, newton-seconds. Every value was wrong by a factor of 4.45, and the spacecraft came too close to the planet.

A document did say which unit to use. The report lists eight contributing causes. One is that a test of the software from end to end did not appear to have been done.

It is the same mistake as pesos and centavos.

> [!check]
> What kind of test looks for this mistake?
>
> - [x] One that feeds the real output of the first program into the second
> - [ ] More unit tests of the first program
> - [ ] A test that the second program reads newton-seconds
>
> Each program can be right about its own unit. Only the two together show the difference.

## Trade-offs and limits

- **Small tests are fast and precise.** They say nothing about the connections.
- **Large tests are realistic.** They are slower, and one failure can have many causes.
- **A real database makes tests slower.** Start it once for all of them, and not for each test.
- **An end-to-end test needs everything to work**, also the parts of other teams.

> [!check]
> An end-to-end test is red. What do you know?
>
> - [ ] Which line is wrong
> - [x] That something on that path doesn't work
> - [ ] That the last change caused it
>
> A large test sees the symptom. A smaller test helps you find the cause.

## Common mistakes

- Arguing about names instead of asking what runs.
- Testing each side of a connection, and never the connection.
- Testing SQL against a list in memory.
- Repeating every edge case in the browser.
- Treating 80, 15 and 5 as a law.
- Having no test that starts the whole system.
- Testing a refusal without the part that refuses.
- Trusting green tests about a setting that they never read.

## Summary

- A test finds problems only in the parts that it runs.
- Unit tests are for rules. Integration tests are for connections. End-to-end tests are for the most important paths.
- Test queries and constraints with the real database.
- Test refusals through the API, and check that nothing was saved.
- After a release, ask the real service one harmless question.
- Pick the smallest test that includes the parts that could disagree.
- The shapes and percentages are advice, not measurements.

## Exercises

For problems 1 to 5, name the smallest test that can find it, and the parts that must run. Questions 6 and 7 are about whole sets of tests.

1. The daily limit refuses exactly 10,000 pesos.
2. A search for unpaid charges finds nothing, because the query says `= NULL`.
3. The app sends the date as `31/12/2026`, and the API expects `2026-12-31`.
4. In production, the address of the bank is spelled wrong in a setting.
5. Two withdrawals at the same moment spend one balance.
6. A team has 300 unit tests, all with replaced neighbours, and nothing else. What could go wrong on the first day?
7. A team has 200 end-to-end tests that take three hours. What would you move, and where?
8. After a release, a check opens the home page and is green. Payments don't work. What was wrong with the check?

### Answers

1. **Unit.** Only the rule has to run.
2. **Integration.** The query and the real database must run. [Reading the right rows](/lessons/reading-the-right-rows) explains why `= NULL` finds nothing.
3. **Integration.** The code of the app that writes the date, and the code of the API that reads it.
4. **None of the tests that use their own settings.** You need a check with the real settings, for example one small request right after the release.
5. **Integration**, with the real database and two requests at once. The problem lies in the timing between them.
6. **The parts may not fit together.** Formats, SQL, constraints and settings have never run.
7. **Move the edge cases of rules to unit tests, and the queries to integration tests.** Keep a few large tests for the most important paths.
8. **It didn't touch the part that broke.** Ask for something that needs the bank, without moving money.

## References

All sources were opened on 31 December 2026.

**Research**

- Trautsch, Herbold and Grabowski: [Are unit and integration test definitions still valid for modern Java projects?][trautsch-2020], 2020. The link opens the authors' own summary
- Trautsch: [the doctoral thesis behind it][trautsch-2019], 2019, which describes the limits

**Product documentation**

- Spring Boot: [Testcontainers][spring-tc], [Data JPA tests][spring-jpa] and [Testing with a running server][spring-server]
- H2: [Compatibility modes][h2-modes]
- Testcontainers: [Replace H2 with a real database][tc-h2]

**Practice**

- Software Engineering at Google: [Test size][swe-size], [Test scope][swe-scope] and [Configuration][swe-config]
- Google's books on site reliability: [Smoke tests][sre-smoke], [Canary test][sre-canary-test], [Canarying releases][sre-canary] and [What set off the outages][sre-triggers]
- OWASP: [Broken object level authorization][owasp-bola], 2023
- Martin Fowler: [Unit Test][fowler-unit], [Integration Test][fowler-integration] and [Test Pyramid][fowler-pyramid]
- Spotify: [Testing of Microservices][spotify]
- Kent C. Dodds: [The Testing Trophy][trophy]

**Incident report**

- NASA: [Mars Climate Orbiter Mishap Investigation Board, Phase I Report][mco], November 1999

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Introduction to Testing in Java Spring Boot | Unit, Integration & E2E Testing | Testing Pyramid](https://www.youtube.com/watch?v=oqcTnrMgDCU), Talented Developer, 7 min
- [How to balance Unit, Integration, and E2E tests? (The Pyramid is NOT the answer)](https://www.youtube.com/watch?v=oSqUybBlgHQ), ivelum, 14 min
- [Testcontainers have forever changed the way I write tests](https://www.youtube.com/watch?v=sNg0bnMF_qY), Dreams of Code, 12 min, sponsored by Docker

[fowler-unit]: https://martinfowler.com/bliki/UnitTest.html
[fowler-integration]: https://martinfowler.com/bliki/IntegrationTest.html
[fowler-pyramid]: https://martinfowler.com/bliki/TestPyramid.html
[swe-size]: https://abseil.io/resources/swe-book/html/ch11.html#test_size
[swe-scope]: https://abseil.io/resources/swe-book/html/ch11.html#test_scope
[swe-config]: https://abseil.io/resources/swe-book/html/ch14.html#configuration_issues
[sre-triggers]: https://sre.google/workbook/postmortem-analysis/
[sre-smoke]: https://sre.google/sre-book/testing-reliability/#smoke-tests
[sre-canary-test]: https://sre.google/sre-book/testing-reliability/#canary-test
[sre-canary]: https://sre.google/workbook/canarying-releases/#what-is-canarying
[owasp-bola]: https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/
[spring-server]: https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html#testing.spring-boot-applications.with-running-server
[trautsch-2020]: https://dl.gi.de/items/f596d0ff-7985-4dff-82fb-00b5ac8551bd
[trautsch-2019]: https://www.swe.informatik.uni-goettingen.de/sites/default/files/publications/ediss_ftrautsch_0.pdf
[h2-modes]: https://h2database.com/html/features.html#compatibility_modes
[tc-h2]: https://testcontainers.com/guides/replace-h2-with-real-database-for-testing/
[spring-jpa]: https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html#testing.spring-boot-applications.autoconfigured-spring-data-jpa
[spring-tc]: https://docs.spring.io/spring-boot/reference/testing/testcontainers.html
[spotify]: https://engineering.atspotify.com/2018/01/testing-of-microservices
[trophy]: https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications
[mco]: https://llis.nasa.gov/llis_lib/pdf/1009464main1_0641-mr.pdf
