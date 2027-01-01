# When it breaks

**After this lesson you can:**

- say how bad a problem is in one sentence
- stop the harm before you know the cause
- keep what you will need to find the cause later
- share the work, with one person who leads
- write to customers although you don't know everything
- hand the work over, and clean up afterwards

**Before you start:** read [Reading logs](/lessons/reading-logs) and [Releasing while customers use it](/lessons/releasing-while-customers-use-it). [Idempotency](/lessons/idempotency) explains why a payment can be taken twice.

## The essentials

An **incident** is a problem that hurts customers now and can't wait. The first minutes feel like chaos. A fixed order helps:

1. **How bad is it?** Who is hurt, since when, and is it growing?
2. **Stop the harm.** Switch off what is new, or go back to the version before.
3. **Keep the evidence.** Save the logs before anyone cleans up.
4. **Tell people.** Customers, support and your team.
5. **Find the cause.** Now there is time.

> [!example]
> Just before noon, stores begin to get their money twice. At 11:50 someone switched on a faster way to send it.
>
> ```text
> 12:04  how bad: 30 stores, 5 more every minute
> 12:05  stop:    faster way switched off
> 12:06  keep:    logs since 11:30 copied
> 12:10  tell:    message to the stores
> 12:20  check:   no new case since 12:05
> 12:25  cause:   we begin to look for it
> ```

> [!key idea]
> **Stop the harm first. You don't need to know the cause for that.** If you read code for twenty minutes, 100 more stores are paid twice.

If several people help, **one person leads**. That person knows what is being changed, and decides.

To customers you write what you know, what they should do, and when they will hear from you again. You don't have to know the cause.

That is enough for the quick check. The rest of the lesson goes through each step.

## How bad is it?

Before you act, take one minute for one sentence:

> [!example]
> Since 11:58, stores are paid twice. 30 so far, 5 more every minute. Customers can still pay.

It holds **who**, **since when**, **how many** and **is it growing**. Everyone who joins later can read it.

Many teams give a problem a level, so that everyone knows how to react. For example:

| Level | What it means | What happens |
|---|---|---|
| 1 | Money or data is at risk, or nobody can pay | Call people, day or night |
| 2 | Some customers can't do something important | Work on it now |
| 3 | It is annoying, and there is a way around it | A ticket for tomorrow |

The levels are our example, and every company writes its own. Two customs are common: a lower number is worse, and if you aren't sure, [choose the more serious one][pd-severity].

> [!check]
> 40 customers were charged twice, and the number is rising. Which level in the table is it?
>
> - [x] 1
> - [ ] 2
> - [ ] 3
>
> Money is at risk, and it gets worse every minute. That only a few are affected so far doesn't matter.

## Stop the harm

Google's book says it clearly: don't start with the cause. [Make the system work as well as it can][sre-triage] first. Look for the fastest step that you can also undo:

| If | Then |
|---|---|
| Something was switched on | Switch it off |
| A new version went live | Go back, if [the old one can read the new data](/lessons/releasing-while-customers-use-it) |
| One server behaves badly | Send the customers to the others |
| You can't find the reason, and money is being lost | Stop this one feature, and say so |

> [!compare]
> Money is going out twice. It is 12:04.
>
> - The cause first:
>
>   ```text
>   12:04  read the code
>   12:24  found the mistake
>   12:40  correction is live
>   stores paid twice: about 210
>   ```
>
> - The harm first:
>
>   ```text
>   12:05  switched off
>   12:25  read the code without hurry
>   stores paid twice: about 35
>   ```

Then **look whether it worked**. You switched something off because you suspected it. Count the new cases. If the number stays at zero, you were right. If it goes on rising, it was something else, or not only this.

> [!example]
> In 2017, the payment company Square had a failure soon after a release. By its own rule, the team [went back to the old version first][square]. It didn't help, and so the team went on looking. The rule was still a good one: now they knew that going back was not enough.

> [!check]
> You have switched off the new feature. What do you look at next?
>
> - [ ] The code of the feature
> - [x] The number of new cases since then
> - [ ] The calendar, for a meeting tomorrow
>
> You don't know yet whether the harm has stopped. The cause can wait until you do.

## Keep the evidence

Much of what you need disappears by itself or by accident:

| What | How it gets lost |
|---|---|
| Logs | Someone cleans up, or old ones are deleted by a rule |
| What the program is doing at this moment | A restart |
| Who saw what, and when | People forget, within hours |

**Before you restart** a program that hangs, save what it is doing. In Java, this takes one command, and prints [what every thread is busy with][jcmd]:

```text
jcmd 4711 Thread.print > threads-1212.txt
```

`4711` is the number of the process. `jcmd -l` lists the numbers. If the program uses virtual threads, this list [leaves them out][jep444]. Then take `jcmd 4711 Thread.dump_to_file threads-1212.txt`.

**Write down the times as you go**, in the group chat or a shared page: [what you see, what you change, what you decide][atl-open]. One line each is enough.

> [!caution]
> Stopping the harm matters more than evidence. If saving takes ten seconds, save first. If it takes ten minutes while money is being lost, stop the harm first.

> [!check]
> A server answers nobody, and you want to restart it. What do you do in the ten seconds before?
>
> - [x] Save what its threads are doing
> - [ ] Delete its logs, so that it starts clean
> - [ ] Nothing, a restart changes nothing
>
> After the restart, nobody can see any more why it was stuck. It may happen again tomorrow.

## One person leads

When five people help without talking, two of them restart the same server, and a third wonders why the numbers jump. So share three jobs:

| Who | Does what |
|---|---|
| The **lead** | Knows everything, decides, and types as little as possible |
| Those who **work on the system** | Change one thing at a time, and say so first |
| The one who **writes** | Tells customers, support and the boss |

Google's teams do it in this way: [only one group may change the system][sre-roles], and every job that nobody has been given stays with the lead. In a small team one person may do two jobs. It still helps to say who leads.

The lead isn't always the most senior person. It is the one who keeps the overview.

> [!check]
> You have an idea that could help: restart the database. Someone else leads. What do you do?
>
> - [ ] Restart it quickly, every second counts
> - [x] Tell the lead what you want to do and why, and wait for a yes
> - [ ] Keep the idea to yourself
>
> Perhaps someone is saving data at this moment. The lead knows, and you don't.

## Tell customers early

Many people can live with a problem for a while. Not knowing is often worse. The [first message may be short][atl-initial]: we know that something is wrong, and we are working on it.

> [!compare]
> A message after ten minutes.
>
> - It says nothing that helps:
>
>   ```text
>   We are having technical
>   difficulties. We are sorry
>   for any inconvenience.
>   ```
>
> - It answers what people ask:
>
>   ```text
>   Since 11:58, some stores were
>   paid twice. We stopped it at
>   12:05. Please leave the money
>   in your account. Next news
>   at 13:00.
>   ```

[Say when the next message comes][atl-followup], and keep to it, even if nothing is new. Companies disagree about how often to write. That you say it matters more.

Don't write what you only guess. "Our bank made a mistake" can't be taken back.

> [!check]
> You promised news at 13:00. At 13:00 you still don't know the cause. What do you do?
>
> - [ ] Wait until you know it
> - [ ] Guess a cause
> - [x] Write that you are still working on it, and when you will write again
>
> If you stay silent, people think that you have forgotten them.

## Hand over

Nobody thinks well after eight hours. When someone takes over, tell them [directly, and wait for the yes][sre-handoff]: "You lead now, all right?" Then give them a note:

```text
Now:    faster payouts are off, and must stay off
Done:   33 of 35 stores have answered
Open:   s_12 and s_31, please call them
Next:   the bank calls back at 20:00
```

> [!check]
> Which line is the most dangerous one to forget?
>
> - [x] What is switched off, and must stay off
> - [ ] How many messages were written
> - [ ] Who had lunch
>
> The next person might switch it on again, and the harm would begin once more.

## Clean up afterwards

The harm has stopped, but 35 stores still have too much money. With double charges, it is customers who have too little. Work in this order:

> [!steps]
> 1. **Make the full list** from the record of the bank. Complaints aren't a list, because many people don't notice or don't write.
> 2. **Take out** everyone who has been helped already.
> 3. **Pay back once.** Give each refund its own fixed key, so that a repeated request [isn't carried out twice][stripe-idem]. Ask how long the bank remembers a key. Stripe, for example, may forget it after 24 hours.
> 4. **Tell them**, and say how long it takes. With the payment company Stripe, for example, it is [about 5 to 10 working days][stripe-refund].

Then the team meets and asks what let it happen, without blaming anyone. [Fixing a bug so it stays fixed](/lessons/fixing-a-bug-so-it-stays-fixed) shows how. The times that you wrote down are now worth a lot.

> [!check]
> Your script for the refunds stops halfway. Can you run it again?
>
> - [ ] Yes, always
> - [x] Yes, if each refund has its own fixed key, and the bank still remembers it
> - [ ] No, never
>
> The bank sees which refunds it knows already. Without the keys, the first half would be paid twice.

## A real case

In April 2022, Atlassian, which makes tools for software teams, deleted 883 sites by mistake, [in 23 minutes][atl-summary]. Its monitoring saw nothing unusual, because deleting a site was an allowed operation. A [customer's message][atl-coordinated] was the first sign, while the deleting was still going on. Some customers waited up to 14 days for their sites.

What does the company say about its own communication? There was a note on its status page the same morning. But the first broad message to the public came almost two days later. Atlassian writes that it [should have spoken much earlier][atl-comms], and should have said what it knew and what it didn't. Many customers couldn't even be reached, because [their contact details had been deleted too][atl-support].

> [!check]
> What does Atlassian say that it should have done differently?
>
> - [ ] Wait with every message until all sites were back
> - [x] Speak publicly much earlier, also about what it didn't know
> - [ ] Name the person who ran the script
>
> There was a note on the status page, but many customers couldn't be reached. They needed a public message on the first day.

## Trade-offs and limits

- **Stopping has a price too.** If you switch off a feature, some customers miss it. Say so, and compare: which harm is greater?
- **The order isn't a law.** Saving a log takes seconds and can come first. Two people can do two steps at once.
- **Most of this is advice** from companies that run large systems. A team of three needs fewer roles and shorter messages.
- **If someone may have broken in, get help.** Then the evidence has special rules, and this lesson doesn't cover them.
- **Reading isn't practice.** Play through an invented incident with your team once in a while.

> [!check]
> Switching off a feature stops the double charges, but 200 customers an hour can't use it. What do you do?
>
> - [ ] Leave it on, because 200 is a large number
> - [x] Switch it off, and tell these customers what they can do instead
> - [ ] Switch it off, and say nothing
>
> Being charged twice is worse than having to wait. But those who wait should know it.

## Common mistakes

- Looking for the cause while the harm goes on.
- Changing three things at once, so that nobody knows what helped.
- Restarting everything, and losing what the program was doing.
- Believing that it has stopped without counting.
- Writing to customers only at the end.
- Promising a time that you can't know.
- Asking who did it.

## Summary

- Say how bad it is in one sentence.
- Stop the harm with the fastest step that you can undo.
- Count, to see whether it has really stopped.
- Save logs, and write down times.
- One person leads, and one thing is changed at a time.
- Write early: what you know, what to do, when you write again.
- Pay back from a full list, each customer once.

## Exercises

1. Put in order: find the cause; switch off the new feature; say how bad it is; send the refunds; tell customers.
2. Write one sentence that says how bad it is: the first failure was at 09:10, 400 customers can't log in, and the number isn't growing.
3. After you switched off the new feature, new cases still come in. What does that tell you?
4. Improve this message: "Our server had an exception. We are on it."
5. A colleague wants to restart all servers and change the settings in one go. What do you say?
6. Why don't you build the list for the refunds from the complaints?

### Answers

1. **Say how bad it is, switch off the feature, tell customers, find the cause, send the refunds.** The refunds can come before the cause too, once the harm has stopped and the list is complete.
2. **For example:** "Since 09:10, 400 customers can't log in, and the number isn't growing."
3. **The feature wasn't the reason, or not the only one.** Look at what else changed, and keep the new numbers.
4. **For example:** "Since 09:10, some of you can't log in. We are working on it, and write again at 10:00." It says who, since when, and when more comes.
5. **One after the other.** Otherwise you won't know which of them helped, or which made it worse.
6. **Not everyone complains.** Some haven't noticed yet. The record of the bank has all of them.

## References

All sources were opened on 1 January 2027, except the videos.

**Product documentation**

- Java: [jcmd][jcmd] and [Virtual Threads, JEP 444][jep444]
- Stripe: [Refunds][stripe-refund] and [Idempotent requests][stripe-idem]

**Practice**

- Google's book on site reliability: [Effective troubleshooting][sre-triage] and [Managing incidents][sre-roles]
- Atlassian: [Incident response][atl-open]
- PagerDuty: [Severity levels][pd-severity]

**Incident reports**

- Atlassian: [Post-incident review on the April 2022 outage][atl-summary]
- Square: [Incident summary, 16 March 2017][square]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Incident Commander: Complete Guide for Beginners](https://www.youtube.com/watch?v=AlwgFu16KOc), CodeLucky, 5 min
- [SRE Incident Management: Google's Reliability Approach](https://www.youtube.com/watch?v=vNm4XnfVu0Y), CodeLucky, 6 min
- [How Site Reliability Engineering Handles High-Severity Incidents](https://www.youtube.com/watch?v=OwTFGGn-5KU), SystemDR, 6 min

[sre-triage]: https://sre.google/sre-book/effective-troubleshooting/#triage-BVs0truY
[sre-roles]: https://sre.google/sre-book/managing-incidents/#recursive-separation-of-responsibilities
[sre-handoff]: https://sre.google/sre-book/managing-incidents/#clear-live-handoff
[pd-severity]: https://docs.pagerduty.com/ops-guides/incident-response-guide/severity-levels
[atl-open]: https://www.atlassian.com/incident-management/handbook/incident-response#open-comms
[atl-initial]: https://www.atlassian.com/incident-management/handbook/incident-response#send-initial-comms
[atl-followup]: https://www.atlassian.com/incident-management/handbook/incident-response#send-followup-comms
[atl-summary]: https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage#executive-summary
[atl-coordinated]: https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage#how-we-coordinated
[atl-comms]: https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage#what-happened-incident-communications
[atl-support]: https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage#support-experience
[jcmd]: https://docs.oracle.com/en/java/javase/25/docs/specs/man/jcmd.html#commands-for-jcmd
[jep444]: https://openjdk.org/jeps/444
[stripe-idem]: https://docs.stripe.com/api/idempotent_requests#api-section-idempotent_requests
[stripe-refund]: https://docs.stripe.com/refunds#tracing-refunds
[square]: https://developer.squareup.com/blog/incident-summary-2017-03-16/
