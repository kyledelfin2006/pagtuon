# Reading logs

**After this lesson you can:**

- say what each part of a log line means
- follow one request through a log that many share
- tell the first thing that went wrong from what followed
- search by time without falling for time zones
- notice a line that should be there and isn't
- use two or three commands to search a log

**Before you start:** know what a request and a status code are. [HTTP basics](/lessons/http-basics) explains both.

## The essentials

A running program writes down what it does, line by line. That is its **log**. When something went wrong an hour ago, the log is often all that is left of it.

> [!definition]
> A good log line holds five things:
>
> | Part | Example | It answers |
> |---|---|---|
> | Time | `14:02:07.310` | When? |
> | Level | `ERROR` | How serious does the program think it is? |
> | Service | `payments` | Which program? |
> | **Reference** | `ref=5d20` | Which request? |
> | Message | `card expired` | What happened? |

A server handles many requests at once, so their lines are mixed. Here are two customers who paid in the same second:

```text
14:02:07.310  INFO   ref=5d20  payment of 300 started
14:02:07.315  INFO   ref=88ab  payment of 75 started
14:02:07.402  ERROR  ref=88ab  card expired
14:02:07.460  WARN   ref=5d20  bank slow, still waiting
14:02:12.460  ERROR  ref=5d20  no answer from the bank
14:02:12.461  INFO   ref=5d20  answered 504
```

You want to know about `5d20`. So read only its lines:

```text
14:02:07.310  INFO   payment of 300 started
14:02:07.460  WARN   bank slow, still waiting
14:02:12.460  ERROR  no answer from the bank
14:02:12.461  INFO   answered 504
```

The expired card was someone else's. And the first sign of trouble wasn't an `ERROR` at all. It was a `WARN`.

> [!key idea]
> **Follow one reference, and look for the first line that isn't normal.** The loudest line may belong to another request, or be only a result.

Two more habits:

- **Ask which clock it is.** A `Z` at the end of a time means UTC. Manila is 8 hours ahead, so `06:00Z` is 14:00 there.
- **Notice what is missing.** If a request was sent and no answer follows, it may have got stuck in between.

That is enough for the quick check. The rest of the lesson looks at each step, and at the tools.

## What a line tells you

OWASP, a group that writes security guides, asks that a line says [when, where, who and what][owasp-event]. Yours may look different, but look for these parts first. This one is from a program made with Spring Boot, in its [usual form][boot-format]:

```text
2027-01-05T14:02:12.460+08:00 ERROR 1 --- [payments]
[http-7] c.e.BankClient : no answer, ref=5d20
```

`1` is the number of the process, `http-7` the thread, and `c.e.BankClient` the class that wrote the line. Ignore them at first. Start with the time, the level, the reference and the message.

The **level** is what the author of the line thought about it. That makes it a hint, and not a judgment. An `ERROR` may be harmless, and an `INFO` may hold the answer.

> [!check]
> A line has the level `INFO`. What do you know?
>
> - [ ] That it has nothing to do with the problem
> - [x] That its author didn't think of it as a problem
> - [ ] That it is less exact than an error
>
> The author couldn't know your case. "Account removed" is ordinary news, until a payment needs that account.

## Follow one request

A server [works for several clients at once][logback-mdc], on different threads. So lines that are next to each other often have nothing to do with each other. A shared reference ties them together again.

You will meet it under many names: reference, request id, correlation id, trace id. If a payment passes through several services, each should write the same one. There is a [web standard for passing it on][w3c-trace], in a header called `traceparent`:

```text
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-
             00f067aa0ba902b7-01
```

The long part in the middle is the trace id. It normally stays the same [for the whole journey][w3c-id]. Search for that one.

Where do you get the reference from? A good error message shows it to the customer. [Errors people can act on](/lessons/errors-people-can-act-on) explains how. If you have none, start with the customer's number, the amount and the time, find one line, and take the reference from there.

> [!check]
> Two lines are one millisecond apart, with different references. What do they have to do with each other?
>
> - [ ] The first caused the second
> - [ ] They are about the same customer
> - [x] Perhaps nothing
>
> The server was busy with two requests at once. Nearness in the file is no proof.

## The first error, not the loudest

One small problem can cause a whole row of errors:

```text
09:30:01.120  WARN   ref=e41c  no exchange rate for JPY
09:30:01.131  ERROR  ref=e41c  NumberFormatException: For input string: "null"
09:30:01.140  ERROR  ref=e41c  receipt could not be made
09:30:01.141  INFO   ref=e41c  answered 500
```

Read it from the top: there was no rate, so the code tried to calculate with nothing, so there was no receipt. If you repair the receipt, the rate is still missing.

> [!steps]
> 1. **Collect** all lines of the request.
> 2. **Start at the top**, and say "normal" to each line, until you can't.
> 3. **Ask of each later error**: could it follow from that one?
> 4. **Ask why the first one happened.** The reason may be in another request, or an hour earlier.

This is a habit that usually helps, and not a law. The first strange line isn't always the cause. It can be an old, harmless warning. Check with a payment that worked: does it have the same line?

> [!caution]
> In a Java error, the order can be the other way round. The reason is usually printed [further down][java-cause], after `Caused by:`. Look for the last of these.

> [!check]
> Every payment logs "WARN old card reader", also those that work. Today one payment failed. Is the warning the reason?
>
> - [ ] Yes, because it comes first
> - [x] Probably not, because payments that work have it too
> - [ ] Yes, because a warning always means trouble
>
> Compare with a case that went well. What both have doesn't explain the difference.

## What changed just before?

A system that works [usually goes on working][sre-touched], until something acts on it. So look at the time just before the first failure. What was new?

| Look for | Example |
|---|---|
| A new version | `version 2.7 is live` |
| A changed setting | `daily limit set to 0` |
| Something the customer did | `account removed` |
| Something that ran out | A certificate, a card, a full disk |

Find the last case that worked and the first that failed. The change is probably between the two.

That is a suspicion, and no proof yet. [Two things at the same time][sre-pitfalls] can be a coincidence. In 2017, sign-ins failed at the payment company Square a few minutes after a release. The team [took the release back][square], and it didn't help. What did help was to stop a program from repeating its requests so often. Square left open whether the release had made things worse.

> [!check]
> A release went live at 10:00, and the first failure was at 10:03. What do you know?
>
> - [ ] The release is the cause
> - [x] The release is the first thing to check
> - [ ] The release can't be the cause, because three minutes is too long
>
> It is a good suspect. If going back helps, that is strong evidence. Finding the line that fails is better.

## Which clock?

A customer in Manila writes: "It was quarter past two in the afternoon." The log has this:

```text
2027-01-05T06:15:02Z  ref=c07e  answered 500
```

It is the same moment. `Z` stands for UTC, the time that servers all over the world can share. The standard for writing times says that systems [work together best][3339-utc] with it. An ending such as `+08:00` tells you [how far the local clock is from UTC][3339-offset]:

| In the log | In Manila |
|---|---|
| `06:15:02Z` | 14:15:02 |
| `14:15:02+08:00` | 14:15:02 |
| `14:15:02` | You can't know. Ask, or compare with something that you can time |

**Clocks also differ a little.** Each server uses its own. If one is two seconds behind, an answer may seem to come [before its question][nist-clocks]. Across several servers, trust the reference and common sense more than milliseconds.

> [!check]
> The log is in UTC. A customer in Manila had an error at 20:00. Where do you look?
>
> - [x] At 12:00
> - [ ] At 20:00
> - [ ] At 04:00 the next day
>
> Manila is 8 hours ahead, so take 8 away.

## The line that isn't there

```text
11:20:04.010  INFO  ref=b3f8  sent to the bank
11:20:04.015  INFO  ref=77d1  payment of 20 started
```

What is missing? Every other payment has "the bank answered". For `b3f8` there is nothing. The request may still be waiting, or the program may have stopped.

Before you build on a missing line, check three things:

- **Is it written at all?** Look at a payment that worked. Some lines are switched off: Spring Boot, for example, [shows no `DEBUG` lines][boot-console] unless you ask for them.
- **Are you in the right place?** There may be a second server with its own log.
- **Is your time range right?** The answer may have come a minute later.

> [!check]
> One payment has no line "the bank answered". What do you check first?
>
> - [x] Whether payments that worked have that line
> - [ ] Whether the bank is closed
> - [ ] Whether the customer has enough money
>
> If nobody writes that line, its absence tells you nothing.

## Tools for searching

You don't need a special program to begin. Here, `app.log` is a file with a log. `grep` prints the lines that hold a word, and `-C 2` adds [two lines before and after][grep]:

```text
grep "5d20" app.log
grep -C 2 "5d20" app.log
```

In PowerShell, on Windows, this does almost the same as the second line. It also finds `5D20`, because it ignores capital letters:

```powershell
Select-String -Path app.log -Pattern "5d20" -Context 2
```

If the program runs with Docker Compose, [ask for a service and a time][compose-logs]:

```text
docker compose logs --since 30m api
```

Remember that the lines around a match are only neighbours. They may belong to other requests.

Companies with many servers collect all logs in one place, with a page for searching. The questions stay the same: which reference, which time, and what came first?

> [!check]
> You have found the line with the error. Why do you also search for its reference?
>
> - [ ] To see whether the error is spelled the same everywhere
> - [x] To see what happened in this request before the error
> - [ ] To count all errors of the day
>
> The lines around it in the file may be about others. The reference brings together what belongs together.

## How much can a log tell you?

Researchers looked at [198 failures][yuan] that users had reported in five large systems for data. In 84% of them, everything that set the failure off was in the log. But it was hidden among other lines. The researchers made 73 of the failures happen again in a small setup. Even there, half of them wrote more than 800 lines.

Those were large systems for storing and processing data, and the authors say that others may differ. Still, it fits what this lesson asks of you. The answer is often there, and the work is to leave out the rest.

A log also has limits:

- It shows only what someone decided to write. [Logs that help](/lessons/logs-that-help) is about that decision.
- Old logs are deleted after a while.
- It may hold personal data. Open only what you need, and don't paste it into public places.

> [!check]
> You want to ask a question in a public forum, and a piece of the log would help. What do you do?
>
> - [ ] Paste all of it, so that nothing is missing
> - [x] Paste the few lines that matter, without names, numbers and keys
> - [ ] Paste it and delete the question later
>
> What was public once may have been copied. A few clean lines also get better answers.

## Common mistakes

- Taking the first red line for the answer, without looking at its reference.
- Starting at the last error and repairing a result.
- Mixing up UTC and local time.
- Believing that a change just before must be the cause.
- Building on a missing line that is never written.
- Changing code before reading the log.

## Summary

- A line holds a time, a level, a service, a reference and a message.
- Lines of many requests are mixed. The reference sorts them.
- Look for the first line that isn't normal.
- Compare with a case that worked, and ask what changed.
- Ask which clock the log uses.
- A missing line can be a clue, if it is normally there.

## Exercises

```text
2027-01-08T01:10:00Z  INFO   ref=a1  limit of c_5 set to 0
2027-01-08T01:12:30Z  INFO   ref=b2  payment of 90, c_5
2027-01-08T01:12:30Z  ERROR  ref=c3  printer not found
2027-01-08T01:12:31Z  WARN   ref=b2  over the daily limit
2027-01-08T01:12:31Z  ERROR  ref=b2  payment refused
```

1. Which lines belong to the payment of customer `c_5`?
2. Which of its lines is the first that isn't normal?
3. What changed before, and which reference does that line have?
4. What time was the payment in Manila?
5. A colleague says: "The printer is broken, and so the payment failed." What do you answer?
6. You search for `b2` and don't find the real reason. Why not, and what do you search for next?

### Answers

1. **The three with `ref=b2`.**
2. **"over the daily limit".** The refusal follows from it.
3. **The limit of `c_5` was set to 0**, in the request `a1`, two and a half minutes earlier.
4. **09:12:30.** Add 8 hours to 01:12:30.
5. **That line has another reference.** `c3` is a different request in the same second.
6. **The reason is in another request**, `a1`. Search for the customer, `c_5`, over a longer time.

## References

All sources were opened on 1 January 2027, except the videos.

**Standards**

- IETF: [Date and Time on the Internet, RFC 3339][3339-utc]
- W3C: [Trace Context][w3c-trace]

**Product documentation**

- Spring Boot: [Logging][boot-format]
- Logback: [Mapped Diagnostic Context][logback-mdc]
- Java: [Throwable.printStackTrace][java-cause]
- [grep][grep] and [docker compose logs][compose-logs]

**Practice**

- OWASP: [Logging Cheat Sheet][owasp-event]
- Google's book on site reliability: [Effective troubleshooting][sre-touched]
- NIST: [Guide to Computer Security Log Management][nist-clocks], page 2-9

**Research and incident report**

- Yuan and others: [Simple Testing Can Prevent Most Critical Failures][yuan], 2014
- Square: [Incident summary, 16 March 2017][square]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Logging for Beginners: Understand Application Logs Easily](https://www.youtube.com/watch?v=NV-wJYm5z84), Ram N Java, 3 min
- [Adding Lines of Context to Grep Searches in Linux](https://www.youtube.com/watch?v=cZmJB-d4Vio), theurbanpenguin, 2 min
- [Docker Logs Like a Pro – --since & --timestamps Explained](https://www.youtube.com/watch?v=W7Cwo-3KZ1Y), Hackanooga, 3 min

[owasp-event]: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#event-attributes
[boot-format]: https://docs.spring.io/spring-boot/reference/features/logging.html#features.logging.log-format
[boot-console]: https://docs.spring.io/spring-boot/reference/features/logging.html#features.logging.console-output
[logback-mdc]: https://logback.qos.ch/manual/mdc.html
[w3c-trace]: https://www.w3.org/TR/trace-context/#traceparent-header
[w3c-id]: https://www.w3.org/TR/trace-context/#trace-id
[java-cause]: https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Throwable.html#printStackTrace()
[sre-touched]: https://sre.google/sre-book/effective-troubleshooting/#what-touched-it-last-K7sBhnTjuM
[sre-pitfalls]: https://sre.google/sre-book/effective-troubleshooting/#common-pitfalls-QASNTOi0
[3339-utc]: https://www.rfc-editor.org/rfc/rfc3339.html#section-4.1
[3339-offset]: https://www.rfc-editor.org/rfc/rfc3339.html#section-4.2
[nist-clocks]: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-92.pdf
[grep]: https://man7.org/linux/man-pages/man1/grep.1.html#OPTIONS
[compose-logs]: https://docs.docker.com/reference/cli/docker/compose/logs/#options
[yuan]: https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf
[square]: https://developer.squareup.com/blog/incident-summary-2017-03-16/
