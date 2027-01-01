# Settings and secrets

**After this lesson you can:**

- decide what is code and what is a setting
- let a program stop at the start when a setting is missing
- tell a changed file from a setting that is in use
- find out which certificate a server really shows
- keep keys and passwords out of your code
- act in the right order when a key has leaked

**Before you start:** read [Reading logs](/lessons/reading-logs). It helps to have used Git.

## The essentials

Your program runs in several places: on your laptop, on a test server, and on the live one. Each place is an **environment**. The code is the same, but some things differ: the address of the database, the password for the bank, the daily limit. These are **settings**, and they belong **outside** the code.

> [!compare]
> The address of the bank.
>
> - In the code. For each place you need another program:
>
>   ```java
>   String bank =
>       "https://test.bank.example";
>   ```
>
> - In a setting. The same program runs everywhere:
>
>   ```java
>   String bank =
>       System.getenv("BANK_URL");
>   ```

Some settings are also **secrets**: passwords, keys, tokens. Whoever has one can act as you. They never go into the code, not even for a minute.

> [!key idea]
> **Changing a file doesn't change a running program.** Most programs read their settings once, when they start. After a change, ask the program what it uses, and not the file.

Two more rules:

- **A missing setting should stop the program at the start**, with its name in the message. Otherwise a customer finds the mistake.
- **When a key has leaked, make it useless first.** Ask for a new one, and have the old one declared invalid. Deleting it from the code isn't enough, because Git keeps the old version.

That is enough for the quick check. The rest of the lesson goes through each of these.

## What is a setting?

A well-known guide puts it like this: a setting is everything that is [likely to differ][twelve] between environments. It also gives a good test: could you publish your code right now, without giving away a password?

| Value | Setting? | Why |
|---|---|---|
| Address of the database | Yes | Differs in each environment |
| Password for the bank | Yes, and a secret | Differs, and opens a door |
| Daily limit per customer | Often | Someone may want to change it without a release |
| How a fee is calculated | No | It is the same everywhere. It belongs in the code, with a test |

Don't make a setting out of everything. Each one is another thing that can be wrong, and that your tests may never have seen.

Settings are often passed as **environment variables**: names and values that a program gets from the system when it starts. A program can also read files. If both give a value, one of them wins. In Spring Boot, for example, an environment variable [beats the file][boot-order] `application.yml`.

> [!check]
> The live server uses a limit of 2,000, although the file says 5,000. The program is freshly started. What could be the reason in Spring Boot?
>
> - [x] An environment variable gives 2,000
> - [ ] The file is read every second
> - [ ] The file is too long
>
> The variable wins over the file. Look at every place that can give a value.

## Stop at the start

> [!compare]
> The setting `BANK_URL` is missing on the new server.
>
> - Nobody checks. It starts, and the first customer meets the mistake:
>
>   ```text
>   09:00:00  started
>   09:00:41  payment failed:
>             url is null
>   ```
>
> - The program checks at the start:
>
>   ```text
>   08:59:58  cannot start:
>             BANK_URL is missing
>   ```

It takes only a few lines:

```java
static String required(String name) {
    String value = System.getenv(name);
    if (value == null || value.isBlank()) {
        throw new IllegalStateException(name + " is missing");
    }
    return value;
}
```

Check what you can: is the limit a number, and is it above 0? Does the address begin with `https`?

Spring Boot can [check settings at the start][boot-validation] too, but don't trust it blindly. We tried it with version 4.2.1. A setting was filled with `${BANK_URL}`, that variable was missing, and a rule said "must not be blank". The program started, and the address of the bank was the text `${BANK_URL}`. So try it yourself: take a setting away, and see whether your program stops.

> [!caution]
> Name the setting in the message, but never its value. It could be a password, and the message ends up in a log.

> [!check]
> The daily limit is missing. A colleague suggests using 1,000,000 in that case. What do you say?
>
> - [ ] Good, then the program always starts
> - [x] No, it should stop, because nobody would notice the wrong limit
> - [ ] Good, but write it into the log as well
>
> A guessed value works quietly until it does harm. A program that doesn't start is noticed at once.

## The file changed, the program didn't

You change the limit from 2,000 to 5,000 and save. Nothing happens. The program has read the file at the start and keeps its copy.

| What you changed | What has to happen |
|---|---|
| A file that is read at the start | Restart the program, or tell it to read the file again |
| A setting of nginx, a web server | [Reload it][nginx-control]. Until then it uses the old one |
| An environment variable of a Docker container | Create the container again with `docker compose up -d`. A plain `restart` [isn't enough][compose-restart] |
| A value that the program reads each time | Nothing |

If you have several servers, each one needs it. One forgotten server explains why it works for some customers and not for others.

So after every change, **ask the program**. A good program writes its settings into the log when it starts, without the secrets:

```text
INFO  started, daily limit 5000, bank https://bank.example
```

> [!check]
> You have changed a file on both servers and restarted one. Some customers still get the old limit. Why?
>
> - [ ] The file is wrong
> - [x] The other server still uses the old value
> - [ ] The customers have to log in again
>
> Each running program has its own copy of the settings.

## Certificates run out

A **certificate** proves to a browser or an app that it is talking to the right server. It is valid until a fixed day. After that, apps refuse to connect, and from one second to the next nothing works.

These periods are getting shorter. For public websites, [the longest allowed time][cab-limits] is:

| Issued | Longest time |
|---|---|
| Since 15 March 2026 | 200 days |
| From 15 March 2027 | 100 days |
| From 15 March 2029 | 47 days |

So nobody should renew them by hand. A job does it. But a new certificate in a file is a changed file, with the same problem as before: **has the server read it?**

> [!steps]
> 1. **Look at the file.**
>
>    ```text
>    openssl x509 -in pay.pem -noout -enddate
>    ```
>
> 2. **Look at what the server shows.** This one opens a real connection:
>
>    ```text
>    openssl s_client -connect pay.example:443 \
>      -servername pay.example </dev/null |
>      openssl x509 -noout -enddate
>    ```
>
> 3. **Compare the dates.** If they differ, the server still has the old one. Reload or restart it.

The commands are written for Linux, a Mac or Git Bash. They only [read the date][openssl-x509].

**A real case.** On 25 October 2020, the payment company GoCardless was down for 22 minutes. A certificate had run out. It had been [renewed in time][gocardless], but the program that used it hadn't loaded the new one. The team first believed that the renewal had failed, and made yet another certificate. What helped was the restart.

> [!check]
> You want an alarm that rings before a certificate runs out. What should it look at?
>
> - [ ] The date in the file
> - [ ] Whether the job for renewing was green
> - [x] The date of the certificate that the server shows
>
> That is what customers meet. The other two were fine at GoCardless.

## Where secrets live

Not in the code, not in a chat, not in a ticket. But where?

- **A file that Git ignores**, such as `.env`, is fine for your laptop. Put its name into `.gitignore` before you create it. Give the others a `.env.example` with the names and without the values.
- **Environment variables** are common on servers. They are better than secrets in the code, but not perfect.
- **A store for secrets** is a program that keeps them encrypted, hands them out, and writes down who asked.

The guides don't agree here. The Twelve-Factor guide [recommends environment variables][twelve]. OWASP, a group for security, [advises against them where you have a choice][owasp-env], because other programs, error reports and logs can show them. For a small project, variables are a sensible start.

Whatever you choose, give as little as possible:

- Each program gets [only the secrets that it needs][owasp-access].
- The test server has its own keys. If one of them leaks, no real money is at risk.
- A key for reading shouldn't be able to send money.

> [!check]
> The test server needs access to the bank. Which key does it get?
>
> - [ ] The live one, so that the test is real
> - [x] Its own, for the bank's test system
> - [ ] None, and the address of the live system
>
> Test servers are often protected less. A leaked key must not open the door to real money.

## A key has leaked

It happens to good teams. What matters is the order.

> [!compare]
> The key for the bank was pushed to a public repository.
>
> - Hiding it. The key still works, and the old commit still shows it:
>
>   ```text
>   git rm .env
>   git commit -m "remove key"
>   git push
>   ```
>
> - Making it useless:
>
>   ```text
>   1. New key into the live system
>   2. Old key declared invalid
>   3. Look: did anyone use it?
>   4. Then clean up the repository
>   ```

GitHub's own advice is the same: [make the secret invalid first][github-remove]. Cleaning the history can come later, and is often not needed any more. You can't reach every copy: [other people's clones and forks][github-exposure] still have it.

If the key can do great harm, such as sending money, don't wait for step 1. Declare it invalid at once, even if payments stop for some minutes.

How fast do people find such keys? In a [study from 2019][meli], researchers could find a freshly pushed test key after about 20 seconds. And of the secrets that they found and watched, 81% were still there after 16 days. The numbers are from 2018, but the lesson hasn't changed.

**A real case.** In March 2023, a private key of GitHub itself was visible in a public repository for a short time. GitHub had [no sign that anyone had misused it][github-key], and replaced it anyway. Many developers saw a frightening warning the next time they connected. That was the price of being sure.

> [!check]
> You pushed a key, and noticed it after one minute. Nobody can have seen it in that time, can they?
>
> - [ ] Right, delete it and go on
> - [x] Programs search for keys all the time, so replace it
> - [ ] Right, if the repository is small
>
> Finding it can take seconds. Replacing a key is cheaper than being wrong.

## A change of a setting is a release

"It's only a setting" is a famous last sentence. At Google, [31% of the outages][google-causes] that were counted from 2010 to 2017 were set off by a new setting. New versions of programs set off 37%. Your project is smaller, but a wrong number in a file can stop payments just as well.

So treat it like code:

- A second person looks at it.
- Someone writes down who changed what, and when.
- It goes to one server or a few customers first.
- You know how to go back.

[Releasing while customers use it](/lessons/releasing-while-customers-use-it) shows how.

> [!check]
> Someone wants to change the daily limit on the live server, quickly and alone. What do you suggest?
>
> - [ ] Go ahead, it isn't code
> - [x] Let a second person look, and note the old value
> - [ ] Wait for the next big release
>
> A missing zero is easily overlooked. With the old value at hand, you can go back within a minute.

## Common mistakes

- An address or a password in the code, "only for testing".
- Believing the file, and not asking the program.
- Restarting one server and forgetting the other.
- Starting with a guessed value when a setting is missing.
- Renewing a certificate without loading it.
- The same key for test and live.
- Deleting a leaked key, and not replacing it.

## Summary

- What differs between environments is a setting, outside the code.
- Stop at the start if a setting is missing, and name it.
- A changed file isn't a changed program.
- Check what the server shows, and not only what the file says.
- Secrets stay out of the code, and each program gets only its own.
- A leaked key is made useless first.
- Check a new setting as carefully as new code.

## Exercises

1. Setting or code: (a) the address of the mail server; (b) the rule that 29 February exists only in leap years; (c) the key for the SMS service.
2. After a change, the limit is right on `pay-1` and wrong on `pay-2`. Name two possible reasons.
3. The program starts although `MAIL_KEY` is missing, and fails in the evening when it sends the first receipt. What do you change?
4. The file with the certificate is valid for another 80 days. Apps say that it has expired. What do you check, and what helps?
5. Put in order: clean the repository; declare the old key invalid; put a new key into the live system; look for misuse.
6. What belongs in `.env.example`?

### Answers

1. **(a) Setting, (b) code, (c) setting and secret.** The calendar is the same everywhere.
2. **For example:** `pay-2` wasn't restarted, or an environment variable there beats the file. Perhaps the file was changed only on `pay-1`.
3. **Check it at the start.** The program should refuse to start and say "MAIL_KEY is missing".
4. **Check which certificate the server shows.** It is probably the old one. Reloading or restarting the server helps.
5. **New key into the live system, old one invalid, look for misuse, clean the repository.** If the key can send money, declare it invalid at once.
6. **The names of all settings, with harmless examples.** Never a real value that is secret.

## References

All sources were opened on 1 January 2027, except the videos.

**Standards**

- CA/Browser Forum: [Baseline Requirements, 6.3.2][cab-limits], the rules for public certificates

**Product documentation**

- Spring Boot: [Externalized configuration][boot-order]
- nginx: [Controlling nginx][nginx-control]
- Docker: [docker compose restart][compose-restart]
- OpenSSL: [x509][openssl-x509]
- GitHub: [Removing sensitive data from a repository][github-remove]

**Practice**

- [The Twelve-Factor App: Config][twelve]
- OWASP: [Secrets Management Cheat Sheet][owasp-access]

**Research and incident reports**

- Google: [What set off its outages][google-causes], 2010 to 2017
- Meli and others: [How Bad Can It Git?][meli], 2019
- GoCardless: [Service outage on 25 October 2020][gocardless]
- GitHub: [We updated our RSA SSH host key][github-key], March 2023

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [.ENV Files Explained in 7 Minutes (for beginners)](https://www.youtube.com/watch?v=TbwFOvLTAp4), corbin, 8 min
- [How to remove sensitive data from repositories | Git Disasters](https://www.youtube.com/watch?v=hoj1J65jUOI), InfoWorld, 5 min
- [Leaked API Key on GitHub? Here's What to Do First](https://www.youtube.com/watch?v=d77jEId2u4Q), GentleK, 9 min

[twelve]: https://12factor.net/config#store_config_in_the_environment
[boot-order]: https://docs.spring.io/spring-boot/reference/features/external-config.html#features.external-config.order
[boot-validation]: https://docs.spring.io/spring-boot/reference/features/external-config.html#features.external-config.typesafe-configuration-properties.validation
[nginx-control]: https://nginx.org/en/docs/control.html#reconfiguration
[compose-restart]: https://docs.docker.com/reference/cli/docker/compose/restart/#description
[cab-limits]: https://cabforum.org/working-groups/server/baseline-requirements/requirements/#632-certificate-operational-periods-and-key-pair-usage-periods
[openssl-x509]: https://docs.openssl.org/master/man1/openssl-x509/#certificate-printing-options
[owasp-env]: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html#27-secret-lifecycle
[owasp-access]: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html#23-access-control
[github-remove]: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository#about-removing-sensitive-data-from-a-repository
[github-exposure]: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository#about-sensitive-data-exposure
[github-key]: https://github.blog/news-insights/company-news/we-updated-our-rsa-ssh-host-key/
[meli]: https://ndss-symposium.org/wp-content/uploads/2019/02/ndss2019_04B-3_Meli_paper.pdf
[google-causes]: https://sre.google/workbook/postmortem-analysis/
[gocardless]: https://gocardless.com/blog/incident-review-service-outage-on-25-october-2020/#what-went-wrong
