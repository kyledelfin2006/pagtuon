# Knowing that it is broken

**After this lesson you can:**

- choose a few numbers that show how customers are doing
- see the slow payments that an average hides
- set an alarm for something that did **not** happen
- decide what may wake someone, and what can wait
- test an alarm, and a backup, before you need them

**Before you start:** read [Reading logs](/lessons/reading-logs). [Counting and summarizing](/lessons/counting-and-summarizing) helps with averages, but you can do without it.

## The essentials

Customers will always tell you that something is broken. By then, it has been broken for a while. **Monitoring** means that the system watches itself. An **alert** is the message that tells a person to look.

Start with what customers feel:

| Question | Number to watch |
|---|---|
| Does it work? | How many payments fail, out of how many |
| Is it fast enough? | How long the slow ones take, not only the average |
| Is anyone using it? | Payments per minute. Suddenly none is a bad sign |
| Did the nightly work get done? | When it last **succeeded** |

> [!example]
> Every night at 02:00 a job makes a backup. Two ways to watch it:
>
> ```text
> Alarm A: tell us when the backup fails
> Alarm B: tell us when the last good backup
>          is older than 26 hours
> ```
>
> One night the server with the job is switched off. Nothing runs, so nothing fails, and alarm A is silent. Alarm B rings soon after 04:00.

> [!key idea]
> **Silence is not success.** A job that never started reports no error. Watch for the success that should have come.

Not every alert may wake someone. Two questions decide: **are customers hurt now, and can the person do something about it?** If one answer is no, it can wait for the morning.

And a backup is only good when someone has **loaded it** and found the data in it.

That is enough for the quick check. The rest of the lesson shows how to choose the numbers, and how to keep alarms that people trust.

## Look at what customers feel

Google's teams suggest [four things to watch][sre-golden] for every service:

| What | For a payment service |
|---|---|
| **Errors** | Payments that fail because of us |
| **Latency**, the time a request takes | How long a customer waits |
| **Traffic** | Payments per minute |
| **Saturation**, how full something is | The disk, the memory, the connections to the database |

The first three show a **symptom**: what is wrong for the customer. The last one is often a **cause**: [why it is wrong][sre-symptom]. Let alarms look at symptoms first. There are a hundred reasons for failing payments, and you can't think of them all. But one alarm for "payments fail" notices most of them.

> [!check]
> Which alarm also notices a problem that nobody has thought of?
>
> - [ ] The memory of pay-1 is 90% full
> - [x] More than 5% of the payments fail
> - [ ] The connection to the old bank system is closed
>
> It looks at the result, so the reason doesn't matter. The other two each know a single cause.

## Count out of how many

"Two hundred payments failed today." Is that bad? It depends on how many there were:

| Failed | Of | Share | So |
|---|---|---|---|
| 200 | 100,000 | 0.2% | Perhaps an ordinary day |
| 200 | 1,000 | 20% | One customer in five can't pay |

So [count the attempts as well][prom-failures], and not only the failures.

> [!caution]
> At night a share can lie too. With 10 payments in an hour, [a single failure is 10%][sre-low]. Ask for a minimum number of payments before the alarm may ring, or look at a longer time.

> [!check]
> At 04:00 there were 3 payments in an hour, and 1 failed. The alarm for "more than 5% fail" rings. What do you change?
>
> - [ ] Nothing, 33% is terrible
> - [ ] Switch the alarm off at night
> - [x] Let it ring only when enough payments were tried
>
> One failure in three says very little. If you switch it off, nobody notices a real problem at 04:00.

## The average hides the slow ones

Here are 100 payments. 98 took 0.1 seconds, and 2 took 5 seconds.

| Number | Value | What it seems to say |
|---|---|---|
| Average | 0.2 seconds | All is well |
| p50, the one in the middle | 0.1 seconds | The usual payment is fast |
| p99 | 5 seconds | Some customers wait very long |

**p99** is a **percentile**. Sort the payments from fast to slow. 99 in 100 took this long or less. Google's book gives the same advice: the middle shows the usual case, and [the 99th shows how bad it can get][sre-aggregation].

One in a hundred sounds like little. With 20,000 payments a day, it is 200 slow payments, every day.

> [!check]
> p99 is 9 seconds. What does that mean?
>
> - [ ] Payments take 9 seconds on average
> - [x] 99 in 100 payments take 9 seconds or less
> - [ ] 99 payments took longer than 9 seconds
>
> The last one in a hundred may take much longer than that. So p99 shows where the slow end begins.

## Wait for the success

Jobs at night are easy to forget: backups, payouts to stores, statements. Nobody is there to see them fail.

> [!compare]
> Watch the payouts that run every night.
>
> - Count the failures. If the job never ran, there are none:
>
>   ```text
>   ring when: failed payouts > 0
>   ```
>
> - Ask when it last worked:
>
>   ```text
>   ring when: last finished payout run
>              is older than 26 hours
>   ```

Prometheus, a widely used tool for monitoring, gives the same advice: the most important number of such a job is [the last time that it succeeded][prom-batch]. Save the **time** of the success, and not "hours since". If the part that counts the hours gets stuck, [the number stays small][prom-timestamps], and all looks well.

How long should the alarm wait? Here the job runs every 24 hours, and two more hours leave room for a slow night. So it rings after one missed run. The makers of Prometheus advise to [leave time for two full runs][prom-alert-batch], and to run the job more often if one missed run is already too many.

> [!caution]
> Ask for the last run that **finished well**, and not for the last one that started. A job that starts every night and breaks after one second looks healthy otherwise.

> [!check]
> The payout job starts at 02:00 every night, and stops at once with an error. Which number shows it?
>
> - [ ] The time of the last start
> - [x] The time of the last successful end
> - [ ] The number of days that the job has existed
>
> It starts on time every night. Only the success is missing.

## What may wake someone

People can [react to only a few urgent calls a day][sre-page] before they get tired. Then they skim, and [a real one can be missed][sre-noise]. One of Google's teams had so many alerts that it overlooked the problems that hurt users. It [switched the emails off][sre-bigtable], lowered its target for a while, and used the time to work on the causes.

Sort your alerts by what should happen next:

| Where it goes | When | Example |
|---|---|---|
| A call, day or night | Customers are hurt now, and someone can act | One payment in ten fails |
| A ticket for the working day | It will hurt soon | The disk will be full in a week |
| Nowhere, only in the log | Nobody has to do anything | A release went well |

Write into each alert **what it means for customers and what to do first**:

```text
Payments fail: 12% in the last 5 minutes (usually 0.3%)
Customers see: "Something went wrong"
First: was there a release in the last hour?
       Then go back to the version before it.
```

If a call at night turned out to be unimportant, think about [changing the alert][govuk-review].

> [!check]
> The disk will be full in six days. Where does this alert go?
>
> - [ ] A call at 03:00
> - [x] A ticket for the next working day
> - [ ] Nowhere
>
> Nobody is hurt now, but someone has to act this week.

## Try the alarm before you need it

An alarm is code, and it can be broken too. PagerDuty, a company that delivers alerts, treats [an alert that was never tested][pd-test] as no alert at all.

> [!steps]
> 1. **Make it ring on purpose**, in a test system. Stop the backup job, or pretend that the last success was yesterday.
> 2. **Follow it to the end.** Did the phone of a person ring? [Test the whole way][prom-meta], and not only the rule.
> 3. **Let it end.** When the problem is gone, the alarm should say so.
> 4. **Use a second way.** An email [may land in the spam folder][hc-channels].

> [!check]
> You have written an alarm that sends an email when the backup fails. What do you test?
>
> - [ ] Whether the code of the rule has no spelling mistakes
> - [ ] Whether the mail server is running
> - [x] Whether a person gets the message when a backup fails
>
> There are many parts between the failed backup and the person, and each can break. One test covers all of them.

## Is a backup there when you need it?

A backup has one purpose: to be loaded. So load it, regularly, into an empty database. Then look: is the newest payment in it? Are there about as many rows as in the live one? PostgreSQL's own documentation says that you should [do test restores and check the data][pg-verify], even when its checking tool finds nothing wrong.

One detail is easy to miss. PostgreSQL's backup program, `pg_dump`, [refuses to copy a database whose main version is newer than its own][pg-dump], for example 18 instead of 17. Whoever moves the database to a new main version has to update that program too.

> [!check]
> Every morning there is a new backup file of 4 GB. What do you know?
>
> - [x] That something was written
> - [ ] That all data can be brought back
> - [ ] That the backup holds the newest payment
>
> It could be damaged or incomplete. You find out when you load it.

## Two real cases

**GitLab, 2017.** GitLab stores code for other companies. During a repair, a database folder was emptied on the wrong server. The team looked for the nightly backup and found nothing. The [backup program was too old][gitlab-dump] for the database and had stopped with an error. Emails about the failures had been sent, but the receiving mail server refused them. [Nobody was responsible][gitlab-cause] for testing the backups.

A copy that someone had made by hand six hours earlier [saved most of the data][gitlab-recover]. The code of the customers was not lost. The report doesn't say for how long the backups had been failing.

**Knight Capital, 2012.** On the first morning that new code was in use, a system of this American trading company sent [97 emails][knight] that named an error, before the market opened. They weren't meant as alerts, and staff generally didn't read them. After the market opened, the new code sent millions of wrong orders in about 45 minutes. In the end they cost the company more than 460 million dollars.

Nobody can say that reading the emails would have prevented it. But a message that is for nobody in particular is not an alert.

> [!check]
> What did the two cases have in common?
>
> - [ ] Nobody had written an error message
> - [x] There were messages, but they didn't reach anyone who would act
> - [ ] A person ignored an alarm on the phone
>
> At GitLab the emails were refused. At Knight they arrived, but nobody was meant to act on them.

## Trade-offs and limits

- **The limits are guesses at first.** "5%" and "26 hours" fit our story, and not every service. Start with something, and change it when it rings for nothing or stays silent too long.
- **Most of this is advice from experience.** It comes from companies such as Google. We found no controlled study about tired teams to cite here.
- **A green page proves little.** It shows only what somebody thought of watching.
- **Be careful with "is it alive?" checks.** Some systems restart a program that answers badly. If that answer also depends on the database, [one slow database can restart every server][spring-liveness].

> [!check]
> An alarm has rung twelve times this month, and nobody ever had to do anything. What now?
>
> - [ ] Keep it, to be safe
> - [ ] Ask everyone to take it more seriously
> - [x] Change it or remove it
>
> Each false call teaches people that calls don't matter. The real one will look just the same.

## Common mistakes

- Watching only for failures, and not for missing successes.
- Looking at the average alone.
- Counting failures without counting attempts.
- Sending every alert to everyone.
- An alert that doesn't say what to do.
- Trusting an alarm that has never rung.
- Trusting a backup that nobody has loaded.

## Summary

- Watch what customers feel: errors, waiting time, traffic.
- Count failures out of all attempts.
- p99 shows the slow end that the average hides.
- Ask when a job last succeeded.
- Wake someone only if customers are hurt and the person can act.
- Test the alarm up to the person, and the backup up to the data.

## Exercises

1. There were 50,000 payments yesterday, and 100 failed. What share is that?
2. Nine payments take 0.1 seconds, and one takes 4.1 seconds. What is the average, and how long did the slowest take?
3. A job sends the stores their money at 02:00 and needs about an hour. Write an alarm that also rings when the job never starts.
4. Call, ticket or nothing: (a) no payment has arrived for ten minutes at noon; (b) a certificate runs out in 20 days; (c) a customer typed a wrong PIN.
5. The alarm for the backup was tested by reading its code. What is missing?
6. The team receives 300 alert emails a day. Someone suggests a rule that sorts them into a folder. Why is that no solution?

### Answers

1. **0.2%.** 100 divided by 50,000.
2. **0.5 seconds on average, and the slowest took 4.1.** Most customers waited 0.1 seconds, so the average describes nobody.
3. **For example:** "Call when the last payout run that finished well is older than 26 hours." Any wording is fine that waits for a success.
4. **(a) A call.** Customers probably can't pay. **(b) A ticket.** There is time, but someone must do it. **(c) Nothing.**
5. **Making it ring.** Cause the problem in a test system, and see whether a person gets the message.
6. **Nobody reads the folder either.** Decide for each alert whether someone must act, and delete the rest.

## References

All sources were opened on 1 January 2027, except the videos.

**Product documentation**

- PostgreSQL: [pg_dump][pg-dump] and [pg_verifybackup][pg-verify]
- Prometheus: [Instrumentation][prom-batch] and [Alerting][prom-alert-batch]
- Spring Boot: [Checking external state][spring-liveness]
- Healthchecks.io: [Notifications][hc-channels]

**Practice**

- Google's books on site reliability: [Monitoring distributed systems][sre-golden], [Service level objectives][sre-aggregation] and [Alerting on SLOs][sre-low]
- PagerDuty: [Testing your alerts][pd-test]
- GOV.UK: [Monitoring the status of your service][govuk-review]

**Incident reports**

- GitLab: [Postmortem of database outage of January 31][gitlab-dump], 2017
- US Securities and Exchange Commission: [Order on Knight Capital][knight], 2013, paragraphs 1, 17 and 19

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [What are P50, P95, P99? - Backend Performance 101](https://www.youtube.com/watch?v=9rlGSahksLQ), Kamran Ahmed, 1 min
- [Percentile Tail Latency Explained](https://www.youtube.com/watch?v=3JdQOExKtUY), Hussein Nasser, 6 min
- [Monitoring "Golden" Principles](https://www.youtube.com/watch?v=Ia7NBHUmDBE), Verbose DevOps, 10 min

[sre-golden]: https://sre.google/sre-book/monitoring-distributed-systems/#xref_monitoring_golden-signals
[sre-symptom]: https://sre.google/sre-book/monitoring-distributed-systems/#symptoms-versus-causes-g0sEi4
[sre-aggregation]: https://sre.google/sre-book/service-level-objectives/#aggregation-1Ls9hQin
[sre-page]: https://sre.google/sre-book/monitoring-distributed-systems/#tying-these-principles-together-nqsJfw
[sre-noise]: https://sre.google/sre-book/monitoring-distributed-systems/#why-monitor-pWsBTZ
[sre-bigtable]: https://sre.google/sre-book/monitoring-distributed-systems/#bigtable-sre-a-tale-of-over-alerting-dbsXtjSM
[sre-low]: https://sre.google/workbook/alerting-on-slos/#low-traffic-services-and-error-budget-alerting
[prom-failures]: https://prometheus.io/docs/practices/instrumentation/#failures
[prom-batch]: https://prometheus.io/docs/practices/instrumentation/#batch-jobs
[prom-timestamps]: https://prometheus.io/docs/practices/instrumentation/#timestamps-not-time-since
[prom-alert-batch]: https://prometheus.io/docs/practices/alerting/#batch-jobs
[prom-meta]: https://prometheus.io/docs/practices/alerting/#metamonitoring
[hc-channels]: https://healthchecks.io/docs/configuring_notifications/
[pd-test]: https://docs.pagerduty.com/ops-guides/incident-response-guide/alerting-principles#testing-your-alerts
[govuk-review]: https://www.gov.uk/service-manual/technology/monitoring-the-status-of-your-service#reviewing-your-monitoring-processes-regularly
[pg-verify]: https://www.postgresql.org/docs/current/app-pgverifybackup.html
[pg-dump]: https://www.postgresql.org/docs/current/app-pgdump.html#PG-DUMP-NOTES
[spring-liveness]: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html#actuator.endpoints.kubernetes-probes.external-state
[gitlab-dump]: https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/#database-backups-using-pg_dump
[gitlab-cause]: https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/#root-cause-analysis
[gitlab-recover]: https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/#recovering-gitlabcom
[knight]: https://www.sec.gov/files/litigation/admin/2013/34-70694.pdf
