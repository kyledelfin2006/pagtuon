# REST APIs module: source log

Every source that a lesson cites, with what it supports. The lessons link to the exact section next to each claim.

**All sources were opened and read on 2026-12-26.** The status of each RFC was checked with the RFC Editor, and the
status of each draft with the IETF Datatracker, on the same day.
On 2026-12-28, every cited claim was compared with its source, and MDN's page on `302` was added.
On 2026-12-30, RFC 7515 was added to lesson 3, and the pages behind its new parts were opened again. The sources behind the
new parts of lessons 1, 2 and 4 were opened on the same day.
The sources of lessons 5 to 7 were also opened on 2026-12-30. A script requested each link and searched the page for the
words behind the main claims. The list queries of lesson 5 were run on PostgreSQL 18. The Java in lessons 5 to 7 was not
compiled, and the status of these RFCs was not checked again.

The sources of lesson 0 were opened on 2027-01-01.

- **Standard:** published by the IETF. A lesson may say "must" or "should" because of it.
- **Registry:** an official list kept by IANA.
- **Origin:** the text that defined REST. Not a standard.
- **Draft:** unfinished work that can change or disappear.
- **Convention:** a company, project or author describing their own practice or advice.

## Lesson 0: HTTP basics

| Source | Kind | Supports |
|---|---|---|
| [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | Standard (Internet Standard) | Client and server as roles; parts of a URL and what is sent; methods and "safe"; a body in `GET`; header names; `Content-Type`, `Accept`, `Location` and `415`; what `https` protects; no secrets in a URL |
| [RFC 9112, HTTP/1.1](https://www.rfc-editor.org/rfc/rfc9112.html) | Standard (Internet Standard) | The four parts of a message, the empty line, `Host`, and that the words after a status code don't count |
| [RFC 3986, URI Generic Syntax](https://www.rfc-editor.org/rfc/rfc3986.html) | Standard (Internet Standard) | The names of the parts of a URL |
| [RFC 5789, PATCH](https://www.rfc-editor.org/rfc/rfc5789.html) and [RFC 10008, QUERY](https://www.rfc-editor.org/rfc/rfc10008.html) | Standard (Proposed Standard) | What the two methods are for |
| [RFC 10025, Cookies](https://www.rfc-editor.org/rfc/rfc10025.html) | Standard (Proposed Standard, December 2026) | `Set-Cookie` and `Cookie`. It replaces RFC 6265 |
| [RFC 9849, Encrypted Client Hello](https://www.rfc-editor.org/rfc/rfc9849.html) | Standard (Proposed Standard) | The host can be seen while a connection is set up, unless this is used |
| MDN: [fetch()](https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch) and [Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) | Convention | `fetch` doesn't fail on `404`, sends text as plain text, and refuses a body in `GET`. All three were also run in Node.js |
| [Chrome, Network panel](https://developer.chrome.com/docs/devtools/network/reference) | Convention | The names of the tabs |
| [curl manual](https://curl.se/docs/manpage.html) | Convention | `-v`, `-d` and `--json` |
| [37signals, 2005](https://signalvnoise.com/archives2/google_web_accelerator_hey_not_so_fast_an_alert_for_web_app_designers) | Convention (the company's own account) | Links that deleted pages. The post blames Google's tool. That `GET` must be safe comes from RFC 9110 |
| [WalletConnect, 2023](https://status.walletconnect.com/incidents/gxx0g5nmjqwm) | Convention (the company's own account) | A wrong `Content-Type` caused the second outage of about an hour, and not the first one |

No study of how beginners misread HTTP messages was found, so the lesson calls `Content-Type` and `Accept` "easy to mix up"
and gives no number. The messages about payees are invented.

## Lesson 1: Resource-oriented design

| Source | Kind | Supports |
|---|---|---|
| [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | Standard (Internet Standard) | What a resource and a representation are; meaning of each method; `201` and `Location`; `PUT` or `POST` to create; safe methods; case-sensitive paths; sensitive data in URIs; `Accept`, `q` and `Vary` |
| [RFC 3986, URI Generic Syntax](https://www.rfc-editor.org/rfc/rfc3986.html) | Standard (Internet Standard) | What the path and the query are for |
| [RFC 5789, PATCH](https://www.rfc-editor.org/rfc/rfc5789.html) | Standard (Proposed Standard) | `PATCH` needs a format that describes changes |
| [RFC 7396, JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7396.html) | Standard (Proposed Standard) | An example of such a format |
| [RFC 8288, Web Linking](https://www.rfc-editor.org/rfc/rfc8288.html) | Standard (Proposed Standard) | The `Link` header |
| [RFC 10008, QUERY](https://www.rfc-editor.org/rfc/rfc10008.html) | Standard (Proposed Standard, June 2026) | Why `QUERY` exists and what it is for |
| [RFC 3339, Date and Time on the Internet](https://www.rfc-editor.org/rfc/rfc3339.html) | Standard (Proposed Standard) | The format for times |
| [RFC 8259, JSON](https://www.rfc-editor.org/rfc/rfc8259.html) | Standard (Internet Standard) | Programs agree on whole numbers only up to 2^53 - 1. The rounded id was also run in Node.js |
| [IANA Link Relations](https://www.iana.org/assignments/link-relations/link-relations.xhtml) | Registry | `next` is a registered name |
| [Fielding's dissertation, chapter 5](https://roy.gbiv.com/pubs/dissertation/rest_arch_style.htm) | Origin | A resource is a concept with a changing value |
| [Fielding, REST APIs must be hypertext-driven](https://roy.gbiv.com/untangled/2008/rest-apis-must-be-hypertext-driven) | Origin | An API without hypermedia should not be called REST |
| [Fowler, Richardson Maturity Model](https://martinfowler.com/articles/richardsonMaturityModel.html) | Convention | The four levels, and that they do not define REST |
| Google [AIP-121](https://google.aip.dev/121), [122](https://google.aip.dev/122), [136](https://google.aip.dev/136), [158](https://google.aip.dev/158), [216](https://google.aip.dev/216) | Convention | Not mirroring the database; plural camelCase names; `:verb` actions; opaque page tokens, and paging from the start; no direct changes of state |
| [Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md) | Convention | URL pattern and casing; `:action`; opaque ids; items skipped or repeated across pages |
| [Microsoft, Web API design](https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design) | Convention | Nesting no deeper than collection, item, collection |
| [Microsoft, Chatty I/O](https://learn.microsoft.com/en-us/azure/architecture/antipatterns/chatty-io/) | Convention | Many small resources cause many requests |
| [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/) | Convention | Plural, kebab-case, verb-free names; nesting limits; ids that reveal data; avoiding actions; money as an amount and a currency; `sort`; cursors; hypermedia not recommended |
| Stripe API: [Refunds](https://docs.stripe.com/api/refunds/create), [Cancel a PaymentIntent](https://docs.stripe.com/api/payment_intents/cancel) | Convention | A refund as a resource; `/cancel` as a last segment; plural snake_case paths |
| [Stripe, Supported currencies](https://docs.stripe.com/currencies) | Convention | Amounts in the smallest unit |
| [Winand, No offset](https://use-the-index-luke.com/no-offset) | Convention | Why offset paging gets slow |

## Lesson 2: HTTP status codes

| Source | Kind | Supports |
|---|---|---|
| [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | Standard (Internet Standard) | The classes; unknown codes; the meaning of every code except those below; `Allow`, `Location`, `Retry-After` and `WWW-Authenticate`; explaining errors |
| [RFC 9110 errata](https://www.rfc-editor.org/errata/rfc9110) | Standard (verified erratum 7109) | `308` must not change the method |
| [RFC 6585, Additional Status Codes](https://www.rfc-editor.org/rfc/rfc6585.html) | Standard (Proposed Standard) | `428` and `429` |
| [RFC 8297, Early Hints](https://www.rfc-editor.org/rfc/rfc8297.html) | Standard (Proposed Standard; first published as Experimental) | `103` |
| [RFC 9457, Problem Details](https://www.rfc-editor.org/rfc/rfc9457.html) | Standard (Proposed Standard) | The error format and the rules for each member; an example that lists several mistakes |
| [IANA Status Code Registry](https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml) | Registry | Every code and its official name |
| [Google error codes](https://github.com/googleapis/googleapis/blob/master/google/rpc/code.proto) | Convention | `400` for invalid fields |
| [Google AIP-211](https://google.aip.dev/211) | Convention | `403` instead of `404`, and why |
| [Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md) | Convention | `400` when validation fails |
| [Azure, Considerations for Service Design](https://github.com/microsoft/api-guidelines/blob/vNext/azure/ConsiderationsForServiceDesign.md) | Convention | `409` for state problems |
| [Microsoft, Asynchronous Request-Reply](https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply) | Convention | `202` with a place to check the status |
| [Stripe errors](https://docs.stripe.com/api/errors) | Convention | `400` for bad parameters; `402` for valid requests that fail |
| [GitHub, Troubleshooting the REST API](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api) | Convention | `404` for private repositories; `422` for validation |
| [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/) | Convention | `400` also for business rules; advice against `422` |
| [PayPal API responses](https://developer.paypal.com/api/rest/responses/) | Convention | `422` for business rules |
| [Adyen refusal reasons](https://docs.adyen.com/development-resources/refusal-reasons) | Convention | `200` for refused payments |
| [OWASP REST Security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) | Convention | No technical details in errors |
| MDN: [301](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/301), [302](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/302), [402](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/402) | Convention | Browsers change `POST` to `GET`; `402` has no standard use |
| [MDN, fetch()](https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch) | Convention | An error status isn't a failure for `fetch` |

## Lesson 3: Statelessness

| Source | Kind | Supports |
|---|---|---|
| [Fielding's dissertation, chapter 5](https://roy.gbiv.com/pubs/dissertation/rest_arch_style.htm) and [chapter 6](https://roy.gbiv.com/pubs/dissertation/evaluation.htm) | Origin | The constraint, its gains and costs; cookies conflict with REST |
| [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | Standard (Internet Standard) | Each message can be understood on its own |
| [RFC 9111, HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111.html) | Standard (Internet Standard) | Shared caches and `Authorization` |
| [RFC 6265, Cookies](https://www.rfc-editor.org/rfc/rfc6265.html) | Standard (Proposed Standard) | What cookies are for; session ids; automatic sending and CSRF |
| [RFC 6750, Bearer Tokens](https://www.rfc-editor.org/rfc/rfc6750.html) | Standard (Proposed Standard) | Whoever holds a token can use it; TLS; one hour or less; `401` and `403` |
| [RFC 7009, Token Revocation](https://www.rfc-editor.org/rfc/rfc7009.html) | Standard (Proposed Standard) | Revoking self-contained tokens costs state or communication |
| [RFC 7515, JSON Web Signature](https://www.rfc-editor.org/rfc/rfc7515.html) | Standard (Proposed Standard) | The three parts of a signed token. The lesson's token and both signatures were calculated |
| [RFC 7519, JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519.html) | Standard (Proposed Standard) | The fields are optional; `exp`, and a few minutes of slack for clocks |
| [RFC 7662, Token Introspection](https://www.rfc-editor.org/rfc/rfc7662.html) | Standard (Proposed Standard) | Asking the login server; cached answers |
| [RFC 8725, JWT Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725.html) | Standard (Best Current Practice) | Checking the algorithm, issuer and audience |
| [RFC 9700, OAuth 2.0 Security](https://www.rfc-editor.org/rfc/rfc9700.html) | Standard (Best Current Practice) | No tokens in URIs; refresh token rotation |
| [draft-ietf-httpbis-rfc6265bis](https://datatracker.ietf.org/doc/draft-ietf-httpbis-rfc6265bis/), [draft-ietf-oauth-rfc8725bis](https://datatracker.ietf.org/doc/draft-ietf-oauth-rfc8725bis/) | Draft | Only that replacements for RFC 6265 and RFC 8725 are close to publication |
| [Twelve-Factor App, Processes](https://12factor.net/processes) | Convention | Stateless processes; sessions in a shared store; restarts wipe memory; memory as a brief cache |
| OWASP: [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [JSON Web Token](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html), [REST Security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) | Convention | Token storage; logging out on the server; server sessions for traditional apps; JWTs are readable; not trusting state from the client; shared secrets and key pairs; idle and absolute time limits |
| [AWS load balancer stickiness](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html) | Convention | A customer moves when their server fails |
| [Microsoft, Design to scale out](https://learn.microsoft.com/en-us/azure/architecture/guide/design-principles/scale-out) | Convention | More servers do not help a slow database |
| Token lifetimes: [Okta](https://developer.okta.com/docs/api/openapi/okta-oauth/guides/overview/), [Microsoft Entra](https://learn.microsoft.com/en-us/entra/identity-platform/configurable-token-lifetimes), [Auth0](https://auth0.com/docs/secure/tokens/access-tokens) | Convention | Default lifetimes |

## Lesson 4: Idempotency

| Source | Kind | Supports |
|---|---|---|
| [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | Standard (Internet Standard) | Safe and idempotent methods; automatic retries; `Retry-After`; `ETag`, `If-Match`, `If-None-Match`; lost updates |
| [RFC 5789, PATCH](https://www.rfc-editor.org/rfc/rfc5789.html) | Standard (Proposed Standard) | `PATCH` is neither safe nor idempotent |
| [RFC 6585, Additional Status Codes](https://www.rfc-editor.org/rfc/rfc6585.html) | Standard (Proposed Standard) | `428` |
| [RFC 6902, JSON Patch](https://www.rfc-editor.org/rfc/rfc6902.html) and [RFC 7396, JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7396.html) | Standard (Proposed Standards) | The two `PATCH` examples |
| [RFC 10008, QUERY](https://www.rfc-editor.org/rfc/rfc10008.html) | Standard (Proposed Standard, June 2026) | `QUERY` is new |
| [IANA Method Registry](https://www.iana.org/assignments/http-methods) | Registry | Which methods are safe and idempotent |
| [Idempotency-Key header, draft 09](https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header-09) | Draft (2026-11-21) | Header format, reuse, expiry, fingerprints, suggested status codes, risks |
| AWS: [Making retries safe](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), [Timeouts, retries and backoff](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/), [Exponential backoff and jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) | Convention | Saving the key and the change together; timeouts mean "unknown"; backoff, jitter and the 243 calls |
| [Google AIP-194](https://google.aip.dev/194) and [Cloud Storage retries](https://docs.cloud.google.com/storage/docs/retry-strategy) | Convention | Two different answers to "which errors may be retried?" |
| Stripe: [Idempotent requests](https://docs.stripe.com/api/idempotent_requests), [API v2](https://docs.stripe.com/api-v2-overview), [Error handling](https://docs.stripe.com/error-low-level), [Webhooks](https://docs.stripe.com/webhooks) | Convention | How long keys last; replaying a `500`; duplicate events |
| [Adyen, API idempotency](https://docs.adyen.com/development-resources/api-idempotency/) | Convention | Keys last 7 to 14 days |
| [PayPal, Idempotency](https://developer.paypal.com/api/rest/reference/idempotency/) | Convention | Repeats return the latest status |
| [PostgreSQL, INSERT](https://www.postgresql.org/docs/current/sql-insert.html) | Convention (product documentation) | `ON CONFLICT DO NOTHING RETURNING`. The lesson's SQL was also run on PostgreSQL 18 |
| [PostgreSQL, Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html) | Convention (product documentation) | A waiting `UPDATE` checks its condition again. Also run on PostgreSQL 18 |
| [MDN, crypto.randomUUID()](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID) | Convention | A random key in the browser, only over HTTPS |
| [Leach, Implementing Stripe-like idempotency keys](https://brandur.org/idempotency-keys) | Convention (personal article, 2017) | Working in stages when another company is called |

## Lesson 5: Lists that don't blow up

| Source | Kind | Supports |
|---|---|---|
| [RFC 8288, Web Linking](https://www.rfc-editor.org/rfc/rfc8288.html) | Standard | The `Link` header and `next` |
| [WHATWG URL Standard](https://url.spec.whatwg.org/) | Standard (WHATWG) | `+` is read as a space |
| [AIP-158, Pagination](https://google.aip.dev/158) | Convention | Lowering a large page size; opaque tokens; authorization on every page |
| [PostgreSQL, LIMIT and OFFSET](https://www.postgresql.org/docs/18/queries-limit.html) | Convention (product documentation) | Skipped rows are computed; a unique order is needed |
| [PostgreSQL, Row comparisons](https://www.postgresql.org/docs/18/functions-comparisons.html) | Convention (product documentation) | Comparing a row of values |
| [Stripe, Pagination](https://docs.stripe.com/api/pagination) | Convention | Default 10, maximum 100 |
| [GitHub, List repository issues](https://docs.github.com/en/rest/issues/issues) | Convention | Default 30, maximum 100 |
| [OWASP API4:2023](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption) | Convention | Unlimited page sizes as a risk |
| [OWASP, SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html) | Convention | Column names and order chosen in code |

## Lesson 6: Errors people can act on

| Source | Kind | Supports |
|---|---|---|
| [RFC 9457, Problem Details](https://www.rfc-editor.org/rfc/rfc9457.html) | Standard | Members, `about:blank`, extensions, the validation example |
| [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | Standard | `400`, `422`, `401` with `WWW-Authenticate`, `404` to hide |
| [Spring, Error responses](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html) | Convention (product documentation) | `ProblemDetail` and its base handler |
| [Spring, Validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html) | Convention (product documentation) | Two validation exceptions |
| [Spring Boot 4.2.1, ErrorProperties](https://raw.githubusercontent.com/spring-projects/spring-boot/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/web/ErrorProperties.java) | Convention (source code) | Stack trace and message are off by default |
| [OWASP, Error Handling](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html) | Convention | No technical details in responses |
| [OWASP, REST Security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) | Convention | No secrets in logs or URLs; what API keys do not do |
| [OWASP, Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) | Convention | The same answer for known and unknown accounts |
| [Shopware advisory](https://github.com/shopware/shopware/security/advisories/GHSA-gqc5-xv7m-gcjq) | Convention (advisory) | Error codes that revealed accounts |

## Lesson 7: Who's asking, and what can they do?

| Source | Kind | Supports |
|---|---|---|
| [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | Standard | `400`, `422`, `401` with `WWW-Authenticate`, `404` to hide |
| [RFC 6749, OAuth 2.0](https://www.rfc-editor.org/rfc/rfc6749.html) | Standard | The four roles; client credentials |
| [RFC 6750, Bearer tokens](https://www.rfc-editor.org/rfc/rfc6750.html) | Standard | Bearer tokens and their error names |
| [RFC 7636, PKCE](https://www.rfc-editor.org/rfc/rfc7636.html) | Standard | PKCE |
| [RFC 9700, OAuth security](https://www.rfc-editor.org/rfc/rfc9700.html) | Best Current Practice | PKCE, password grant, implicit flow |
| [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html) | Standard (OpenID Foundation) | Login and ID tokens |
| [Spring Security, Method security](https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html) | Convention (product documentation) | `@EnableMethodSecurity` |
| [Spring Security, JWT resource server](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html) | Convention (product documentation) | The audience check is not on by default |
| [OWASP API1:2023](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization) | Convention | Object level authorization |
| [OWASP, IDOR Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html) | Convention | Scoping lookups to the signed-in user |
| [OWASP, REST Security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) | Convention | No secrets in logs or URLs; what API keys do not do |
| [KrebsOnSecurity, USPS](https://krebsonsecurity.com/2018/11/usps-site-exposed-data-on-60-million-users/) | Convention (journalism, one source) | The 2018 incident |
| [KrebsOnSecurity, First American](https://krebsonsecurity.com/2019/05/first-american-financial-corp-leaked-hundreds-of-millions-of-title-insurance-records/) | Convention (journalism) | The 2019 incident |

## Videos

Each lesson ends its references with two or three videos, for learners who like to watch. They are **further viewing, not
sources**: no claim in a lesson may rest on one. The closest match to the lesson comes first, then the shorter ones.

- The links, titles, channels and lengths were checked on YouTube on 2026-12-31. **Nobody has reviewed what the videos say
  yet.** They were matched to the lessons by title and description. The three of lesson 0 were checked the same way on
  2027-01-01.
- Two proposed videos were left out: a [Django pagination guide](https://www.youtube.com/watch?v=G4WqhQFHujY), because YouTube
  detects its speech as Telugu, and an [error handling guide](https://www.youtube.com/watch?v=G_HZtL8BpCA) about catching
  errors in React, while lesson 6 is about designing error responses.
- They are links, because the site's Content Security Policy blocks embedded players and pictures from other sites.

## Recheck these first

| What | Why |
|---|---|
| RFC 6265 in lesson 3 | RFC 10025 replaced it in December 2026. Lesson 0 uses the new one |
| RFC 8725 | Its replacement was in the RFC Editor's queue |
| The Idempotency-Key draft | It can change, and expires on 2027-05-25 |
| `QUERY` | Support in frameworks, proxies and browsers was not researched |
| Company figures, such as token and key lifetimes and page sizes | They change without notice |
| The Java in lessons 5 to 7 | It was not compiled |
