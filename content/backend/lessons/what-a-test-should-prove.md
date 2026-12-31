# What a test should prove

**After this lesson you can:**

- name the three parts of a test
- say where an expected value must come from
- spot a test that can never fail
- explain what a coverage number does not tell you
- check a test by breaking the code on purpose
- test that something is refused, and that nothing changed
- start with old code that has no tests

**Before you start:** you should be able to read simple Java. The examples use JUnit, but the ideas work in any language.

## The essentials

Support writes to you: "Customers who send 1,000 pesos pay a fee of 10. It should be 15." You look at the build. Every test is green.

The rule is written down: **the fee is 1.5% of the amount, but at least 10 pesos.** This is the code:

```java
BigDecimal feeFor(BigDecimal amount) {
    return amount.multiply(RATE).setScale(2, RoundingMode.HALF_UP).min(MINIMUM);
}
```

`min` returns the smaller of two numbers. It should be `max`. And this is the test that was meant to catch it:

```java
@Test
void calculatesTheFee() {
    calculator.feeFor(new BigDecimal("1000.00"));
}
```

It runs the code and never looks at the answer. A test needs three parts, often called [arrange, act and assert][swe-structure]:

```java
@Test
void chargesOneAndAHalfPercent() {
    BigDecimal amount = new BigDecimal("1000.00");    // arrange: set up

    BigDecimal fee = calculator.feeFor(amount);       // act: do one thing

    assertEquals(new BigDecimal("15.00"), fee);       // assert: check the result
}
```

```text
expected: <15.00> but was: <10.00>
```

The 15.00 comes from the written rule: 1.5% of 1,000. It does not come from the code.

- **Work out the expected value from the rule**, not from what the program prints.
- **See the test fail once.** A test that has never failed may not be able to.
- **Coverage counts the lines that ran.** It doesn't say that anyone checked the result.

> [!key idea]
> **A test proves something only if it would fail when the feature is broken.**

That is enough for the quick check. The rest of the lesson looks at each part, and at ways to test the tests.

## One test, one behaviour

A test is a small story: in this situation, when this happens, the result is that. Write [one for each behaviour, not one for each method][swe-behaviors]. The fee has two behaviours, so it needs a second test:

```java
@Test
void chargesAtLeastTenPesos() {
    assertEquals(new BigDecimal("10.00"), calculator.feeFor(new BigDecimal("200.00")));
}
```

1.5% of 200 is 3 pesos, so the minimum applies.

The name matters too, because it is [often the first thing that you see][swe-names] when a test fails:

| Name | What a red line tells you |
|---|---|
| `test1` | Nothing |
| `testFeeFor` | Something about fees |
| `chargesAtLeastTenPesos` | The rule that broke |

Keep one action in each test. When a test does five things and checks each one, the first failure hides the rest.

> [!check]
> Which name helps most when the test turns red at night?
>
> - [ ] `testCalculator2`
> - [ ] `feeForWorks`
> - [x] `refusesANegativeAmount`
>
> It names the behaviour that broke, so you know the problem before you open the code.

## Where the expected value comes from

Something other than the code must say what is right. Researchers call that an [oracle][oracle-survey]. For a business rule it is usually the written rule, or a person who knows it.

> [!compare]
> Two ways to get the expected value:
>
> - **From the code.** Someone ran the program, saw 10.00 and pasted it in. The test is green, and it now protects the mistake:
>
>   ```java
>   assertEquals(new BigDecimal("10.00"),
>       calculator.feeFor(new BigDecimal("1000.00")));
>   ```
>
> - **From the rule.** 1.5% of 1,000 is 15, worked out by hand. The test is red, and it shows the mistake:
>
>   ```java
>   assertEquals(new BigDecimal("15.00"),
>       calculator.feeFor(new BigDecimal("1000.00")));
>   ```

There is a hidden version of the same problem. This test repeats the formula of the code:

```java
BigDecimal expected = amount.multiply(new BigDecimal("0.015"))
        .setScale(2, RoundingMode.HALF_UP).min(new BigDecimal("10.00"));
assertEquals(expected, calculator.feeFor(amount));
```

It has the same `min`, so it makes the same mistake and passes. Google's advice is to [keep logic out of tests][swe-logic]: write the plain value.

> [!caution]
> Sometimes nobody has written the rule down. Then ask. A guess in a test looks exactly like a rule to the next reader.

> [!check]
> You don't know the right fee for 640 pesos. What do you do?
>
> - [x] Work it out from the written rule
> - [ ] Run the code and copy the result
> - [ ] Call the same formula in the test
>
> The other two compare the code with itself, so they can't find a mistake in it. The rule gives 9.60, so the fee is the minimum of 10.

## See it fail

A green test has two explanations: the code is right, or the test can't notice. Only a failure tells them apart.

> [!steps]
> 1. **Predict.** Say how the test will fail before you run it: "It will expect 15.00 and get 10.00."
> 2. **Run it** against the broken code, or before the feature exists.
> 3. **Compare.** The message should be the one that you predicted.
>
>    ```text
>    expected: <15.00> but was: <10.00>
>    ```
>
> 4. **Fix the code**, and run it again.

If the test passes at once, or fails in another way, it [may not test what you thought][shore-tdd]. A missing file or a wrong password also makes a test red, and says nothing about fees.

If the code already works, break it for a moment. Change `max` to `min`, see red, and change it back.

> [!check]
> Your new test for a missing feature is green at the first run. What does that tell you?
>
> - [ ] The feature already works, so you can stop
> - [x] The test may not check the feature
> - [ ] The test framework is broken
>
> The feature might exist already, but you have to find out. So far, nothing shows that the test can fail.

## Check the result, not the route

Test what a caller can see: a returned value, a saved row, an answer from the API. Google's engineers call [testing through the public interface][swe-public] the most important way to keep tests from breaking for no reason.

Say that the fee code is rewritten to read its rate from a table. The rule is the same.

| The test checks | After the rewrite |
|---|---|
| The fee for 1,000 pesos is 15.00 | Still green |
| A private method called `applyRate` ran once | Red, although every fee is right |

The second kind punishes harmless changes. People then stop trusting the red, or stop improving the code.

What counts as public is [a judgment][swe-public]. For a class it is the methods that others call. For an API it is the request and the response. Ask who would notice.

> [!check]
> You tidy up the code. No behaviour changes, and nine tests turn red. What is the likely reason?
>
> - [ ] The tidy-up has nine bugs
> - [ ] The tests are too slow
> - [x] The tests check how the code works inside
>
> A test of the result stays green when the result stays the same. Look before you decide, because one of the nine may be right.

## When the answer is no

Many rules say what must **not** happen. A customer with 500 pesos can't pay 800:

```java
void pay(int pesos) {
    balance -= pesos;
    if (balance < 0) {
        throw new BalanceTooLow("You have too little money");
    }
}
```

The payment is refused, and the money is gone anyway. The code takes it before it checks. JUnit's [`assertThrows`][junit-throws] expects an error, and this test is green:

```java
@Test
void refusesAPaymentAboveTheBalance() {
    Wallet wallet = new Wallet(500);

    assertThrows(BalanceTooLow.class, () -> wallet.pay(800));
}
```

A refusal has two halves: the right error, and **nothing has changed**. Add the second half at the end of the test:

```java
assertEquals(500, wallet.balance());
```

```text
expected: <500> but was: <-300>
```

Depending on the feature, also check that no payment was saved, nothing was sent to the bank, and no email went out.

> [!caution]
> Name the error that the rule promises. `assertThrows(RuntimeException.class, ...)` also accepts a `NullPointerException`, because [subclasses count too][junit-throws]. Then the test is green because of a different mistake.

Refusals are easy to forget. In a study from 2021, [24 of 54 students][students-2021] tested only the case where all goes well. They worked on small, unfamiliar programs, so other groups may differ.

> [!check]
> A test shows that a payment above the balance throws the right error. What don't you know yet?
>
> - [ ] Whether the payment was refused
> - [x] Whether the balance stayed the same
> - [ ] Whether anything was thrown at all
>
> The error is what the caller hears. The money may have moved before it.

## Old code without a rule

You have to tidy up a method that hides phone numbers on receipts. It has no tests, and nobody remembers the rule. So you can't work out the expected value.

Then copying the output is right, for once. You don't ask "is this correct?". You ask "did I change anything?". Michael Feathers calls this a [characterization test][feathers].

> [!steps]
> 1. **Write a test with a value that can't be right.**
>
>    ```java
>    assertEquals("?", receipts.mask("09171234567"));
>    ```
>
> 2. **Run it**, and read what the code does today.
>
>    ```text
>    expected: <?> but was: <*******4567>
>    ```
>
> 3. **Put that value in**, and say in the name what it is: `currentlyShowsTheLastFourDigits`.
> 4. **Tidy up the code.** If the test turns red, you changed something that customers can see.

| What differs | Test of a rule | Test of today's behaviour |
|---|---|---|
| The expected value comes from | The rule | One run of the old code |
| Red means | The rule is broken | Something changed. Was that intended? |
| Green means | This case follows the rule | Nothing changed in this case |

If the output looks strange, don't correct it on the way. Someone may rely on it. Ask, and once you know the rule, write a test of the rule.

> [!check]
> You must tidy up old code. It has no tests, and nobody knows the rule. What comes first?
>
> - [x] Tests that record what it does now
> - [ ] Tests with the values that you think are right
> - [ ] The tidy-up, because there are no tests to break
>
> You want to notice a change that you didn't intend. Whether today's result is right is another question.

## What coverage can't tell you

**Coverage** is the share of the code that ran during the tests. The test in the essentials that checks nothing gives `feeFor` 100%.

| Coverage | What it means |
|---|---|
| Low | Nobody looked here |
| High | The code ran. Perhaps somebody checked |

So use it to [find code that no test touches][fowler-coverage], not as a grade. A team that must reach a number can reach it with tests that check nothing.

> [!example]
> Studies disagree about how closely coverage and found bugs go together. One from 2014 made 31,000 sets of tests for five Java systems. It found [only a low to moderate link][coverage-2014] between sets of the same size. In 2020 other researchers, and one of the same authors, [argued that this way of comparing is flawed][coverage-2020]. In their data, choosing tests by coverage did beat choosing them at random. Both agree on using coverage to find gaps.

Checks matter as well as lines. In a study of five Java projects, sets with [more assertions found more planted faults][assertions-2015]. That is a link, not a reason to add assertions that mean nothing.

> [!check]
> The payment package has 95% coverage. What do you know?
>
> - [x] Almost all of its lines ran during the tests
> - [ ] 95% of its bugs were found
> - [ ] Its results are checked
>
> Running and checking are different things. Open a few tests and look at what they assert.

## Change the code and see who notices

You can test your tests. Make one small mistake in the code, and see if any test turns red. If none does, a check is missing.

| Change to the fee code | Fee for 1,000 | Fee for 200 | Noticed by |
|---|---|---|---|
| None: `max` | 15.00 | 10.00 | |
| `max` becomes `min` | 10.00 | 3.00 | Both tests |
| The minimum is removed | 15.00 | 3.00 | Only `chargesAtLeastTenPesos` |
| The rate becomes 2% | 20.00 | 10.00 | Only `chargesOneAndAHalfPercent` |

Neither test is enough alone. Each one guards a different part of the rule.

Tools can do this for you. It is called [mutation testing][pitest]: the tool plants the mistakes, runs the tests and lists the ones that nobody noticed. In a study of 357 real faults, finding planted mistakes [went together with finding real ones][mutants-2014], but 17% of the real faults had no matching planted one.

> [!check]
> Someone removes the minimum fee, and all tests stay green. What is missing?
>
> - [ ] Another test with 1,000 pesos
> - [x] A test with an amount small enough for the minimum
> - [ ] A higher coverage target
>
> At 1,000 pesos the minimum never applies. Only a small amount can show that it is gone.

## A real case

On 19 July 2024, an update from the security company CrowdStrike crashed Windows computers around the world. [Its own report][crowdstrike] lists several causes that came together. One is about tests.

A template promised 21 input values, and the program supplied 20. The automated tests had 12 cases, and every one used a wildcard for value 21, which means "accept anything". So nothing ever looked at the missing value. Then an update did look at it, the program read past the end of its data, and Windows crashed.

The tests ran, and they passed. Their data could not show the fault. The company added tests that use a real condition for each value.

> [!check]
> Why did the 12 test cases not show the fault?
>
> - [ ] They were never run
> - [ ] They were too slow
> - [x] None of them looked at the value that was missing
>
> A test can only find a problem that its data can reach. The report names other causes too, so one test would not explain everything.

## Trade-offs and limits

- **Tests show that a bug is there.** They [can't prove that there is none][istqb].
- **A test without a check is not quite worthless.** It still [notices a crash][fowler-assertion-free]. Say so in its name, if that is all you want.
- **Every test costs time to read and to change.** Two sharp ones beat ten vague ones.
- **The rule itself can be wrong.** A test only shows that the code follows it.

> [!check]
> All tests pass. Which sentence is true?
>
> - [x] The tests found no bug
> - [ ] There is no bug
> - [ ] The rule is right
>
> A test looks at the cases that somebody chose. Others may still fail.

## Common mistakes

- Running the code without checking the result.
- Pasting the program's output in as the expected value.
- Repeating the formula of the code in the test.
- Never seeing the test fail.
- Checking private steps instead of the result.
- Treating a coverage number as a grade.
- Checking only that a result is not `null`.
- Checking that an error came, and not whether anything changed.
- Naming a copied value as if it were a rule.
- Forgetting the last part in AssertJ. `assertThat(fee.equals(expected));` [checks nothing][assertj-forgotten]. Write `assertThat(fee).isEqualTo(expected);`.

## Summary

- A test sets something up, does one thing and checks the result.
- The expected value comes from the rule.
- A test that has never failed has proved nothing yet.
- Check what a caller can see.
- After a refusal, check that nothing has changed.
- Without a rule, first record what the code does today.
- Low coverage shows a gap. High coverage doesn't show quality.
- Break the code on purpose to find the checks that are missing.

## Exercises

The rule is the same: 1.5% of the amount, at least 10 pesos. The code still has the wrong `min`, so it answers 10.00 for 1,000 pesos and 3.00 for 200.

```java
@Test void a() { calculator.feeFor(new BigDecimal("1000.00")); }

@Test void b() { assertNotNull(calculator.feeFor(new BigDecimal("1000.00"))); }

@Test void c() {
    assertThat(calculator.feeFor(new BigDecimal("1000.00")).equals(new BigDecimal("15.00")));
}

@Test void d() {
    assertEquals(new BigDecimal("10.00"), calculator.feeFor(new BigDecimal("1000.00")));
}

@Test void e() {
    assertEquals(new BigDecimal("10.00"), calculator.feeFor(new BigDecimal("200.00")));
}
```

1. Which of the five tests are red?
2. Test c looks as if it checks for 15.00. Why is it green?
3. Someone corrects the code to `max`. Which test turns red now, and is it right?
4. Give test e a better name.
5. What is the coverage of `feeFor` with test a alone?
6. The company raises the rate to 2%. You change the code, and no test turns red. What do you do?
7. A new rule refuses amounts of 0 or less. A test shows that the right error is thrown. What else would you check, if the service also saves each payment?

### Answers

1. **Only e.** It expects 10.00 and gets 3.00.
2. **`assertThat` only wraps the value.** Nothing after it asks a question, so nothing is checked.
3. **Test d.** It is wrong, because its value was copied from the broken code. Correct the test to 15.00.
4. **`chargesAtLeastTenPesos`**, or any name that states the rule.
5. **100%.** The method is one line, and it ran.
6. **Add a test whose value depends on the rate**, such as 20.00 for 1,000 pesos. See it fail with the old rate first.
7. **That no payment was saved.** The error alone doesn't show it.

## References

All sources were opened on 31 December 2026.

**Research**

- Barr and others: [The Oracle Problem in Software Testing][oracle-survey], 2015
- Inozemtseva and Holmes: [Coverage Is Not Strongly Correlated with Test Suite Effectiveness][coverage-2014], 2014
- Chen and others: [Revisiting the Relationship Between Fault Detection, Test Adequacy Criteria, and Test Set Size][coverage-2020], 2020
- Zhang and Mesbah: [Assertions Are Strongly Correlated with Test Suite Effectiveness][assertions-2015], 2015
- Just and others: [Are Mutants a Valid Substitute for Real Faults in Software Testing?][mutants-2014], 2014
- Bai, Smith and Stolee: [How Students Unit Test: Perceptions, Practices, and Pitfalls][students-2021], 2021

**Practice**

- Software Engineering at Google: [Structure][swe-structure], [Behaviours][swe-behaviors], [Names][swe-names], [Logic in tests][swe-logic] and [Public APIs][swe-public]
- James Shore: [Test-Driven Development][shore-tdd]
- Martin Fowler: [Test Coverage][fowler-coverage] and [Assertion Free Testing][fowler-assertion-free]
- ISTQB: [Foundation Level syllabus 4.0.1][istqb]
- AssertJ: [Forgetting to call an assertion][assertj-forgotten]
- [PIT, mutation testing for Java][pitest]
- JUnit: [Expected exceptions][junit-throws]
- Michael Feathers: [Characterization Testing][feathers]

**Incident report**

- CrowdStrike: [Channel File 291 Root Cause Analysis][crowdstrike], August 2024

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [How To Write Unit Tests (The Right Way)](https://www.youtube.com/watch?v=aId-WLZnvkw), Cody Engel, 14 min
- [100% Test Coverage is a LIE, Here's Why...](https://www.youtube.com/watch?v=p1xZ-Ni2t8Q), Modern Software Engineering, 10 min
- [JUnit Test Method Structure. Arrange, Act and Assert.](https://www.youtube.com/watch?v=LeIAs7EdjwM), Sergey Kargopolov, 4 min

[swe-structure]: https://abseil.io/resources/swe-book/html/ch12.html#structure_tests_to_emphasize_behaviors
[swe-behaviors]: https://abseil.io/resources/swe-book/html/ch12.html#test_behaviorscomma_not_methods
[swe-names]: https://abseil.io/resources/swe-book/html/ch12.html#name_tests_after_the_behavior_being_tes
[swe-logic]: https://abseil.io/resources/swe-book/html/ch12.html#donapostrophet_put_logic_in_tests
[swe-public]: https://abseil.io/resources/swe-book/html/ch12.html#test_via_public_apis
[oracle-survey]: https://web.eecs.umich.edu/~weimerw/2018-481/readings/testoracles.pdf
[shore-tdd]: https://www.jamesshore.com/v2/books/aoad2/test-driven_development
[fowler-coverage]: https://martinfowler.com/bliki/TestCoverage.html
[fowler-assertion-free]: https://martinfowler.com/bliki/AssertionFreeTesting.html
[coverage-2014]: https://www.cs.ubc.ca/~rtholmes/papers/icse_2014_inozemtseva.pdf
[coverage-2020]: https://homes.cs.washington.edu/~mernst/pubs/test-set-size-ase2020.pdf
[assertions-2015]: https://people.ece.ubc.ca/amesbah/resources/papers/fse15.pdf
[mutants-2014]: https://homes.cs.washington.edu/%7Emernst/pubs/mutation-effectiveness-fse2014.pdf
[pitest]: https://pitest.org/
[junit-throws]: https://docs.junit.org/current/writing-tests/exception-handling.html#expected-assertThrows
[students-2021]: https://par.nsf.gov/servlets/purl/10228346
[feathers]: https://michaelfeathers.silvrback.com/characterization-testing
[istqb]: https://www.istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf
[assertj-forgotten]: https://docs.assertj.dev/assertj-core/3.27/assertions-guide/incorrect-usage/#forgetting-to-call-an-assertion
[crowdstrike]: https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf
