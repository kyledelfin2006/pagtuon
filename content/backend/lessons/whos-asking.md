# Who's asking, and what can they do?

**After this lesson you can:**

- tell authentication from authorization
- choose between a session, an API key and an OAuth token
- describe the two basic OAuth flows
- answer with `401`, `403` or `404`
- check that the caller owns the record

**Before you start:** read [HTTP status codes](/lessons/http-status-codes) and [Statelessness](/lessons/statelessness).

## The essentials

A customer opens `/payments/81`, her own payment. Out of curiosity she changes the address to `/payments/82`. She sees a stranger's payment, with a name and an amount. She was logged in. Nobody asked whether payment 82 was **hers**.

> [!definition]
> - **Authentication** asks *who is calling*. A password, a session or a token proves it.
> - **Authorization** asks *what that caller may do*.

- No valid proof of who you are: **`401`**.
- We know who you are, and you may not do this: **`403`**.
- The record belongs to someone else: **`404`** is a common answer, so that the caller can't even learn that it exists.

The check for a record is part of the lookup, and the owner comes from the **login**, never from the request:

```java
payments.findByIdAndOwnerId(paymentId, currentUser.id())
```

A **bearer token** is a proof that works for [whoever holds it][rfc6750], like cash. Send it only over an encrypted connection, and never in a URL.

> [!key idea]
> **Logged in is not the same as allowed.** Check the record, on every request that names one.

That is enough for the quick check. The rest of the lesson covers the credentials, the codes and the checks.

## Two questions, then a third

Every protected request passes several gates:

> [!steps]
> 1. **Is the credential valid?** If not, `401`.
> 2. **May this caller use this operation?** A customer may not call an admin endpoint. If not, `403`.
> 3. **May this caller touch this record?** Alice may read payments, but not Bob's. If not, `404` or `403`.

Frameworks usually do the first two with a few lines of configuration. The third depends on your data, so it is the one that gets forgotten. OWASP puts it first in its list of API risks, as [broken object level authorization][bola].

> [!check]
> A signed-in customer calls an endpoint that is only for admins. Which check refuses?
>
> - [ ] Authentication
> - [x] Authorization
> - [ ] Validation
>
> The server knows who the customer is. The operation is not for them.

## Sessions, API keys and bearer tokens

[Statelessness](/lessons/statelessness) compares sessions and tokens. An **API key** is a third kind:

| Credential | Usually identifies | Typical use |
|---|---|---|
| Session cookie | A signed-in person | Your own web app |
| API key | An application, such as a shop's server | One system calling another |
| Access token from OAuth | An application acting for a person, or for itself | Other people's apps |

An API key is a long random secret that you give to a client:

```http
GET /payments HTTP/1.1
Host: api.example.com
Authorization: Bearer sk_live_4f9c0d7a2b
```

- **Send it in a header.** A URL ends up in [logs, browser history and proxies][owasp-rest].
- **Let it be revoked**, and let a client have a new one before the old one stops working.
- **Give it only what it needs.** A key for reading reports should not create refunds.
- A key says which application calls. It [does not say which person][owasp-rest], and it does not replace the check of the record.

> [!caution]
> Never put a secret key into a web page or a mobile app. Everything that is shipped to a user can be read by the user.

> [!check]
> Why keep a key out of the URL?
>
> - [x] URLs end up in logs
> - [ ] A URL can't hold letters
> - [ ] A header is shorter
>
> Whoever can read the log can use the key.

## OAuth: access without your password

A budgeting app wants to read your payments. Giving it your password would give it everything, for as long as the password works. [OAuth 2.0][rfc6749] solves this. It has four roles:

| Role | In this story |
|---|---|
| Resource owner | You |
| Client | The budgeting app |
| Authorization server | Where you log in and agree |
| Resource server | The payments API |

For an app that acts for a person, use the **authorization code flow with PKCE**:

> [!steps]
> 1. The app sends you to the authorization server, with what it asks for, such as `payments:read`.
> 2. You log in **there**. The app never sees your password.
> 3. You agree, and you are sent back to the app with a one-time code.
> 4. The app exchanges the code for an access token. [PKCE][rfc7636] proves that it is the same app that started.
> 5. The app calls the API with the token.

For a program with no user, such as a nightly job, there is the [**client credentials** flow][rfc6749]: the program logs in as itself.

Current advice is to [require PKCE, not to use the password grant, and to avoid the implicit flow][rfc9700].

> [!caution]
> OAuth gives **access**. It is not a login. To sign people in, use [OpenID Connect][oidc], which adds an ID token. An ID token is for the app, not for calling your API.

A resource server must check the token it receives: its signature, its issuer, its expiry, and that it was made **for this API**. Spring Security [does not check the audience unless you configure it][spring-jwt].

> [!check]
> A nightly job with no user calls the API. Which flow fits?
>
> - [ ] The password grant
> - [ ] The implicit flow
> - [x] Client credentials
>
> The program acts for itself. There is nobody to ask.

## 401, 403 or 404

A `401` [must say how to authenticate][rfc9110], in `WWW-Authenticate`. For bearer tokens there are [fixed error names][rfc6750]:

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer realm="payments", error="invalid_token"
```

```http
HTTP/1.1 403 Forbidden
WWW-Authenticate: Bearer realm="payments", error="insufficient_scope", scope="payments:write"
```

| Situation | Answer |
|---|---|
| No token | `401` |
| An expired or broken token | `401` with `invalid_token` |
| A valid token without the needed scope | `403` with `insufficient_scope` |
| A record of another customer | `404`, if its existence is private |

The standard [allows `404` to hide a record that the caller may not see][rfc9110]. Then use it the same way for a record that is missing and one that belongs to someone else. If they differ, the difference tells the secret.

> [!check]
> A token is valid but lacks `payments:write`, and the request creates a refund. What is returned?
>
> - [ ] `401`
> - [x] `403`
> - [ ] `422`
>
> Logging in again with the same access does not help.

## Does this record belong to you?

> [!compare]
> Read one payment for the signed-in customer.
>
> - Load it by its id. Anyone who is logged in can read any payment:
>
>   ```java
>   payments.findById(paymentId)
>   ```
>
> - Make the owner part of the lookup. Another person's payment is not found:
>
>   ```java
>   payments.findByIdAndOwnerId(
>       paymentId, currentUser.id())
>   ```

The owner's id comes from the verified login. A `customer_id` in the path, the query or the body is only what the caller [claims][idor].

Look for every place where an id arrives, not only reads:

- **Lists.** Filter by the owner in the query, before any other filter.
- **Writes.** A refund or a delete needs the same check as a read.
- **Nested paths.** In `/customers/17/payments/82`, check that 17 is the caller and that 82 belongs to 17.
- **Ids inside a body.** A new payment with `"source_account_id": "5"` must use an account of the caller.

> [!check]
> Where does the owner's id come from?
>
> - [ ] A query parameter
> - [ ] The request body
> - [x] The verified login
>
> The caller can change everything else.

This has happened at large scale. In 2018, a signed-in user of the US Postal Service website [could look up other users' account details][usps], as a journalist reported. In 2019, document links at First American had numbers that followed each other and [needed no login at all][firstam], so both checks were missing.

## Prove it with a second user

With one test user, a missing ownership check is invisible. Every record that the test reads is its own.

> [!steps]
> 1. **Alice** creates a payment.
> 2. **Bob** asks for it. Expect `404`.
> 3. **Bob** tries to refund it. Expect `404`, and the payment unchanged.
> 4. **Nobody** asks for it, without a login. Expect `401`.

In Spring Security, rules on methods such as `@PreAuthorize` [work only after `@EnableMethodSecurity`][spring-method]. Without it they are ignored, so a test of the refusal is the only proof that a rule is there.

> [!check]
> Which test finds a missing ownership check?
>
> - [x] Bob asks for Alice's payment
> - [ ] Alice asks for her own payment
> - [ ] A request without a login
>
> Only a second signed-in user reaches the gap.

## Trade-offs and limits

- **`404` hides, and can confuse** an honest user who has a wrong link.
- **Signed tokens are checked without a database**, and are therefore [hard to take back](/lessons/statelessness) before they expire.
- **Random ids help, and are not access control.** Ids travel in links, emails and logs.
- **This lesson is a start.** Rate limits, password storage and more belong to security too.

> [!check]
> Payment ids are long random values. Do they replace the ownership check?
>
> - [ ] Yes
> - [x] No
> - [ ] Only over an encrypted connection
>
> Anyone who gets an id, from a link or a log, could read the record.

## Common mistakes

- Stopping at "logged in".
- Taking the user's id from the request.
- Checking reads, but not refunds or lists.
- Answering `403` for another person's record and `404` for a missing one.
- Putting keys into URLs or into a mobile app.
- Calling an API with an ID token.
- Testing with one user only.

## Summary

- Authentication says who. Authorization says what they may do.
- `401` for no valid credential, `403` for a refused action, `404` to hide a record.
- A bearer token works for its holder. Protect it.
- OAuth gives an app limited access without your password.
- Look up records by id **and** owner.
- Prove it with a second user.

## Exercises

1. Label each: "the password is correct", and "may refund payment 81".
2. Which status do you send for no token, an expired token and a missing scope?
3. Fix `payments.findById(id)` in an endpoint for customers.
4. Shop A uses its valid API key to ask for a payment of shop B. What is the answer?
5. A new payment has a `source_account_id` in its body. What must be checked?
6. An app wants to read a customer's payments without the customer's password. Which flow?
7. Write three tests for ownership.

### Answers

1. **Authentication**, then **authorization**.
2. **`401`**, **`401`** with `invalid_token`, and **`403`** with `insufficient_scope`.
3. `payments.findByIdAndOwnerId(id, currentUser.id())`, and `404` when nothing is found.
4. **`404`.** The key proves which application calls, not that the record is its own.
5. **That the account belongs to the caller.**
6. **The authorization code flow with PKCE.**
7. Bob reads Alice's payment and gets `404`. Bob refunds it, gets `404`, and the payment is unchanged. A request without a login gets `401`.

## References

All sources were opened on 30 December 2026.

**Standards**

- IETF: [HTTP Semantics, RFC 9110][rfc9110], [OAuth 2.0, RFC 6749][rfc6749], [Bearer Token Usage, RFC 6750][rfc6750], [PKCE, RFC 7636][rfc7636] and [OAuth 2.0 Security Best Current Practice, RFC 9700][rfc9700]
- OpenID Foundation: [OpenID Connect Core][oidc]

**Product documentation**

- Spring Security: [Method security][spring-method] and [JWT resource server][spring-jwt]

**Practice**

- OWASP: [Broken Object Level Authorization][bola], [Insecure Direct Object Reference Prevention][idor] and [REST Security][owasp-rest]
- KrebsOnSecurity: [The US Postal Service site][usps] and [First American][firstam]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Authentication Explained: Sessions, JWT & OAuth](https://www.youtube.com/watch?v=V8utm_77TEs), Anton Putra, 30 min
- [API Authentication Explained: Basic Auth, API Keys, JWT, OAuth](https://www.youtube.com/watch?v=NvSLPM8n5cM), Elegant Code, 5 min
- [API Authentication: JWT, OAuth2, and More](https://www.youtube.com/watch?v=xJA8tP74KD0), ByteMonk, 6 min

[rfc9110]: https://www.rfc-editor.org/rfc/rfc9110.html
[rfc6749]: https://www.rfc-editor.org/rfc/rfc6749.html
[rfc6750]: https://www.rfc-editor.org/rfc/rfc6750.html
[rfc7636]: https://www.rfc-editor.org/rfc/rfc7636.html
[rfc9700]: https://www.rfc-editor.org/rfc/rfc9700.html
[oidc]: https://openid.net/specs/openid-connect-core-1_0.html
[spring-method]: https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html
[spring-jwt]: https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html
[bola]: https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization
[idor]: https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html
[owasp-rest]: https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html
[usps]: https://krebsonsecurity.com/2018/11/usps-site-exposed-data-on-60-million-users/
[firstam]: https://krebsonsecurity.com/2019/05/first-american-financial-corp-leaked-hundreds-of-millions-of-title-insurance-records/
