# Fakes and mocks

**After this lesson you can:**

- tell a stub, a fake and a mock apart
- choose between checking the result and checking the calls
- test a refusal and a timeout that the real service won't produce on demand
- say what a stand-in can't prove
- keep a stand-in close to the real thing
- write code that lets you put a stand-in in
- test messages that come twice or in the wrong order

**Before you start:** read [What a test should prove](/lessons/what-a-test-should-prove) and [Unit, integration or end-to-end?](/lessons/unit-integration-or-end-to-end).

## The essentials

A customer has no money left, and the app says "Paid". The bank refused the charge. This is the code:

```java
Status pay(String key, int pesos) throws IOException {
    bank.charge(key, pesos);
    return Status.PAID;
}
```

It never looks at the bank's answer. The test didn't notice, because the bank in the test always says yes:

```java
@Test
void paysAnOrder() throws Exception {
    BankClient bank = (key, pesos) -> Answer.APPROVED;

    assertEquals(Status.PAID, new PaymentService(bank).pay("k1", 500));
}
```

You can't use a real bank in every test. It would be slow, it would cost money, and it wouldn't refuse on demand. So you put something in its place. The general name is a **test double**, like a stunt double in a film. Three kinds are enough to start with:

| Kind | What it does | Use it to |
|---|---|---|
| **Stub** | Gives the answer that you prepared | Bring about a situation, such as a refusal |
| **Fake** | Really works, in a simple way | Run many steps, such as pay and pay again |
| **Mock** | Expects certain calls and checks them | Show that something was sent |

A second stub finds the mistake:

```java
BankClient bank = (key, pesos) -> Answer.REFUSED;

assertEquals(Status.REFUSED, new PaymentService(bank).pay("k1", 500));
```

```text
expected: <REFUSED> but was: <PAID>
```

A **timeout** needs its own test. No answer doesn't mean "refused". The bank may have charged the customer, and only the reply was lost. The right result is "unknown".

> [!key idea]
> **A double answers what its author believes.** Test the refusals and the silence too, and check that belief against the real service.

That is enough for the quick check. The rest of the lesson looks at each kind, and at how a double can mislead you.

## Stub, fake and mock

The names come from Gerard Meszaros, and [Martin Fowler made them well known][fowler-double]. Here is a **fake** bank. It has a balance, and it remembers each key:

```java
class FakeBank implements BankClient {
    private int balance;
    private final Map<String, Answer> answers = new HashMap<>();

    FakeBank(int balance) {
        this.balance = balance;
    }

    public Answer charge(String key, int pesos) {
        if (answers.containsKey(key)) {
            return answers.get(key);
        }
        Answer answer = pesos <= balance ? Answer.APPROVED : Answer.REFUSED;
        if (answer == Answer.APPROVED) {
            balance -= pesos;
        }
        answers.put(key, answer);
        return answer;
    }

    int balance() {
        return balance;
    }
}
```

With it, a test can tell a longer story:

```java
FakeBank bank = new FakeBank(800);
PaymentService payments = new PaymentService(bank);

payments.pay("k1", 500);
payments.pay("k1", 500);

assertEquals(300, bank.balance());
```

Two other names appear in books. A **dummy** is passed along and never used. A **spy** records how it was called.

> [!caution]
> Many people say "mock" for all of these, and so do some tools. In the Java library Mockito, one object can be a stub and a mock at once. Its "spy" [calls the real methods][mockito-spy] unless you say otherwise. Ask what the object does, not what it is called.

> [!check]
> An object keeps saved payments in a list and can find them again. What is it?
>
> - [ ] A stub
> - [x] A fake
> - [ ] A mock
>
> It really works, only more simply than the database. A stub would only repeat a prepared answer.

## Pass the neighbour in

All these tests write `new PaymentService(bank)`. That works only because the class lets you choose the bank.

> [!compare]
> The same class, written in two ways:
>
> - **It makes its own bank.** A test can't change that, so every test talks to the real one:
>
>   ```java
>   class PaymentService {
>       private final BankClient bank = new RealBankClient();
>   }
>   ```
>
> - **It is given a bank.** The caller decides which one:
>
>   ```java
>   class PaymentService {
>       private final BankClient bank;
>
>       PaymentService(BankClient bank) {
>           this.bank = bank;
>       }
>   }
>   ```

This is called **dependency injection**. The name is bigger than the idea: [what a class needs is passed in][swe-seams]. In production, Spring passes in the real client. In a test you use `new` and pass in a double, [without Spring][spring-di]. The code of `pay` is the same in both.

Michael Feathers calls such a place a [seam][feathers-seam]: you can change what the program does there without editing the code there.

Time is a neighbour too. A class that asks for the date can be [given a clock](/lessons/tests-that-fail-at-random).

> [!caution]
> Don't add `if (testMode)` to the payment code. Then your tests check a path that no customer ever uses.

> [!check]
> `PaymentService` makes its own `RealBankClient` inside. You want to test a refusal. What do you change?
>
> - [ ] Add a `testMode` switch that skips the bank
> - [x] Let the constructor take a `BankClient`
> - [ ] Ask the bank to refuse a real card
>
> The test can then hand over a stub that refuses, and the code that customers use stays the same.

## Check the result or check the calls

> [!compare]
> The same payment, checked in two ways:
>
> - **Every call.** It repeats the code line by line. Change the order of two harmless steps, and it turns red:
>
>   ```java
>   verify(rules).check(500);
>   verify(bank).charge("k1", 500);
>   verify(log).write("charged");
>   ```
>
> - **The result.** It says what must be true afterwards, however the code gets there:
>
>   ```java
>   assertEquals(Status.PAID, status);
>   assertEquals(300, bank.balance());
>   ```

Google's advice is to [prefer checking the result][swe-state]. A check of calls shows that a method was called, not that the system works.

Sometimes the call **is** the result: an email was sent, or the bank was asked once and not twice. Then checking calls is right:

```java
BankClient bank = mock(BankClient.class);
when(bank.charge("k1", 500)).thenReturn(Answer.APPROVED);

new PaymentService(bank).pay("k1", 500);

verify(bank, times(1)).charge("k1", 500);
```

Then check **what** was sent, and not only that something was. `verify(mail).send(any())` stays green when the receipt goes to the wrong customer. Name the values that matter, as with `"k1"` and `500` above, [and only those][swe-overspec].

> [!example]
> Checks of calls do find things. A study from 2025 planted mistakes in Java code and looked at 240 tests that use Mockito. In 138 of them, the checks of calls [noticed at least one mistake that the other checks missed][mock-assertions]. So don't ban them. Use them where the call matters to someone outside.

> [!check]
> When is it right to check a call?
>
> - [x] When the call is what matters, such as one receipt sent by email
> - [ ] For every method, to be complete
> - [ ] When the result is easy to check
>
> Nobody can see the email in a returned value. The call to the mail service is the result.

## Refusals and timeouts

This is where doubles are at their best. The real bank won't fail when you ask it to. A corrected service handles three endings:

```java
Status pay(String key, int pesos) {
    try {
        return bank.charge(key, pesos) == Answer.APPROVED
                ? Status.PAID : Status.REFUSED;
    } catch (IOException e) {
        return Status.UNKNOWN;
    }
}
```

Each ending gets a test. For the silence, the double throws what the real client would throw:

```java
when(bank.charge("k1", 500)).thenThrow(new HttpTimeoutException("no answer"));

assertEquals(Status.UNKNOWN, new PaymentService(bank).pay("k1", 500));
```

Why not `REFUSED`? After a network error you [may not know whether the request was carried out][stripe-network], as the payment company Stripe explains. It says to send it again with the same key. [Idempotency](/lessons/idempotency) teaches how.

> [!caution]
> This test shows what your code does **after** a timeout. It doesn't show that a timeout is **set**. In Java's `HttpClient`, a request without one can [wait forever][java-timeout]. To test the setting, use a small server that really is slow. Java [has a simple one built in][java-server], and tools such as [WireMock][wiremock] can delay an answer.

> [!check]
> A mock throws a timeout, and the test is green. What is still not proven?
>
> - [ ] That the payment becomes "unknown"
> - [ ] That the code catches the error
> - [x] That the real client gives up after a while
>
> The mock gives up at once because you told it to. Only a slow server shows whether the client has a limit.

## Messages that come twice or out of order

The bank doesn't only answer. Later it also calls you: "payment 81 is pending", "payment 81 is paid". Such a message is often called a **webhook**.

The payment company Stripe is open about what can happen to them. The same message [can arrive more than once][stripe-duplicates], and messages [can arrive in the wrong order][stripe-order]. A friendly fake sends each one once, in order. So send them badly on purpose:

```java
@Test
void staysPaidWhenPendingComesLate() {
    Event pending = new Event("evt_1", "pending", "81");
    Event paid = new Event("evt_2", "paid", "81");

    payments.handle(paid);
    payments.handle(pending);

    assertEquals("paid", payments.status("81"));
}
```

Code that simply believes the last message fails:

| The test sends | It checks | Result |
|---|---|---|
| paid, then pending | The status | `expected: <paid> but was: <pending>` |
| pending, paid, paid | The number of receipts | `expected: <1> but was: <2>` |

What the code should do is a rule again. Here: a paid payment never goes back to pending, and there is one receipt for each payment. [Idempotency](/lessons/idempotency) shows how to remember what you have handled.

> [!caution]
> Remembering the id of the message is not always enough. Stripe says that it sometimes sends [two messages with different ids][stripe-duplicates] for the same thing. So remember the payment and the type of the message too.

> [!check]
> Your fake bank sends "pending", then "paid", once each. All tests are green. What is not tested?
>
> - [ ] That a paid order gets a receipt
> - [x] What happens when "paid" arrives first
> - [ ] That the code can read a message
>
> The fake is always tidy. The real one doesn't promise an order.

## What not to replace

A double removes a part from the test. If you replace everything, nothing real is left.

- **Simple values**, such as an amount or a date. Use the real ones.
- **The thing that you are testing.** It sounds obvious, but it happens in large tests.
- **The connection that you want to prove.** To test a query, run the database.
- **Other people's libraries.** Mockito's own advice is [not to mock types that you don't own][mockito-own]. The library may change, and your mock will still answer in the old way.

For a library, write a small class of your own around it, such as `BankClient`. Replace that class in most tests. Then test the class itself against a small server or the bank's test system. Mockito's authors add that this is not a hard line.

A [study of four Java systems][spadini-2019] asked developers what is hard about mocks. A main answer was to keep a mock behaving like the real class.

> [!check]
> You want to know that a new SQL query works. What do you replace?
>
> - [ ] The database
> - [x] Nothing between the query and the database
> - [ ] The query
>
> The query and the database are the connection that you want to prove. Replace the bank or the mail service if they are in the way.

## Keep the double honest

The day you write a fake, it matches the real service, if you understood the service correctly. Then the real one changes, and the fake doesn't.

A **contract test** guards against that. It [asks the double and the real service the same questions][fowler-contract] and compares the answers:

| Question | Fake bank | Real bank's test system |
|---|---|---|
| A charge within the balance | Approved | Approved |
| A charge over the balance | Refused | Refused |
| The same key again | The first answer | The first answer |
| A negative amount | Approved | **Error 400** |

The last row found a difference. The fake is too friendly, so correct the fake.

> [!steps]
> 1. **List what your code relies on.** Only those answers, not the whole service.
> 2. **Write one set of tests** that can run against both.
> 3. **Run it against the fake** with every change.
> 4. **Run it against the real test system** from time to time, for example every night. The network may be down, so a failure is a reason to look and not to stop the team.

Even the bank's own test system is a stand-in. Stripe's documentation says that a refund in its test mode [succeeds at once and stays that way][stripe-refunds], with the normal test cards. A live refund can look successful and fail later.

> [!check]
> The nightly contract test is red. What does it mean?
>
> - [x] The fake and the real service may no longer agree
> - [ ] The payment code is wrong
> - [ ] The fake is too slow
>
> Your other tests use the fake, so they may be green for the wrong reason. Look at the difference first.

## A real case

On 4 June 1996, the first Ariane 5 rocket was lost about 40 seconds after the start of its flight sequence. [The inquiry][ariane] found that the navigation units had shut down. A number was too large for the space that the software gave it. The software came from Ariane 4, whose path was different.

Before the flight, there were large simulations of the whole system. In them, the navigation units were replaced by software written for the purpose. So the units that failed never took part. The board wrote that if the real units had been included, the failure could have been detected.

It didn't say that replacing parts is wrong. It said that you may do it after a careful check that other tests cover what you left out. The report names other causes too.

> [!check]
> What is the lesson for your own tests?
>
> - [ ] Never replace anything
> - [x] Know what you replaced, and test that part somewhere else
> - [ ] Simulations are useless
>
> A double is fine as long as something else tests the real part.

## Trade-offs and limits

- **Stubs are quick to write.** Each one knows only one answer.
- **Fakes make better tests.** They are code too, so they can have bugs and need tests.
- **Mocks fit calls that matter.** Too many of them tie the tests to the code.
- **The real thing is the most convincing.** It may be slow, costly or impossible to steer.

Google's order is [the real part first][swe-real], if it is fast and reliable. A fake comes next, and then stubs and mocks.

> [!check]
> Your own `FeeCalculator` takes no time and has no neighbours. A test of `PaymentService` needs it. What do you use?
>
> - [ ] A mock
> - [ ] A stub that returns 15.00
> - [x] The real one
>
> Nothing speaks against it, and the test shows that the two fit together.

## Common mistakes

- A double that only ever says yes.
- Treating a timeout as a refusal.
- Checking every call.
- Mocking the part that the test is about.
- Making the neighbour inside the class, where no test can replace it.
- A fake that sends every message once and in order.
- Checking that something was sent, and not what.
- Testing SQL with a mocked database.
- Never comparing the double with the real service.
- Forgetting that an unprepared Mockito mock answers `null`, 0 or an empty list without a warning.

## Summary

- A stub answers, a fake works, and a mock checks calls.
- Prefer to check results. Check a call when the call is what matters.
- Test yes, no and silence. Silence means "unknown".
- Pass neighbours in, so that a test can choose them.
- Send messages twice and in the wrong order on purpose.
- Don't replace the connection that you want to prove.
- A double holds a belief. A contract test checks it.

## Exercises

A team tests its order service. All tests are green. They use:

- a stub bank that always answers `APPROVED`
- a list in memory instead of the table of orders
- a mock of the mail service, with a check that `send` was called

1. The bank refuses a card in production. What could go wrong, and which test is missing?
2. The table has a `UNIQUE` rule on the order number. Can these tests show what happens when the number is used twice?
3. The mail service is called with the wrong address. Does the test notice?
4. The bank doesn't answer. Which status should the order get?
5. Which **one** of the three doubles would you replace with the real thing first, and why?
6. The bank changes its answer from `APPROVED` to `ACCEPTED`. Which tests turn red?
7. The bank reports a payment as paid, twice, with two different message ids. The code remembers only the ids. What happens?

### Answers

1. **The order could be marked as paid.** A test with a stub that answers `REFUSED` is missing.
2. **No.** The list has no such rule. That needs the real database.
3. **Not if it checks only that `send` was called.** Check the address too.
4. **Unknown**, or another name for "we have to find out". Then ask again with the same key.
5. **The list.** The database is yours, it can run on your computer, and its rules protect the orders.
6. **None of these.** The stub still gives the old answer. A contract test against the bank's test system would notice.
7. **It is handled twice**, so the customer may get two receipts. Remember the payment and the type of the message as well.

## References

All sources were opened on 31 December 2026.

**Research**

- Spadini and others: [Mock objects for testing Java systems][spadini-2019], Empirical Software Engineering, 2019
- Zhu and others: [Understanding and Characterizing Mock Assertions in Unit Tests][mock-assertions], 2025

**Product documentation**

- Mockito: [Spies][mockito-spy] and [How to write good tests][mockito-own]
- Java: [Request timeout][java-timeout] and [`HttpServer`][java-server]
- WireMock: [Simulating faults][wiremock]
- Stripe: [Network errors][stripe-network], [Testing refunds][stripe-refunds], [Duplicate events][stripe-duplicates] and [Order of events][stripe-order]
- Spring Boot: [Testing Spring applications][spring-di]

**Practice**

- Martin Fowler: [Test Double][fowler-double] and [Contract Test][fowler-contract]
- Software Engineering at Google: [Seams][swe-seams], [Checking state][swe-state], [Overspecification][swe-overspec] and [Real implementations][swe-real]
- Michael Feathers: [Working Effectively with Legacy Code][feathers-seam], an excerpt at InformIT

**Incident report**

- [Ariane 501 Inquiry Board report][ariane], July 1996. The link opens a copy at the University of Minnesota

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Mocks vs. Fakes vs. Stubs | Mocking in Java | Mock Frameworks | Geekific](https://www.youtube.com/watch?v=oFBkzrwwwW8), Geekific, 10 min, favours more mocking than this lesson
- [Testing: Mocks vs Fakes | Livefront Talks 2023](https://www.youtube.com/watch?v=NQydxWdc2D8), Livefront, 8 min
- [What is contract testing?](https://www.youtube.com/watch?v=38egQLsbgKk), Software Testing by Daniel Knott, 19 min

[fowler-double]: https://martinfowler.com/bliki/TestDouble.html
[fowler-contract]: https://martinfowler.com/bliki/ContractTest.html
[swe-state]: https://abseil.io/resources/swe-book/html/ch13.html#prefer_state_testing_over_interaction_t
[swe-real]: https://abseil.io/resources/swe-book/html/ch13.html#real_implementations
[swe-seams]: https://abseil.io/resources/swe-book/html/ch13.html#seams
[swe-overspec]: https://abseil.io/resources/swe-book/html/ch13.html#avoid_overspecification
[feathers-seam]: https://www.informit.com/articles/article.aspx?p=359417&seqNum=2
[spring-di]: https://docs.spring.io/spring-boot/reference/testing/spring-applications.html
[stripe-duplicates]: https://docs.stripe.com/webhooks#handle-duplicate-events
[stripe-order]: https://docs.stripe.com/webhooks#event-ordering
[mock-assertions]: https://arxiv.org/html/2503.19284v1
[spadini-2019]: https://link.springer.com/article/10.1007/s10664-018-9663-0
[mockito-spy]: https://javadoc.io/static/org.mockito/mockito-core/5.25.0/org.mockito/org/mockito/Mockito.html#13
[mockito-own]: https://github.com/mockito/mockito/wiki/How-to-write-good-tests#dont-mock-a-type-you-dont-own
[stripe-network]: https://docs.stripe.com/error-low-level#network-errors
[stripe-refunds]: https://docs.stripe.com/testing#refunds
[java-timeout]: https://docs.oracle.com/en/java/javase/25/docs/api/java.net.http/java/net/http/HttpRequest.Builder.html#timeout(java.time.Duration)
[java-server]: https://docs.oracle.com/en/java/javase/25/docs/api/jdk.httpserver/com/sun/net/httpserver/HttpServer.html
[wiremock]: https://wiremock.org/docs/simulating-faults/#per-stub-fixed-delays
[ariane]: https://www-users.cse.umn.edu/~arnold/disasters/ariane5rep.html
