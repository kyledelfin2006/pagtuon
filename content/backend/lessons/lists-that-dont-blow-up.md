# Lists that don't blow up

**After this lesson you can:**

- set a default and a maximum page size
- page with a cursor that survives new and deleted rows
- tell a client whether there are more results
- filter through query parameters
- sort only by the fields that you allow

**Before you start:** know how to filter, sort and paginate a collection. [Resource-oriented design](/lessons/resource-oriented-design) shows it.

## The essentials

Ate Liza owns a busy shop. She writes: "The payment screen never loads." The app asks for `GET /payments`, and the server answers with **every** payment that she ever received. Last year that was a short list.

A list that grows needs a limit, even when nobody asks for one:

- **A default size.** A request without `limit` gets one page, here 20 items.
- **A maximum size.** Here 100. A larger request gets 100.
- **A way to continue.** The response links to the next page.

```http
GET /payments?limit=2 HTTP/1.1
Host: api.example.com
```

```http
HTTP/1.1 200 OK
Content-Type: application/json
Link: </payments?limit=2&cursor=q7Zt9KfX2m>; rel="next"

{ "items": [{ "id": "84" }, { "id": "83" }] }
```

The `cursor` marks where to continue. As [lesson 1](/lessons/resource-oriented-design) showed, a cursor keeps its place when new payments arrive, and an offset does not.

Clients also filter and sort through the query, such as `?status=failed&sort=-created_at`. When a name or a value is not one that you know, answer `400`. Don't guess.

> [!key idea]
> **The server decides how much it returns.** A client can ask for less, never for everything.

That is enough for the quick check. The rest of the lesson builds each part.

## A limit on every list

Decide what happens to every value that can arrive, and write it in your documentation:

| Request | Answer |
|---|---|
| No `limit`, or `limit=0` | 20 items |
| `limit=50` | 50 items |
| `limit=500` | 100 items |
| `limit=-5` or `limit=ten` | `400` |

The numbers 20 and 100 are this lesson's choice, not a standard. Real APIs are close: [Stripe returns 10 by default and at most 100][st-page], and [GitHub's list of issues returns 30 and at most 100][gh-issues]. Google's guidelines say to [lower a value that is too large, and to refuse a negative one][aip158].

> [!compare]
> A client asks for 500, and the maximum is 100.
>
> - Refuse it. The client learns at once that it asked for too much:
>
>   ```text
>   GET /payments?limit=500
>   400, "limit" may be at most 100
>   ```
>
> - Lower it. Old clients keep working, but they get less than they asked for:
>
>   ```text
>   GET /payments?limit=500
>   200, 100 items and a next link
>   ```

Both can be right. If you lower the value, clients **must not** read "fewer than I asked for" as "that was all". Only a missing next link says so.

A maximum protects more than one screen. A request for a million rows takes memory and time on the server and in the database. OWASP lists this as [unrestricted resource consumption][api4].

> [!caution]
> Frameworks have their own maximum, and it may be far higher than you want. Set it yourself, and test a request above it.

> [!check]
> You ask for `limit=500`, the maximum is 100, and 100 items arrive. How do you know whether there are more?
>
> - [ ] Fewer than 500 came, so there are no more
> - [x] Look for the next link
> - [ ] Ask again with `limit=1000`
>
> The server lowered the limit, so the number of items says nothing.

## Continue after the last row

A cursor works only if every row has **one** place in the order. Times are not enough, because two payments can have the same `created_at`:

| id | created_at |
|---|---|
| 1 | 10:00 |
| 2 | 10:01 |
| 3 | 10:02 |
| 4 | 10:03 |
| 5 | 10:03 |
| 6 | 10:04 |

Read newest first, two at a time. Page 1 is 6 and 5, and payment 5 shares its time with payment 4.

> [!steps]
> 1. **Continue after the time only.** `WHERE created_at < '10:03'` gives 3 and 2. Payment 4 is never shown.
> 2. **Add a tie-breaker.** Sort by `created_at` and then by `id`, which is unique.
> 3. **Compare both together.** PostgreSQL compares a [row of values from left to right][pg-row]:
>
>    ```sql
>    SELECT id, created_at, amount
>    FROM payments
>    WHERE (created_at, id) < ('2026-12-01 10:03', 5)
>    ORDER BY created_at DESC, id DESC
>    LIMIT 2;
>    ```
>
> 4. **You get 4 and 3.** Nothing is skipped and nothing repeats.

The sort columns should be `NOT NULL`, because a comparison with `NULL` is [neither true nor false][pg-row]. An index on `(created_at, id)` lets the database jump to the place instead of reading everything before it. [Why is it slow?](/lessons/why-is-it-slow) explains how.

An offset has no such jump. [The skipped rows still have to be computed][pg-limit], so page 5,000 costs far more than page 1.

A `LIMIT` without a unique order is not safe for any kind of paging, because [the database may return the rows in any order][pg-limit].

> [!check]
> Two payments have the same `created_at`, and a page ends between them. What stops one from being skipped?
>
> - [x] Sorting and comparing by `created_at` and `id`
> - [ ] A larger page
> - [ ] An offset
>
> The id gives each row one place. A larger page only moves the problem.

## What goes inside a cursor

The server writes the cursor, and the client only sends it back. Inside is whatever the server needs to continue, for example:

```json
{ "after_created_at": "2026-12-01T10:03:00Z", "after_id": "5", "status": "failed" }
```

The server encodes it into text that is safe in a URL, and signs or encrypts it if a change would matter. Google's guidelines ask for cursors that are [opaque to the client][aip158]. Encoding alone, such as Base64, hides nothing: anyone can read it and change it.

- **Store the sort values, not only an id.** If the row with that id is deleted, the values still say where to continue.
- **Tie it to the filters.** A cursor made for failed payments means nothing for another list.
- **Check it like any input.** A broken or changed cursor gets `400`, not `500`.
- **It gives no access.** The server still [checks who is asking][aip158] for every page.

> [!check]
> A client changes `status` but sends the old cursor. What should the server do?
>
> - [ ] Ignore the new filter
> - [ ] Start at page 1 without saying so
> - [x] Refuse with `400`
>
> The position belongs to the old list. Guessing would give a result that looks right and isn't.

## Telling the client there is more

The `Link` header with [`rel="next"`][rfc8288] is one way. A field in the body is another:

```json
{ "items": [], "next_cursor": "q7Zt9KfX2m" }
```

Pick one and use it for every list. Leave it out on the last page, and let clients follow the link as it is instead of building URLs.

To know whether there is a next page, **read one row more than you need**. For a page of 20, ask the database for 21. If 21 come back, return 20 and add the link.

A total such as "8,431 results" needs a second query that counts every matching row. Offer it only when people need it, and consider an estimate.

> [!check]
> How can the server know that a next page exists, without counting every row?
>
> - [x] It reads one row more than the page needs
> - [ ] It compares the page with page 1
> - [ ] It asks the client
>
> The extra row proves that there is more. It is not sent.

## Filtering through query parameters

Each filter is one parameter:

```http
GET /payments?status=failed&customer_id=17&created_after=2026-12-01T00:00:00%2B08:00 HTTP/1.1
Host: api.example.com
```

No standard defines these names, so write yours down and keep them the same on every list.

The `%2B` is important. In a query string, many servers [read `+` as a space][whatwg]. A time zone sent as `+08:00` then arrives as ` 08:00`. Encode it as `%2B`.

- Check every value: its type, its length and its range.
- Refuse unknown parameters, so that a typing mistake is found early.
- Send the same filters with every page. The next link already does.
- A filter narrows what the caller may see. It never widens it: `customer_id=18` must not show another customer's payments. [Who's asking, and what can they do?](/lessons/whos-asking) comes back to this.

> [!check]
> Why send `+08:00` in a query as `%2B08:00`?
>
> - [ ] A query can't hold a colon
> - [x] The server may read `+` as a space
> - [ ] It makes the URL shorter
>
> The server would receive ` 08:00`, which is not a time zone.

## Sorting only by what you allow

`?sort=-created_at` reaches your code as text. It must never become part of the SQL text, because a user controls it.

A placeholder does not help here. A placeholder stands for a **value**, not for a column name or for `DESC`. In PostgreSQL, `ORDER BY ?` with the value `'id DESC'` runs without an error and sorts by nothing useful. OWASP's advice for names is to [choose them in your own code][owasp-sqli].

```java
Sort sortFrom(String parameter) {
    return switch (parameter) {
        case "-created_at" -> Sort.by("createdAt", "id").descending();
        case "-amount"     -> Sort.by("amount", "id").descending();
        default -> throw ApiException.badRequest("INVALID_SORT", "Unknown sort");
    };
}
```

`ApiException` stands for however your code reports a client's mistake. Three things happen here:

- Only listed values work.
- The column names come from your code, not from the request.
- `id` is added every time, so the order stays unique.

Allow only sorts that an index can serve. Every new one is a promise that it stays fast.

> [!check]
> Why can't the value of `?sort=` go into `ORDER BY` through a placeholder?
>
> - [ ] It would be too slow
> - [ ] The database refuses every text there
> - [x] A placeholder is a value, not a column name or `DESC`
>
> Turn the request into names that your own code holds.

## Trade-offs and limits

- **Offset is fine for small, stable lists.** It is simple, and a user can jump to page 50.
- **A cursor only goes on from where it is.** "Page 50" has no meaning.
- **A cursor is not a snapshot.** A row whose sort value changes between two pages can be seen twice or missed.
- **A page limit is not a rate limit.** A client can still ask for one page a thousand times a second.

> [!check]
> A screen must jump to page 50 of a small list that rarely changes. What fits?
>
> - [x] An offset
> - [ ] A cursor
> - [ ] No pages
>
> A cursor continues from a place. It can't jump ahead.

## Common mistakes

- Having no maximum.
- Reading "fewer than I asked for" as the end.
- Sorting by a column with equal values and no tie-breaker.
- Letting clients build or edit cursors.
- Ignoring `?stauts=failed` in silence.
- Joining a sort field into SQL text.
- Adding pages after clients depend on the full list.

## Summary

- Every list has a default and a maximum.
- The next link says whether there is more.
- A keyset cursor uses a unique order and continues after the last row.
- A cursor is opaque, checked, and gives no access.
- Filters and sorts come from a list that your code owns.
- Refuse what you don't understand.

## Exercises

All of them use `GET /payments`, with a default of 20 and a maximum of 100.

1. No `limit` is sent. How many items come back?
2. What do `limit=1000` and `limit=-5` give?
3. The last payment of a page is from 10:03 and has the id 4. Write the query for the next 20, newest first.
4. Page 1 shows payments 6 and 5. Payment 6 is deleted, and page 2 asks with `offset=2`. Which payment is missed?
5. The row that a cursor points at is deleted. Does paging break?
6. You allow sorting by `created_at` and `amount`, newest or largest first. What happens to `sort=password`?
7. An export reads all payments with offsets, newest first, while new payments arrive. What goes wrong, and what fixes it?

### Answers

1. **20**, the default.
2. **100 items**, and **`400`**.
3. `SELECT * FROM payments WHERE (created_at, id) < ('2026-12-01 10:03', 4) ORDER BY created_at DESC, id DESC LIMIT 20;`
4. **Payment 4.** The list is now 5, 4, 3, 2, 1, so `offset=2` starts at 3.
5. **Not if the cursor holds the sort values.** It can break if the cursor holds only an id and the server looks that row up.
6. **`400`.** Only the two listed sorts work, and `id` is added to each.
7. **Rows repeat**, because new payments push older ones to later pages, so sums come out too high. Page with a keyset cursor. It is still not a snapshot.

## References

All sources were opened on 30 December 2026.

**Standards and guidelines**

- IETF: [Web Linking, RFC 8288][rfc8288]
- WHATWG: [application/x-www-form-urlencoded parsing][whatwg]
- Google: [AIP-158, Pagination][aip158]

**Product documentation**

- PostgreSQL: [LIMIT and OFFSET][pg-limit] and [Row and array comparisons][pg-row]
- Stripe: [Pagination][st-page]
- GitHub: [List repository issues][gh-issues]

**Practice**

- OWASP: [Unrestricted Resource Consumption][api4] and [SQL Injection Prevention][owasp-sqli]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [Web API Pagination: Offset-based vs Cursor-based](https://www.youtube.com/watch?v=WUICbOOtAic), Ambient Coder, 11 min
- [How to implement Filtering, Sorting, and Paging in ASP.NET Core REST API](https://www.youtube.com/watch?v=9a0ppipDOgI), Biswa Ranjan, 11 min, uses ASP.NET

[rfc8288]: https://www.rfc-editor.org/rfc/rfc8288.html
[whatwg]: https://url.spec.whatwg.org/#urlencoded-parsing
[aip158]: https://google.aip.dev/158
[pg-limit]: https://www.postgresql.org/docs/18/queries-limit.html
[pg-row]: https://www.postgresql.org/docs/18/functions-comparisons.html#ROW-WISE-COMPARISON
[st-page]: https://docs.stripe.com/api/pagination
[gh-issues]: https://docs.github.com/en/rest/issues/issues#list-repository-issues
[api4]: https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption
[owasp-sqli]: https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
