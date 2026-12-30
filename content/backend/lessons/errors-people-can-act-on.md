# Errors people can act on

**After this lesson you can:**

- design a small set of problem types
- return every failure in one format
- point to each field that is wrong
- keep internal details out of responses
- connect a customer's report to a line in the log

**Before you start:** read [HTTP status codes](/lessons/http-status-codes), above all "Error bodies".

## The essentials

A customer tries to send money. The form says "Something went wrong". She tries again, and again, and then writes to Support. There were three mistakes in the form, and the server knew all of them.

A good error tells the caller **what to do next**. [Lesson 2](/lessons/http-status-codes) introduced [Problem Details][rfc9457], a standard shape for that:

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/invalid-request",
  "title": "Your request is not valid",
  "status": 422,
  "errors": [
    { "pointer": "#/amount", "detail": "Must be more than 0" },
    { "pointer": "#/currency", "detail": "Is required" }
  ]
}
```

- **Programs** decide by `type`. **People** read `title` and `detail`.
- Report **all** the field errors together.
- When the server fails, say little: "Something went wrong on our side", with a reference number.
- Never send a stack trace, SQL or an exception's text. Those go to the log, under the same reference.

> [!key idea]
> **Precise about what the caller can fix, quiet about what only you can fix.**

That is enough for the quick check. The rest of the lesson makes this work for every failure that your API has.

## One format for every failure

Errors are born in many places: your code, the framework, a security filter, a rate limiter, an unknown route. If each answers in its own way, every client needs several parsers.

| Where it fails | What often comes back by accident |
|---|---|
| Your own code | Your format |
| A body that is not JSON | The framework's format |
| An unknown route | A default page |
| A filter before your code | An empty body |
| A proxy in front of your server | An HTML page |

Make your own parts answer alike, and test one request for each row. You can't control every proxy, so tell clients to check the status and the `Content-Type` before they parse.

```json
{
  "type": "https://api.example.com/problems/too-many-requests",
  "title": "Too many requests",
  "status": 429
}
```

> [!check]
> A gateway answers `502` with an HTML page. What should the client do?
>
> - [ ] Parse it as Problem Details
> - [x] Go by the status and show a general message
> - [ ] Treat it as success
>
> Not every answer comes from your code. The status is still there.

## A catalogue of problem types

A **problem type** is one kind of failure that a client may want to handle. Keep a list of them, with a documentation page for each:

| `type`, under `https://api.example.com/problems/` | `status` | The client |
|---|---|---|
| `invalid-request` | 422 | Marks the fields |
| `insufficient-balance` | 422 | Offers to add money |
| `request-in-progress` | 409 | Waits and asks again |

- The `type` is a URI. It should [lead to documentation that a person can read][rfc9457].
- Choose the form once. Changing a `type` that clients match on breaks them.
- `title` stays the same for every case of a type. `detail` describes this one case.
- `status` [must be the same as the real status code][rfc9457].

Don't create a type for everything. When the status already says it all, use `about:blank`, which means [nothing more than the status code][rfc9457]:

```json
{ "type": "about:blank", "title": "Not Found", "status": 404 }
```

You may add your own members, such as `balance` or `retry_after_seconds`. Clients [ignore the ones that they don't know][rfc9457], so adding one later is safe.

> [!check]
> A missing page needs nothing more than "Not Found". What `type` fits?
>
> - [ ] A new type for each URL
> - [ ] The name of the exception class
> - [x] `about:blank`
>
> It says that the status code tells the whole story.

## Field errors a form can use

The app has to put each message next to its field. So say **where** the mistake is, with a pointer into the request body:

```json
{
  "items": [
    { "product_id": "7", "quantity": 0 }
  ]
}
```

```json
{
  "errors": [
    {
      "pointer": "#/items/0/quantity",
      "code": "TOO_SMALL",
      "detail": "Must be at least 1"
    }
  ]
}
```

Read the pointer from the left: `items`, then the first element, then `quantity`. Positions start at 0. The `errors` array follows an [example in RFC 9457][rfc9457]. It is your own member, not a standard one, so document it.

> [!compare]
> The app wants to show the message in Filipino.
>
> - With text only, the app can show your English or try to read it:
>
>   ```json
>   { "detail": "Must be at least 1" }
>   ```
>
> - With a code as well, the app picks its own words:
>
>   ```json
>   { "code": "TOO_SMALL",
>     "min": 1 }
>   ```

A mistake in the query has no place in the body. Name the parameter in a member of its own, such as `parameter`. Cap the list too: a request with 10,000 bad items doesn't need 10,000 messages.

Is it `400` or `422`? Use `400` when you [can't understand the request][rfc9110], and `422` when you understand it and [can't carry it out][rfc9110]. Many APIs use `400` for both. Decide once.

> [!check]
> Which pointer names the quantity of the first item?
>
> - [x] `#/items/0/quantity`
> - [ ] `items.quantity`
> - [ ] `#/quantity/1`
>
> The pointer follows the body, and the first element is number 0.

## What not to leak

An exception's text is written for developers:

```text
PSQLException: ERROR: duplicate key value violates unique constraint "users_email_key"
  Detail: Key (email)=(ana@example.com) already exists.
  at com.example.payments.UserRepository.save(UserRepository.java:42)
```

It names the database, a table, a column, your packages and another person's email. [Keep such details out of responses][owasp-errors]. Map what you expect to a problem type, and give everything else one general answer.

| Don't send | Because it tells |
|---|---|
| Stack traces and class names | Your code and libraries |
| SQL and database messages | Your tables, and other people's values |
| Host names, paths and versions | Where to look next |

### Accounts can leak through differences

Login answers "no such customer" for one email and "wrong password" for another. Now anyone can test a list of emails and learn who your customers are. That happened in a shop platform, [Shopware][shopware], where the two cases gave different error codes.

Answer both alike: the same status, the same text, and about the same time. [The same goes for password reset][owasp-authn]: "If that email address is in our database, we will send you an email."

> [!check]
> Login answers "no such customer" for an unknown email. What is wrong?
>
> - [ ] The message is too short
> - [x] It reveals which emails have accounts
> - [ ] Nothing
>
> Different answers let someone test one email after another.

## A reference instead of details

Support needs to find the error without showing it to the customer:

```java
var reference = UUID.randomUUID().toString();
log.error("Unexpected failure, reference {}", reference, exception);

var problem = ProblemDetail.forStatusAndDetail(
    HttpStatus.INTERNAL_SERVER_ERROR,
    "Something went wrong on our side. Please try again.");
problem.setInstance(URI.create("urn:uuid:" + reference));
```

```json
{
  "status": 500,
  "title": "Internal Server Error",
  "detail": "Something went wrong on our side. Please try again.",
  "instance": "urn:uuid:8a1f3c5e-2b7d-4c1a-9f0e-6d5b4a3c2e10"
}
```

The customer reads the reference to Support, and Support searches the log for it. The reference itself says nothing.

The log needs care too. [Don't write passwords or tokens to it][owasp-rest], and remove line breaks from text that a user sent, so that nobody can fake a log line.

> [!check]
> What connects a customer's error to the server's log?
>
> - [ ] The stack trace
> - [ ] The `title`
> - [x] A reference that is in both
>
> It helps Support, and it tells an attacker nothing.

## In Spring Boot

Spring has a class for the format, `ProblemDetail`, and [a base class that handles the framework's own exceptions][spring-errors]:

```java
@RestControllerAdvice
class ApiErrors extends ResponseEntityExceptionHandler {

    @ExceptionHandler(InsufficientBalance.class)
    ProblemDetail insufficientBalance(InsufficientBalance e) {
        var problem = ProblemDetail.forStatusAndDetail(
            HttpStatus.UNPROCESSABLE_CONTENT,
            "Your balance is " + e.balance() + " pesos.");
        problem.setType(URI.create("https://api.example.com/problems/insufficient-balance"));
        problem.setProperty("balance", e.balance());
        return problem;
    }
}
```

- Validation failures can arrive as [two different exceptions][spring-validation]: `MethodArgumentNotValidException` and `HandlerMethodValidationException`. Handle both, or some fields get your format and others don't.
- Field names in Java, such as `items[0].quantity`, are not pointers. Convert them.
- Spring Boot can add the stack trace or the exception's message to its own error responses. [Both are off by default][boot-errors]. Keep them off in production.

> [!check]
> Which change can put a stack trace into a response?
>
> - [x] Setting `spring.web.error.include-stacktrace=always`
> - [ ] Adding a `@RestControllerAdvice`
> - [ ] Returning a `ProblemDetail`
>
> The default is `never`. The setting is meant for your own machine.

## Trade-offs and limits

- **Precise errors help callers, and can reveal.** "This order belongs to someone else" confirms that it exists.
- **A public format is a promise.** Add members freely, but don't rename what clients read.
- **General login messages can confuse** an honest user. Offer a clear way to reset the password.
- **A standard format is not required.** An API with its own stable `code` and `message` can be just as good. What matters is that it has one.

> [!check]
> You rename a problem type URI that clients use. What happens?
>
> - [ ] Nothing, the URI is only decoration
> - [x] Clients that match on it stop working
> - [ ] Browsers are redirected
>
> `type` is how a program recognizes the problem.

## Common mistakes

- Writing programs that read `detail`.
- Naming only the first wrong field.
- Sending a `status` in the body that differs from the real one.
- Putting `exception.getMessage()` into `detail`.
- Using one format for your code and another for the framework.
- Answering differently when an email is unknown.
- Logging the reference without the exception.

## Summary

- One format for every failure that you control.
- A small list of problem types, each with documentation.
- All field errors at once, each with a pointer and a stable code.
- General answers for your own failures, with a reference.
- No stack traces, SQL or other people's data.
- The same answer for a known and an unknown account.

## Exercises

1. Which member does an app use to decide what to do?
2. `amount` is `-5` and `currency` is missing. Write the `errors` array.
3. A response has the status `404`, and its body says `"status": 400`. What is wrong?
4. A duplicate key throws an SQL exception. What does the caller get?
5. Rewrite this answer: "PSQLException at PaymentRepository.save, host db-prod-01".
6. Write one answer to a password reset for both a known and an unknown email.
7. A query parameter is invalid, and there is no body to point into. How do you name it?

### Answers

1. **`type`**, or a stable code of your own. Never `detail`.
2. `[{ "pointer": "#/amount", "detail": "Must be more than 0" }, { "pointer": "#/currency", "detail": "Is required" }]`
3. **The two must match.** Clients and proxies go by the HTTP status, so the body misleads.
4. **A `409` problem of your own**, with no SQL, table or constraint name.
5. A `500` with "Something went wrong on our side. Please try again." and an `instance` reference. The rest goes to the log.
6. The same status and text: "If that email address is in our database, we will send you an email."
7. **With a member that you document**, such as `"parameter": "limit"`.

## References

All sources were opened on 30 December 2026.

**Standards**

- IETF: [Problem Details for HTTP APIs, RFC 9457][rfc9457] and [HTTP Semantics, RFC 9110][rfc9110]

**Product documentation**

- Spring: [Error responses][spring-errors] and [Validation][spring-validation]
- Spring Boot 4.2.1: [ErrorProperties][boot-errors]

**Practice**

- OWASP: [Error Handling][owasp-errors], [REST Security][owasp-rest] and [Authentication][owasp-authn]
- Shopware: [Security advisory on account enumeration][shopware]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Stop returning custom error responses from your API. Do this instead.](https://www.youtube.com/watch?v=4NfflZilTvk), Amichai Mantinband, 12 min, uses ASP.NET
- [RFC 9457 Problem Details for HTTP APIs](https://www.youtube.com/watch?v=5vC-IZFkwkg), Bruce Hartpence, 8 min

[rfc9457]: https://www.rfc-editor.org/rfc/rfc9457.html
[rfc9110]: https://www.rfc-editor.org/rfc/rfc9110.html
[spring-errors]: https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html
[spring-validation]: https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html
[boot-errors]: https://raw.githubusercontent.com/spring-projects/spring-boot/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/web/ErrorProperties.java
[owasp-errors]: https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html
[owasp-rest]: https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html
[owasp-authn]: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
[shopware]: https://github.com/shopware/shopware/security/advisories/GHSA-gqc5-xv7m-gcjq
