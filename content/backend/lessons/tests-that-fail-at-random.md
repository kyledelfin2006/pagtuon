# Tests that fail at random

**After this lesson you can:**

- say what makes a test flaky
- take control of time, order and waiting in a test
- explain what a rerun hides
- find a likely cause from the way a test fails
- put a flaky test aside without forgetting it
- make two requests meet on purpose
- repeat a random failure with its seed

**Before you start:** read [Unit, integration or end-to-end?](/lessons/unit-integration-or-end-to-end) and [Fakes and mocks](/lessons/fakes-and-mocks).

## The essentials

The build is red. Someone says: "Oh, that one. It does that. Run it again." The second run is green, and the release goes out. The next morning, some customers have been charged twice.

The test was called `chargesOnceWhenTwoRequestsArrive`. It failed about once in 20 runs, because the bug happened about once in 20 runs. **It was right.**

A **flaky test** passes and fails with the same code. The reason is always something that changes between runs and that the test doesn't control:

| Cause | Example |
|---|---|
| **Time** | The test runs at midnight |
| **Order and shared data** | Another test left a payment in the table |
| **Waiting** | The test looks before the work is done |
| **Other services** | The bank's test system is down |
| **The code itself** | Two requests really do get in each other's way |

The last row is why you can't just ignore it. The fault may be in the test, or in the product.

Running it again tells you that it can pass. It doesn't tell you why it failed. So find the thing that changes, and take control of it: set the clock, give each test its own data, and wait for the result instead of a fixed time.

If you can't fix it today, put it aside **with an owner and a deadline**. A red build that everyone ignores protects nobody.

> [!key idea]
> **"Flaky" describes a test. It doesn't explain it.** Until you know the cause, the test may be the only one that sees the bug.

That is enough for the quick check. The rest of the lesson looks at each cause, at what a rerun hides, and at how to put a test aside.

## Where the randomness comes from

Researchers have counted the causes, and their numbers differ a lot:

| How they looked | Waiting | Test order |
|---|---|---|
| [Fixes in 51 Apache projects, 2014][flaky-2014] | 45% | 12% |
| [Tests that Mozilla developers had fixed, 2019][flaky-2019] | 22% | 11% |
| [Running Java tests in a shuffled order, 2019][idflakies] | Not measured | 50.5% |

They don't contradict each other. The third study shuffled the tests, so it found problems with order. **You find what you look for.** If your tests always run in the same order, you won't see that one of them needs it.

In the first study, 24% of the fixes also changed the code of the product, and nearly all of those corrected a real bug. So a flaky test does point at the product now and then.

> [!check]
> A test has always passed in your fixed order. Does it depend on the order?
>
> - [x] You can't tell until you change the order
> - [ ] No, because it always passes
> - [ ] Yes, all tests do
>
> A dependency on the order stays hidden as long as the order stays the same.

## Time

This class adds up what a customer has paid today:

```java
class DailyTotal {
    private final Map<LocalDate, Integer> totals = new HashMap<>();

    void add(int pesos) {
        totals.merge(LocalDate.now(), pesos, Integer::sum);
    }

    int today() {
        return totals.getOrDefault(LocalDate.now(), 0);
    }
}
```

A test adds 500 and expects 500. If midnight falls between the two calls, the answer is 0. It also reads the computer's time zone. At 00:00 in Manila it is still the day before in London.

The cure is to pass the clock in. Java's documentation calls that [the best practice][java-clock]:

```java
DailyTotal(Clock clock) {
    this.clock = clock;
}

void add(int pesos) {
    totals.merge(LocalDate.now(clock), pesos, Integer::sum);
}
```

Now the test decides what time it is:

```java
Clock lateEvening = Clock.fixed(
        Instant.parse("2026-03-09T15:59:59Z"), ZoneId.of("Asia/Manila"));

DailyTotal total = new DailyTotal(lateEvening);
total.add(500);

assertEquals(500, total.today());
```

That is one second before midnight in Manila, on every run. With `16:00:00Z` it is the next day. So the clock does more than stop the flakiness. It lets you test the edge on purpose.

> [!check]
> A test fails only on the first day of a month. What is the best cure?
>
> - [ ] Don't run it on that day
> - [ ] Run it again until it passes
> - [x] Pass in a clock, and test the first day on purpose
>
> The date may show a real mistake. With a clock you can look at that day whenever you want.

## Order and shared data

Two tests share one list:

```java
static final List<Integer> payments = new ArrayList<>();

@Test
void savesAPayment() {
    payments.add(500);
    assertEquals(1, payments.size());
}

@Test
void startsEmpty() {
    assertEquals(0, payments.size());
}
```

If `startsEmpty` runs first, both pass. If it runs second, it fails, although nothing is wrong with it:

```text
expected: <0> but was: <1>
```

The red test is not the guilty one. The other one left something behind.

JUnit's usual order is [always the same, but not obvious][junit-order]. So this problem doesn't appear on each run. It appears when someone adds a test, gives one a new name, or runs one alone.

> [!compare]
> How to keep tests apart:
>
> - **Clean up afterwards.** If a test stops halfway, the cleaning may not happen, and the next test pays for it:
>
>   ```java
>   @AfterEach
>   void cleanUp() {
>       payments.clear();
>   }
>   ```
>
> - **Start with your own data.** Each test makes what it needs, and doesn't care what others left:
>
>   ```java
>   @BeforeEach
>   void setUp() {
>       payments = new ArrayList<>();
>   }
>   ```

With a database, use a new customer for each test, for example with a random email. Don't count all rows in a table. Count the rows of your customer.

> [!check]
> A test passes alone and fails when all tests run. What do you suspect first?
>
> - [ ] A slow computer
> - [x] Data that another test left behind
> - [ ] A mistake in JUnit
>
> The only difference is the company it keeps. Look for shared tables, files and `static` fields.

> [!caution]
> Tests that run [at the same time][junit-parallel] share even more. JUnit runs them one after another unless you switch that on. Give each test its own data first.

## Shuffle, and write down the seed

You can look for hidden dependencies instead of waiting for them. JUnit can [shuffle the tests of a class][junit-order]:

```java
@TestMethodOrder(MethodOrderer.Random.class)
class PaymentListTest {
```

The order comes from a number, the **seed**. The same seed gives the same order again. We ran the two tests above:

| Seed | Runs first | Result |
|---|---|---|
| 1 | `startsEmpty` | Green |
| -5 | `savesAPayment` | `expected: <0> but was: <1>` |

Seeds 2 and 3 were green as well. One shuffled run proves little, so shuffle on every run. When it is red, [set that seed][junit-seed] and look at the failure as often as you like.

The same works for random **values**. The rule here is a fee of 3%, but at least 1 peso, and the code forgets the minimum:

```java
long seed = System.nanoTime();
int pesos = new Random(seed).nextInt(1, 100);

assertTrue(fee(pesos) >= 1, "seed " + seed + ", pesos " + pesos);
```

```text
seed 1, pesos 16 ==> expected: <true> but was: <false>
```

(We set the seed to 1 for this message.) It holds all that you need. Fix the code, then keep 16 pesos as an ordinary test, or better the edge.

> [!caution]
> Without the seed in the message, nobody can repeat the failure. Then a real mistake gets the name "flaky". JUnit writes its own seed only [to a detailed level of the log][junit-seed], so make sure that you can see it.

> [!check]
> A test with random amounts was red last night. The message shows the seed. What do you do?
>
> - [ ] Run it again and hope that it fails
> - [x] Run it with the same seed
> - [ ] Take the random values out
>
> The same seed gives the same amounts, so you see the same failure.

## Waiting

Some work goes on in the background. A payment is accepted, and the receipt is written a moment later. When should the test look?

> [!compare]
> Two ways to wait for a receipt:
>
> - **A fixed time.** On a slow day 200 milliseconds are too few, and the test fails. On all other days it wastes time:
>
>   ```java
>   Thread.sleep(200);
>   assertEquals(1, receipts.size());
>   ```
>
> - **A condition.** It goes on as soon as the receipt is there, and gives up after 5 seconds:
>
>   ```java
>   await().atMost(5, SECONDS)
>          .until(() -> receipts.size() == 1);
>   ```

`await` comes from a library called [Awaitility][awaitility]. The limit can be generous, because the test waits that long only when something is wrong.

> [!caution]
> Be careful when you want to show that something does **not** happen. "Wait until there is one charge" passes at once, and the second charge comes a moment later. Watch [for a while that the number stays at one][awaitility-hold].

**Other services** are a kind of waiting too. The network is slow, or the bank's test system is down. Use [a double](/lessons/fakes-and-mocks) in most tests, and call the real service in a separate run.

> [!check]
> A test sleeps for 2 seconds and still fails now and then. What is better?
>
> - [ ] Sleep for 10 seconds
> - [ ] Remove the wait
> - [x] Wait for the condition, with a limit
>
> A longer sleep makes every run slower, and it can still be too short one day.

## Two requests at once, on purpose

Back to the double charge. The code looks first and saves later:

```java
void pay(String key, int pesos) {
    if (!done.contains(key)) {
        bank.charge(pesos);
        done.add(key);
    }
}
```

If a second request arrives between the first line and the last, both charge. A test that starts two requests and hopes will rarely hit that gap. In our trial it did so in 31 of 500 runs. The other 469 were green, with the bug in the code.

So don't hope. Pass in a bank that makes the two requests [wait for each other][java-barrier]:

```java
class MeetingBank extends Bank {
    private final CyclicBarrier both = new CyclicBarrier(2);

    @Override
    void charge(int pesos) {
        try {
            both.await(1, SECONDS);
        } catch (Exception e) {
            // Nobody else came. After the fix, that is right.
        }
        super.charge(pesos);
    }
}
```

The test sends both, waits for both, and counts:

```java
try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
    Future<?> first = pool.submit(() -> payments.pay("k1", 500));
    Future<?> second = pool.submit(() -> payments.pay("k1", 500));
    first.get(5, SECONDS);
    second.get(5, SECONDS);
}
assertEquals(1, bank.charges());
```

```text
expected: <1> but was: <2>
```

Now it failed in 30 of 30 runs. The flaky test has become a reliable one. Two requests are usually enough: in [a study of 105 such bugs][races-2008] in four large programs, 96% needed no more than two threads.

> [!caution]
> Call `get()` for each request. An error inside a thread [reaches you only there][java-future]. Without it, even `assertEquals(1, 2)` in a thread leaves the test green. And count with something that is safe for two threads, such as an `AtomicInteger`.

**What it can't prove.** This forces one meeting, at one place. Other gaps may exist. It also runs in one program, and production may have two servers. A list in memory can't protect those. Let the database enforce the rule, and [test it there](/lessons/unit-integration-or-end-to-end).

> [!check]
> A test sends two requests at once. It is green 100 times. What do you know?
>
> - [ ] The code is safe
> - [x] They didn't meet in a dangerous gap, or there is none
> - [ ] The test is useless
>
> A red run proves a bug. Green runs only make it less likely, so make the requests meet.

## What a rerun hides

Many build tools can run a failed test again by themselves. This is [what Maven shows][maven-rerun] when a test fails first and then passes:

```text
[WARNING] Flakes:
[WARNING] ex.FlakyTest.chargesOnce
[ERROR]   Run 1: FlakyTest.chargesOnce:3 expected: <1> but was: <2>
[INFO]   Run 2: PASS
[WARNING] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0, Flakes: 1
[INFO] BUILD SUCCESS
```

`BUILD SUCCESS`. The double charge is there, in the third line, and nobody reads a green build.

Think of the test that fails once in 20 runs. With two reruns, the build turns red only if it fails three times in a row. That is 1 in 8,000. The bug is as common as before, and you have almost stopped seeing it.

Google wrote in 2016 that about 1.5% of its test runs were flaky, and that some developers [dismissed failures as flaky that turned out to be real][google-2016]. In a study of the Chromium browser, more than a third of the faults were [shown by tests that were flaky at other times][chromium-2023].

A rerun is useful as a **question**, though. GitHub [runs a failed test again in three ways][github-flaky], and the answer points at the cause:

| It passes when run again | Likely cause |
|---|---|
| In the same place, at once | Chance, or two things racing |
| In the same place, with the clock moved forward | Time |
| Only on another machine | Order, or data left behind |

> [!check]
> A payment test failed once and passed on the rerun. What do you know?
>
> - [ ] The code is fine
> - [x] Something changes between runs, and you don't know what
> - [ ] The test is wrong
>
> It may be the test or the product. For a payment, assume the product until you know better.

## Put it aside, but not away

A flaky test does harm while it stays: people learn to ignore red. If you can't fix it today, move it out of the main run. This is called **quarantine**. Martin Fowler advises to [limit the number of such tests, or the time][fowler-quarantine] that they may stay.

> [!steps]
> 1. **Write down what you saw.** The message, the time and the test that ran before it.
> 2. **Name one owner.** A person, not "the team".
> 3. **Set a date.** GitLab [allows a week][gitlab-quarantine], which can be extended once. After that, the test is deleted or replaced by a smaller one.
> 4. **Say what is not protected now.** If it is a payment rule, check it in another way until the test is back.
>
>    ```java
>    @Disabled("Ticket 412, Ana, until 15 January: "
>            + "sometimes 2 charges. Check by hand before a release.")
>    ```
>
> 5. **Bring it back** when the cause is found and fixed. A row of green runs is not a cause.

How many green runs are convincing? JUnit can [repeat a test for you][junit-repeated]. But a test that fails once in 100 runs still passes 100 times in a row in about 37 of 100 tries. Many runs can show that a test is flaky. They can't show that it isn't.

> [!check]
> Which note belongs on a test in quarantine?
>
> - [x] "Ticket 412, Ana, until 15 January"
> - [ ] "Flaky"
> - [ ] "Disabled for now"
>
> The other two have no owner and no end. Such tests stay switched off for years.

## A real case

In 1990 the Hubble Space Telescope reached space, and its pictures were blurred. The main mirror had the wrong shape. [NASA's investigation][hubble] looked at how it was made. One instrument had been used to shape the mirror and to check it, and that instrument was set up wrongly.

Two other tests had shown the error on the ground. Their results were set aside, because people believed that those tests were at fault.

There is a difference to our story. The two tests were not flaky. They showed the same error each time. What is alike is the decision: a warning was explained away, and nobody found out the reason.

> [!check]
> What should happen when two checks disagree?
>
> - [ ] Believe the more expensive one
> - [ ] Believe the one that says that all is well
> - [x] Find out why they disagree
>
> One of them is wrong, and guessing which is how the mirror got into space.

## Trade-offs and limits

- **Some flakiness will always be there** in large tests. Fewer large tests mean less of it.
- **Automatic reruns keep a team moving.** If you use them, count the reruns and look at the list every week. "3 of 200 runs, last week 1 of 200" says more than "flaky".
- **Quarantine protects trust, not the product.** The test guards nothing while it is out.
- **Deleting a test is honest** if nobody will fix it. A disabled test looks like protection.

> [!check]
> Your team wants automatic reruns. What do you ask for?
>
> - [ ] More reruns
> - [x] A list of the tests that needed one
> - [ ] Reruns only at night
>
> With the list, the information isn't lost. Without it, a real bug looks like a green build.

## Common mistakes

- Running it again until it is green, and moving on.
- Calling a test flaky before anyone has looked.
- Curing it with a longer `sleep`.
- Blaming the red test when another one left the data.
- Using today's date in a test.
- Disabling a test without an owner and a date.
- Taking 20 green runs as proof.
- Using random values without showing them in the message.
- Checking inside a thread, and never asking for the result.

## Summary

- A flaky test passes and fails with the same code.
- Look for what changes: time, order, waiting, other services, or the product itself.
- Pass in the clock, use your own data, and wait for a condition.
- Shuffle the tests, and keep the seed.
- Make two requests meet instead of hoping that they do.
- A rerun hides the failure. Used as a question, it helps to find the cause.
- Quarantine needs an owner and a deadline.
- The red test may be right.

## Exercises

Four tests are red now and then. Each was run again in three ways:

| Test | Same place, at once | With the clock moved forward | On another machine |
|---|---|---|---|
| A | Fails | Passes | Passes |
| B | Passes | Passes | Passes |
| C | Fails | Fails | Passes |
| D | Fails | Fails | Fails |

1. What is the likely cause for A, B and C?
2. Is D flaky?
3. Test B is `chargesOnceWhenTwoRequestsArrive`. What do you do first?
4. A colleague cures a test by changing `sleep(200)` to `sleep(2000)`. What is wrong with that?
5. A test fails once in 10 runs. The build tool runs it up to three times in all. How often does the build turn red because of it?
6. Write a note for test C, which you can't fix this week.
7. Would shuffling the tests help you to find the cause of B?

### Answers

1. **A: time. B: chance, or two things racing. C: order, or data left behind** on the first machine.
2. **No.** It fails every time. That is an ordinary failure, so look at the last change.
3. **Look for a real race in the product**, because the test is about two requests at once. Don't put it aside before you have looked.
4. **Every run is now slower**, and 2 seconds can be too few as well. Wait for the condition.
5. **1 in 1,000**, if the runs don't influence each other: 0.1 × 0.1 × 0.1.
6. **For example:** "Ticket 430, Ben, until 12 January: finds rows of another test. The report total is checked by hand before a release." It has a ticket, an owner, a date, what was seen and what replaces it.
7. **Not by itself.** A seed repeats the order and the values, but not how two requests meet. For that, make them wait for each other.

## References

All sources were opened on 31 December 2026.

**Research**

- Luo and others: [An Empirical Analysis of Flaky Tests][flaky-2014], 2014
- Eck and others: [Understanding Flaky Tests: The Developer's Perspective][flaky-2019], 2019
- Lam and others: [iDFlakies][idflakies], 2019
- Haben and others: [a study of flaky tests in Chromium][chromium-2023], 2023. It was not yet reviewed by other researchers
- Lu and others: [Learning from Mistakes: A Comprehensive Study on Real World Concurrency Bug Characteristics][races-2008], 2008

**Product documentation**

- Java: [`Clock`][java-clock], [`CyclicBarrier`][java-barrier] and [`Future`][java-future]
- JUnit: [Test execution order][junit-order], [Setting the seed][junit-seed], [Parallel execution][junit-parallel] and [Repeated tests][junit-repeated]
- Awaitility: [Basics][awaitility] and [A value that is maintained][awaitility-hold]
- Maven: [Rerun failing tests][maven-rerun]

**Practice**

- Google: [Flaky Tests at Google and How We Mitigate Them][google-2016], 2016
- GitHub: [Reducing flaky builds by 18x][github-flaky], 2020
- Martin Fowler: [Eradicating Non-Determinism in Tests][fowler-quarantine]
- GitLab: [Test quarantine process][gitlab-quarantine]

**Incident report**

- NASA: [The Hubble Space Telescope Optical Systems Failure Report][hubble], November 1990. The link opens a copy at the Space Grant project

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [3 Steps to Fix Flaky Tests](https://www.youtube.com/watch?v=Mhe-quHWe60), Semaphore, 8 min
- [Test quarantine or how to manage flaky tests — Ivan Varivoda, Wrike](https://www.youtube.com/watch?v=kubqCb_7cxc), Wrike & Wrikers Community, 18 min
- [GTAC 2015: Your Tests Aren't Flaky](https://www.youtube.com/watch?v=hmk1h40shaE), Google TechTalks, 31 min

[flaky-2014]: https://huang.isis.vanderbilt.edu/cs8395/paper/flakytest.pdf
[flaky-2019]: https://arxiv.org/pdf/1907.01466
[idflakies]: https://par.nsf.gov/servlets/purl/10101224
[chromium-2023]: https://arxiv.org/pdf/2302.10594
[java-clock]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Clock.html
[junit-order]: https://docs.junit.org/current/writing-tests/test-execution-order.html#methods
[junit-repeated]: https://docs.junit.org/current/writing-tests/repeated-tests.html
[junit-seed]: https://docs.junit.org/6.1.3/api/org.junit.jupiter.api/org/junit/jupiter/api/MethodOrderer.Random.html#custom-seed-heading
[junit-parallel]: https://docs.junit.org/current/writing-tests/parallel-execution.html
[java-barrier]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CyclicBarrier.html
[java-future]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Future.html
[races-2008]: https://people.cs.uchicago.edu/~shanlu/preprint/asplos122-lu.pdf
[awaitility]: https://www.awaitility.org/docs/usage/basics/#simple
[awaitility-hold]: https://www.awaitility.org/docs/usage/timeouts/#assert-that-a-value-is-maintained
[maven-rerun]: https://maven.apache.org/surefire/maven-surefire-plugin/examples/rerun-failing-tests.html
[google-2016]: https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html
[github-flaky]: https://github.blog/engineering/engineering-principles/reducing-flaky-builds-by-18x/
[fowler-quarantine]: https://martinfowler.com/articles/nonDeterminism.html#Quarantine
[gitlab-quarantine]: https://handbook.gitlab.com/handbook/engineering/testing/quarantine-process/
[hubble]: https://spacese.spacegrant.org/Failure%20Reports/HST_Failure_report.pdf
