# Logs that help

**After this lesson you can:**

- write a log line that answers who, what, which and why
- choose a level that others can rely on
- give every line of a request the same reference
- keep an error from disappearing, or from being logged three times
- keep secrets out, and act when one got in

**Before you start:** read [Reading logs](/lessons/reading-logs). The code is in Java, with the library SLF4J.

## The essentials

You write a log for someone who wasn't there. Often that is you, at two in the morning. That person has one question: **what happened to this payment, and why?**

> [!compare]
> The same failure, written down in two ways.
>
> - It tells you only that something failed:
>
>   ```text
>   ERROR  payment failed
>   ```
>
> - It answers the next question:
>
>   ```text
>   WARN  payment refused
>         ref=5d20 customer=c_12
>         pesos=300 reason=card_expired
>   ```

> [!definition]
> A **level** says who should care. The names are fixed, but each team decides what they mean. In this lesson:
>
> | Level | Means | Example |
> |---|---|---|
> | `ERROR` | Something of ours is broken, and someone must act | The database doesn't answer |
> | `WARN` | Unexpected, but handled | The bank was slow, and the second try worked |
> | `INFO` | An ordinary step of the business | Payment accepted |
> | `DEBUG` | Detail for developers, usually switched off | Which rule was checked |

If a customer's card has expired, our program isn't broken. So that isn't an `ERROR`.

> [!caution]
> More people read a log than you think. **Never write passwords, PINs, keys, tokens or full card numbers into it.** So don't log a whole request: you can't know what is in it.

If a secret got in, deleting the line isn't enough. Someone may have copied it, and it still works. **Make it useless**: change the password, replace the key.

That is enough for the quick check. The rest of the lesson shows how to do each of these in code.

## Which, who, what, why

Before you write a line, imagine the next question:

| Question | Field |
|---|---|
| Which request? | `ref=5d20` |
| Whose? | `customer=c_12`, a number and not a name |
| What was tried? | `pesos=300` |
| How did it end, and why? | `reason=card_expired` |

The time, the level and the class are added for you.

Write the fields as `name=value`. Then people can search for them, and programs can count them: how many payments were refused today with `card_expired`? Spring Boot can also write [each line as JSON][boot-structured], which programs read even more easily.

```java
log.warn("payment refused ref={} customer={} reason={}",
        ref, customerId, reason);
```

The `{}` are places for the values. The text is [put together only if the line is really written][slf4j-perf].

> [!check]
> Which field helps support to find out why a payment was refused?
>
> - [ ] `status=failed`
> - [x] `reason=card_expired`
> - [ ] `class=PaymentService`
>
> They know already that it failed. The reason is what they can tell the customer.

## Choose the level for the reader

The libraries define [the order of the levels][logback-levels]. They say only roughly when to use which. The table above is our suggestion, and yours may differ. What counts is that your team agrees.

Ask for each line: **what should someone do when they see it?**

- **Act now or today:** `ERROR`.
- **Look if there are many:** `WARN`.
- **Nothing, but it is good to know:** `INFO`.
- **Only when hunting for a bug:** `DEBUG`.

Why does it matter? Often an alarm counts the errors. If 300 wrong PINs a day are errors, an alarm for errors is useless. And the one line that says "the database is gone" drowns.

> [!check]
> A customer types a wrong PIN. Your program refuses, as it should. Which level?
>
> - [ ] `ERROR`
> - [x] `INFO` or `WARN`, as your team has agreed
> - [ ] `DEBUG`, which is switched off
>
> Nothing is broken. But many wrong PINs for one account could be an attack, so the line should be there.

## One reference for every line

You could write `ref=` into every message by hand. Someone will forget it. Logging libraries have a place for values that [belong to everything a thread does][logback-mdc], called **MDC**:

```java
MDC.put("ref", ref);
try {
    handle(request);
} finally {
    MDC.remove("ref");
}
```

From here on, the library can add `ref` to each line by itself. The `finally` matters: the thread will soon work for someone else, and must not keep the old reference.

Two warnings:

- If you hand work to **another thread**, it [may not have the value][logback-threads]. Pass it on yourself.
- Everything in there may end up in the log. One of Spring Boot's JSON formats, for example, [writes all of it][boot-ecs]. So no secrets here either.

> [!check]
> Why is `MDC.remove` in a `finally` block?
>
> - [ ] To make the program faster
> - [x] So that the next request on this thread doesn't get the old reference
> - [ ] So that the log file stays small
>
> A wrong reference is worse than none. It sends you to the wrong customer.

## Don't lose the error

> [!compare]
> The bank can't be reached, and your code catches the error.
>
> - It swallows the error. The caller believes that all is well:
>
>   ```java
>   try {
>     bank.charge(payment);
>   } catch (BankException e) {
>     log.error("failed");
>   }
>   ```
>
> - It passes the error on, with what the next one needs:
>
>   ```java
>   try {
>     bank.charge(payment);
>   } catch (BankException e) {
>     throw new PaymentException(
>         "ref=" + ref, e);
>   }
>   ```

Writing a line is not the same as handling an error. In the first version the payment goes on as if it had worked. A well-known set of rules for Java says that code must [deal with the error or pass it on][cert-err].

But don't do **both** at every step. If three methods each write the error and pass it on, one failure [appears three times][sonar-twice], and it looks like three. Let the place that finally handles it write the line, once.

When you do write it, give the error itself as the **last** value. Then the log shows [where it came from][slf4j-exception]:

```java
log.error("charge failed ref={}", ref, e);
```

> [!check]
> A method catches an error, can't do anything about it, and passes it on. Should it also write an `ERROR` line?
>
> - [x] No, the place that handles it writes one
> - [ ] Yes, every method should
> - [ ] Yes, but with the level `DEBUG`
>
> One failure should be one line. Otherwise you count three problems where there is one.

## What stays out

| Never | Better |
|---|---|
| Password, PIN | Nothing at all |
| Session id, token, key | Nothing, or the number of the key if it has one |
| Full card number | The last four digits, if your rules allow it |
| Name, email, phone, address | The customer's number, such as `c_12` |

OWASP, a group that writes security guides, has [a longer list][owasp-exclude]. For cards, the rules of the industry go further: PINs and the security code printed on the card must [not be kept after the payment has been checked][pci-sad], not even encrypted.

Secrets rarely get in on purpose. They come along with something else:

- **The whole request**, or an object whose `toString` shows every field.
- **A URL.** [HTTP basics](/lessons/http-basics) shows why tokens don't belong there.
- **An error message** from another program, which repeats what you sent.
- **A line for an hour**, to find a bug, that nobody removed.

So list the fields that you want. Don't list those that you want to leave out, because someone will add a new one.

> [!caution]
> Text from outside can also cheat. If a customer puts a line break into a name, the rest may look like [a line of its own][cwe-injection] in your log. The `{}` don't protect you. A format such as JSON, which [marks line breaks][owasp-injection], does.

> [!check]
> You need to log a request for support. Which way is safest?
>
> - [ ] Log all of it, and remove the field `pin`
> - [x] Log three fields that you choose
> - [ ] Log all of it, and encrypt the log
>
> Next year someone adds the field `newPin`. A list of what may be written stays safe.

## When a secret got in

> [!steps]
> 1. **Close the log** for everyone who doesn't need it now.
> 2. **Stop the writing.** Release a version without that line.
> 3. **Replace keys and tokens.** Do this at once, even before the other steps, because anyone who has one can use it.
> 4. **Delete every copy**: the log, the search tool, the nightly archive, files on laptops.
> 5. **Tell the people** whose secret it was, on the same day. PINs and passwords only they can change, and now the new ones can't be logged any more.

For keys and passwords of programs, the guide of OWASP says much the same: make them invalid, replace them, delete them, and [find out who had access][owasp-remediation].

**A real case.** In August 2019 the British bank Monzo found that the PINs of some customers [had also been written to log files][monzo]. The files were encrypted, but its engineers could open them. The bank closed the access at once. By the next morning it had corrected its apps, and two days later the data was deleted. It asked the customers to change their PINs at a cash machine. Monzo says that nobody outside had access, and that it found no fraud. It doesn't say how the PINs got into the log, or for how long.

> [!check]
> Why did Monzo ask customers to change their PINs, although it found no fraud?
>
> - [x] A PIN that others could read is no longer a secret
> - [ ] The old PINs had been deleted and didn't work any more
> - [ ] Because the files were not encrypted
>
> Nobody can prove that no one looked. Monzo itself called it a precaution.

## How much is enough?

"Log everything, to be safe" sounds careful. In practice it hides what you need, costs money and raises the risk of a leak.

Write a line:

- when something **important** is done: paid, refunded, limit changed
- when you **ask another system**, and when it answers
- when something is **refused**, with the reason
- when a **new version or setting** goes live

Don't write a line for every step in between. If you need more, turn on `DEBUG` [for one class][boot-levels], for as long as you need it.

And try your logs out. Take yesterday's failure, give the log to a colleague, and ask: "Why did this fail?" If they can't tell, a field is missing.

> [!check]
> Which line can you leave out?
>
> - [ ] "asked the bank ref=5d20"
> - [x] "entered method calculateFee"
> - [ ] "refund sent ref=5d20 pesos=300"
>
> It says nothing about the business. If you ever need it, `DEBUG` is the place.

## Common mistakes

- "Something went wrong", without saying what or for whom.
- Logging a whole object because it is quick.
- `ERROR` for everything that a customer does wrong.
- Catching an error, writing a line, and going on.
- The same error three times.
- Leaving a line for debugging in the code.
- Deleting a leaked secret, and not replacing it.

## Summary

- Write for someone who wasn't there.
- Say which, whose, what and why.
- The level says who should act.
- Every line of a request has the same reference.
- Handle an error or pass it on, and write it once.
- Choose the fields that you log. Secrets stay out.
- A secret that got in must be replaced.

## Exercises

1. Improve this line: `ERROR refund problem`. Customer `c_12` wanted 300 pesos back with the reference `77d1`, and the payment had been refunded before.
2. Which level do you give the line from exercise 1, and why?
3. What is wrong here?

   ```java
   log.info("login {} {}", email, password);
   ```

4. A failure shows up as four `ERROR` lines with the same reference and the same message. What is the likely reason?
5. A key for the bank was in the log for two days. Put in order: delete the lines; replace the key; release a version without the line.
6. Your colleague says: "The log is encrypted, so the PINs are safe." What do you answer?

### Answers

1. **For example:** `refund refused ref=77d1 customer=c_12 pesos=300 reason=already_refunded`.
2. **`INFO` or `WARN`.** The program was right to refuse. Nobody has to repair anything.
3. **It writes the password.** The email doesn't belong there either. Use the customer's number.
4. **Several methods write the error and pass it on.** Let only the one that handles it write a line.
5. **Replace the key, release the version, delete the lines.** Anyone could use the key, so it comes first. Make sure that the new key isn't logged too.
6. **It is safe from those who can't open the log.** Everyone who can open it reads the PINs in plain text.

## References

All sources were opened on 1 January 2027, except the videos.

**Product documentation**

- SLF4J: [Parameters][slf4j-perf] and [exceptions][slf4j-exception]
- Logback: [Levels][logback-levels], [MDC][logback-mdc] and [MDC and threads][logback-threads]
- Spring Boot: [Structured logging][boot-structured] and [Log levels][boot-levels]

**Practice and security**

- OWASP: [Logging Cheat Sheet][owasp-exclude] and [Secrets Management Cheat Sheet][owasp-remediation]
- PCI Security Standards Council: [Storing sensitive authentication data][pci-sad]
- CWE: [Improper Output Neutralization for Logs][cwe-injection]
- SEI CERT: [Do not suppress or ignore checked exceptions][cert-err]
- Sonar: [Exceptions should be either logged or rethrown but not both][sonar-twice]

**Incident report**

- Monzo: [We've fixed an issue that meant we weren't storing some customers' PINs correctly][monzo], August 2019

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Understanding Log Levels | Tutorial](https://www.youtube.com/watch?v=7EzTZEmPcIQ), Sematext, 7 min
- [Logging Like a Pro in Spring Boot: SLF4J, Logback, Log4j2 EXPLAINED!](https://www.youtube.com/watch?v=CvoiLGK3hNM), codippa, 7 min

[slf4j-perf]: https://www.slf4j.org/faq.html#logging_performance
[slf4j-exception]: https://www.slf4j.org/faq.html#paramException
[logback-mdc]: https://logback.qos.ch/manual/mdc.html
[logback-levels]: https://logback.qos.ch/manual/architecture.html#basic_selection
[logback-threads]: https://logback.qos.ch/manual/mdc.html#managedThreads
[boot-structured]: https://docs.spring.io/spring-boot/reference/features/logging.html#features.logging.structured
[boot-ecs]: https://docs.spring.io/spring-boot/reference/features/logging.html#features.logging.structured.ecs
[boot-levels]: https://docs.spring.io/spring-boot/reference/features/logging.html#features.logging.log-levels
[owasp-exclude]: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude
[owasp-injection]: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#log-injection-in-java
[owasp-remediation]: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html#92-remediation
[pci-sad]: https://www.pcisecuritystandards.org/faqs/1533/
[cwe-injection]: https://cwe.mitre.org/data/definitions/117.html#Common_Consequences
[cert-err]: https://cmu-sei.github.io/secure-coding-standards/sei-cert-oracle-coding-standard-for-java/rules/exceptional-behavior-err/err00-j/
[sonar-twice]: https://raw.githubusercontent.com/SonarSource/sonar-java/master/sonar-java-plugin/src/main/resources/org/sonar/l10n/java/rules/java/S2139.html
[monzo]: https://monzo.com/blog/2019/08/05/weve-fixed-an-issue-storing-some-customers-pins
