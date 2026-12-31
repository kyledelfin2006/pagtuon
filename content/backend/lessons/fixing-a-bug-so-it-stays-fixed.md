# Fixing a bug so it stays fixed

**After this lesson you can:**

- turn a complaint into steps that show the bug every time
- cut those steps down to the few that matter
- write a test that fails because of the bug, and for no other reason
- find the change that caused it
- look for the same mistake in other places
- release a fix in a way that you can undo
- find out what let the bug through, without blaming anyone

**Before you start:** read [What a test should prove](/lessons/what-a-test-should-prove) and [Unit, integration or end-to-end?](/lessons/unit-integration-or-end-to-end). [Idempotency](/lessons/idempotency) explains the bug in this story.

## The essentials

Support writes to you: "Customers are charged twice when the connection is bad." You remember this one. It was fixed three months ago.

Back then, the app sent the same payment again after a lost reply, and the server charged again. Someone corrected it, tried it by hand and moved on. No test was written. Later someone else tidied up the code, and the correction was gone. Nothing turned red.

A **regression** is something that worked and is broken again. A **regression test** is there to notice. Write it **before** the fix:

```java
@Test
void chargesOnceForTheSameKey() {
    Bank bank = new Bank();
    Payments payments = new Payments(bank);

    payments.pay("k1", 500);
    payments.pay("k1", 500);

    assertEquals(1, bank.charges.size());
}
```

Run it while the bug is still there:

```text
expected: <1> but was: <2>
```

That is the customer's complaint in one line. Now fix the code, and see the test turn green.

1. **Reproduce** the bug, so that you can show it every time.
2. **Write a test** that fails because of it.
3. **Fix** the code, and see the test pass.
4. **Look for the same mistake** in other places.
5. **Keep the test**, and run it on every change.

> [!key idea]
> **A bug that was fixed without a test can come back without a sound.** See the test fail first, because only then does it guard against this bug.

That is enough for the quick check. The rest of the lesson looks at each step, and at a fix that had a test and still came undone.

## Make it happen again

You can't check a fix for a bug that you can't show. Collect three things: what someone did, what happened, and what should have happened.

> [!compare]
> Two reports of the same bug:
>
> - **A complaint.** It is true, and you can't start with it:
>
>   ```text
>   Payments are broken again!!
>   Please fix this today.
>   ```
>
> - **Steps.** Anyone can follow them and see the same thing:
>
>   ```text
>   1. Pay 500 pesos.
>   2. Lose the connection before the reply.
>   3. The app sends the payment again.
>   Expected: one charge. Got: two.
>   ```

In a [survey of developers][bug-reports-2008] of Apache, Eclipse and Mozilla, steps to reproduce the bug were what helped most. Mistakes in those steps were among the worst problems.

If you can't make it happen, look for what is different: the amount, the time of day, the account, the version, the number of requests at once. Logs help you to choose.

> [!check]
> Which report helps you most?
>
> - [ ] "The app is slow and charges wrong amounts."
> - [ ] "It happened to three customers."
> - [x] "Pay 500, lose the connection, and the app pays again."
>
> You can follow it step by step, and you will see for yourself if the bug is gone.

## Make it smaller

The first steps that work usually hold too much. Take one thing away and try again:

| Take away | Does it still happen? | So |
|---|---|---|
| The customer's name and address | Yes | Leave it out |
| The second item in the cart | Yes | Leave it out |
| The lost connection | Yes, if you send the request twice | Leave it out |
| The second request | No | Keep it |
| The same key in both requests | No, two keys are two payments | Keep it |

What is left explains the bug: two requests with one key. Stop when [taking away anything more makes the failure disappear][delta-2002].

That idea comes from a paper from 2002. Its authors wrote a tool that does this by itself. A crash of the Mozilla browser took 95 actions by the user, and the tool cut them down to 3.

> [!caution]
> Check that it is still the **same** failure. If you take away the login, the request fails too, but with `401`. That is another problem.

> [!check]
> You remove the discount code from the steps, and the bug still happens. What do you do?
>
> - [x] Leave it out and try to remove the next thing
> - [ ] Put it back to be safe
> - [ ] Report a second bug
>
> The discount has nothing to do with it. A shorter case points more clearly at the cause.

## Fail for the right reason

[Predict how the test will fail][shore-tdd] before you run it. A red test alone is not enough:

| The message | What it says |
|---|---|
| `expected: <1> but was: <2>` | The bug. This is what you want |
| `NullPointerException: ... "this.bank" is null` | The test forgot to set up the bank |
| `expected: <201> but was: <401>` | The test forgot to log in |
| It passes | The test doesn't show the bug |

If you fix the code after the second message, the test may turn green although the bug is still there.

**How large should it be?** Take the smallest test that still fails because of this bug. A wrong calculation needs a unit test. Two requests that race for one row need the real database. If a large test found the bug, [add a smaller one][vocke-duplication] that points at the cause.

> [!caution]
> Don't make a red test green by changing what it expects. Do that only if the rule has changed, and someone who knows the rule agrees.

> [!check]
> Your new test fails with `NullPointerException` in its first line. What do you do?
>
> - [ ] Start with the fix, because the test is red
> - [x] Repair the test, and run it again before the fix
> - [ ] Delete the test
>
> It never reached the payment. It has to fail because of the double charge.

## Find the change that broke it

It worked in September, and it doesn't work now. There were 100 changes in between. You don't have to read them all. `git bisect` [searches by halves][git-bisect]: it takes the change in the middle, you say whether it is good or bad, and half of the rest is out.

> [!steps]
> 1. **Name one bad and one good version.**
>
>    ```text
>    git bisect start
>    git bisect bad HEAD
>    git bisect good v1.4
>    ```
>
> 2. **Let your test decide.** Git runs it on each version that it picks.
>
>    ```text
>    git bisect run ./check-double-charge.sh
>    ```
>
> 3. **Read the answer.** We tried it with 100 small changes. It needed 7 checks.
>
>    ```text
>    3a07af8 is the first bad commit
>        Change 63
>    ```
>
> 4. **Go back** to where you were, with `git bisect reset`.

The script [answers with 0 for good][git-bisect-run], and with another number such as 1 for bad. Your test is new, so the old versions don't have it. Keep the script outside the repository, or copy the test in each time.

The change tells you **why** it broke, and that helps you to choose the fix. It is not about who did it.

> [!check]
> There are 1,000 changes between good and bad. About how many checks does `git bisect` need?
>
> - [ ] 1,000
> - [ ] 500
> - [x] 10
>
> Each check removes half: 1,000, 500, 250 and so on. After ten halvings, one is left.

## Look for the same mistake elsewhere

Here is the code after the fix:

```java
String pay(String key, int pesos) {
    return receipts.computeIfAbsent(key, k -> bank.charge(pesos));
}

String payByQr(String key, int pesos) {
    return bank.charge(pesos);
}
```

Payments by card are safe now. Payments by QR code have the same bug, and the new test doesn't touch them. A second test shows it:

```text
expected: <1> but was: <2>
```

So ask two questions after each fix:

- **Where else do we do this?** Refunds, payouts, top-ups. Search the code for `bank.charge`.
- **Can we make the mistake impossible?** If only one method may talk to the bank, there is only one place to get right.

Write the test about the **rule**, "one key, one charge", and use it for every way to pay.

> [!check]
> You fixed the double charge for cards. What comes next?
>
> - [ ] Close the ticket
> - [x] Check the other places that charge money
> - [ ] Write ten more tests for cards
>
> The person who wrote one of them may have written the others in the same way.

## Run the tests on every change

A test that nobody runs guards nothing. Most teams let a server run all tests for each change. This is part of **continuous integration**. When something turns red, the cause is [most likely in the last change][fowler-ci], which is small and fresh in someone's mind.

Without it, the double charge would be found again by a customer, weeks later.

> [!check]
> Why run the tests for every change, and not once a month?
>
> - [x] A failure then points at one small change
> - [ ] It makes the tests more correct
> - [ ] Then nobody has to write new ones
>
> After a month there are hundreds of changes to search. After one change there is one.

## Release it so that you can undo it

A tested fix can still be wrong. So plan the way back before you release it.

> [!steps]
> 1. **Know how to go back.** Which version, who does it, and has anyone tried?
> 2. **Give the fix to a few customers first**, for example 5%. [Right after the release](/lessons/unit-integration-or-end-to-end) shows how.
> 3. **Watch the thing that you fixed.** Here: is there any key with two charges?
> 4. **Decide.** If something is wrong, go back first and [look for the cause second][google-rollback]. If all is well, give it to everyone.

One way to do this is a **feature flag**, a switch that turns the new code [on or off while the system runs][toggles-ops]. Either position may be live, so [test both][toggles-both]:

```java
@ParameterizedTest
@ValueSource(booleans = {true, false})
void takesAnOrdinaryPayment(boolean newCheckOn) {
    Bank bank = new Bank();
    Payments payments = new Payments(bank, newCheckOn);

    payments.pay("k1", 500);

    assertEquals(1, bank.charges.size());
}
```

The test for the repeated payment passes only with the switch on. With it off, the old bug is back, and the team has to know that. Remove the switch when the fix has proved itself.

> [!caution]
> Going back changes the code, not the past. Customers who were charged twice still need their money. And if the new version changed the tables, the old code [has never been tested with them][google-rollback].

> [!check]
> Your fix has been live for ten minutes, and ordinary payments start to fail. What do you do first?
>
> - [ ] Write a second fix quickly
> - [x] Go back to the version before it, and then look for the cause
> - [ ] Wait for more reports
>
> Customers can pay again, and you can think without hurry. A fix written under pressure may be the next bug.

## Ask what let the bug through

The bug is gone. Now ask why nobody noticed it before the customers did. Google calls this a [blameless postmortem][sre-blameless]. It assumes that everyone meant well and acted on what they knew. Where people are punished for mistakes, they stop reporting them.

| Question | Answer | Change | Who, until when |
|---|---|---|---|
| Why did it reach customers? | No test paid twice with one key | That test, for every way to pay | Ana, 12 January |
| Why was the fix removed? | Nothing said what it was for | A test whose name says it | Ben, 12 January |
| Why did customers tell us first? | Nobody counts the charges for each key | A daily check | Ana, 19 January |

"Be more careful" is not in the table. It [changes nothing that you can check][sre-actions]. A good result changes the system, and it has a name and a date.

**Start with the review of the fix.** Before a colleague accepts it, one question counts most: [would the test fail if the code were broken][google-review]? Take the fix out for a moment and look.

> [!example]
> Reports of failures often lead back to a missing test. In a [study of 198 failures][yuan-2014] in five large systems for data, 77% could be shown again by a unit test. Payment apps are different systems, and some of those tests would be called integration tests here.

> [!check]
> Which result of a review helps most?
>
> - [ ] "Ben must be more careful."
> - [ ] "From now on, we all test more."
> - [x] "Every way to pay gets the test for a repeated payment. Ana, by 12 January."
>
> It changes the system, someone does it, and anyone can check that it was done.

## A real case

In 2013 a security bug in WebKit, the engine of the Safari browser, was fixed. The fix was correct, and it came with a regression test. In 2016 the code was reorganized, and the bug came back. In 2022 attackers were found using it. [Google's security team told the story][webkit].

Why did the test stay green? It reached the mistake by one path. After the reorganization, the mistake was open by another path, and the test never went there.

The author says that there is no easy answer to what the developers should have done. One thing we can take from it: a regression test guards the path that it takes. Test the rule, by more than one path if you can.

> [!check]
> The bug had a test and still came back. Why?
>
> - [ ] The test was deleted
> - [ ] Nobody ran it
> - [x] The bug could be reached by a path that the test didn't take
>
> It was the same mistake, but the test tried only the old way to reach it.

## Trade-offs and limits

- **A first fix can be wrong.** In a study of four operating systems, [about 15% to 24% of the sampled fixes][fixes-2011] for released bugs were. Other software will differ, but a test is a cheap check.
- **Some bugs are hard to repeat**, such as two requests at the same moment. Test the protection, for example the `UNIQUE` rule, with the real database.
- **In an emergency**, stop the damage first. Switch the feature off, or go back to a version that doesn't have the bug. Write the test before the lasting fix.
- **Not every slip needs a test.** A wrong colour can be fixed and forgotten. A wrong charge can't.

> [!check]
> Customers are being charged twice right now. What comes first?
>
> - [x] Stop it, for example by going back to the last good version
> - [ ] Write the regression test
> - [ ] Find out who made the change
>
> Limit the harm first. The test belongs to the lasting fix, a little later.

## Common mistakes

- Fixing first, and writing a test that was never red.
- Accepting any red as the right red.
- Changing the expected value until the test passes.
- Copying a whole customer story into the test.
- Fixing one place and forgetting its twins.
- Trying it by hand once and calling it done.
- Deleting an old test because nobody knows why it is there. Put the reason in its name.
- Planning the way back only after something has gone wrong.
- Ending a review with "be more careful".

## Summary

- Show the bug, then make the steps smaller.
- Write a test that fails because of the bug, and read the message.
- Fix the code, not the test.
- `git bisect` finds the change by halves.
- Look for the same mistake in other places.
- Run every test on every change.
- Release to a few customers first, and know the way back.
- Ask what let the bug through, and change that.

## Exercises

A customer writes: "I moved 300 pesos to my savings. The app showed an error, but the money is gone from my account and not in my savings."

1. Put these steps in order: fix the code; run all tests; write a failing test; find steps that show the bug; look at other transfers; read the failure message.
2. Which of these can you probably leave out of the test: the name of the customer, the error between the two steps, the amount of exactly 300, the phone?
3. What does the test check at the end?
4. Your test fails with `expected: <300> but was: <0>` for the savings. Is that enough to start with the fix?
5. After the fix, the test is green. How do you know that the test is not green by chance?
6. Where would you look for the same mistake?
7. The review ends with: "We will test transfers better." Write a better sentence.

### Answers

1. **Find the steps, write a failing test, read the message, fix the code, look at other transfers, run all tests.**
2. **The name, the exact amount and the phone.** Keep the error, because it is what splits the transfer in two. Try each one to be sure.
3. **That both balances fit together.** Either both have changed, or neither has.
4. **Not yet.** After an error, 0 in the savings is right if the 300 pesos are still in the first account. Check both.
5. **You saw it fail before the fix**, with the message that you expected. You can also take the fix out for a moment and see it turn red.
6. **Wherever two writes belong together**, such as payouts, refunds and fees. [Changing data safely](/lessons/changing-data-safely) shows how a transaction keeps them together.
7. **For example:** "Ben adds a test that breaks a transfer between the two writes, by 20 January." It says what, who and until when.

## References

All sources were opened on 31 December 2026. Of the study by Yin and others, only the summary was read.

**Research**

- Bettenburg and others: [What Makes a Good Bug Report?][bug-reports-2008], 2008
- Zeller and Hildebrandt: [Simplifying and Isolating Failure-Inducing Input][delta-2002], 2002
- Yin and others: [How Do Fixes Become Bugs?][fixes-2011], 2011
- Yuan and others: [Simple Testing Can Prevent Most Critical Failures][yuan-2014], 2014

**Product documentation**

- Git: [git bisect][git-bisect] and [bisect run][git-bisect-run]

**Practice**

- James Shore: [Test-Driven Development][shore-tdd]
- Ham Vocke: [The Practical Test Pyramid][vocke-duplication]
- Martin Fowler: [Continuous Integration][fowler-ci]
- Google Cloud: [Reliable releases and rollbacks][google-rollback]
- Pete Hodgson: [Feature Toggles][toggles-ops]
- Google's books on site reliability: [Postmortem culture][sre-blameless] and [Actions that change something][sre-actions]
- Google: [What to look for in a code review][google-review]

**Incident report**

- Google Project Zero: [An Autopsy on a Zombie In-the-Wild 0-day][webkit], June 2022

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Turn Every Bug Into a Regression Test | TDD #5](https://www.youtube.com/watch?v=Chx15G12P2s), Reasoned Code, 2 min, uses C#
- [Git bisect is insanely good (and so easy)](https://www.youtube.com/watch?v=Q-kqm0AgJZ8), Joshua Morony, 4 min
- [Test Driven Development(TDD) in Node - Write a Bug Fix Unit-Test First](https://www.youtube.com/watch?v=pzLJ1cMhnc8), Grant Steinfeld, 8 min, uses Node.js

[bug-reports-2008]: https://web.eecs.umich.edu/~xwangsd/courses/w23/readings/bugreport.pdf
[delta-2002]: https://www.st.cs.uni-saarland.de/papers/tse2002/tse2002.pdf
[fixes-2011]: https://www.eecg.utoronto.ca/~yuan/papers/incorrect_fix_abstract.html
[git-bisect]: https://git-scm.com/docs/git-bisect#_description
[git-bisect-run]: https://git-scm.com/docs/git-bisect#_bisect_run
[shore-tdd]: https://www.jamesshore.com/v2/books/aoad2/test-driven_development
[vocke-duplication]: https://martinfowler.com/articles/practical-test-pyramid.html#AvoidTestDuplication
[fowler-ci]: https://martinfowler.com/articles/continuousIntegration.html#EveryPushToMainlineShouldTriggerABuild
[yuan-2014]: https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf
[google-rollback]: https://cloud.google.com/blog/products/gcp/reliable-releases-and-rollbacks-cre-life-lessons
[toggles-ops]: https://martinfowler.com/articles/feature-toggles.html#OpsToggles
[toggles-both]: https://martinfowler.com/articles/feature-toggles.html#FeatureTogglesIntroduceValidationComplexity
[sre-blameless]: https://sre.google/sre-book/postmortem-culture/#googles-postmortem-philosophy
[sre-actions]: https://sre.google/workbook/postmortem-culture/#key-action-item-characteristics-missing
[google-review]: https://google.github.io/eng-practices/review/reviewer/looking-for.html#tests
[webkit]: https://projectzero.google/2022/06/an-autopsy-on-zombie-in-wild-0-day.html
