# HTTP basics

**After this lesson you can:**

- read a request and a response line by line
- take a URL apart, and say which parts reach the server
- pick a method for reading, creating, changing and removing
- say what the common headers are for
- tell an error answer from no answer at all
- look at the real messages in your browser

**Before you start:** you need no other lesson. It helps to have seen JSON, such as `{"name":"Ana"}`.

## The essentials

Apps and servers talk in messages. The app sends a **request**, and the server sends back a **response**. **HTTP** is the set of rules for what those messages look like.

> [!example]
> A customer adds Ana to her list of payees. Her app sends this:
>
> ```http
> POST /payees HTTP/1.1
> Host: api.example.com
> Content-Type: application/json
> Content-Length: 14
>
> {"name":"Ana"}
> ```
>
> The server answers:
>
> ```http
> HTTP/1.1 201 Created
> Location: /payees/7
> Content-Type: application/json
> Content-Length: 21
>
> {"id":7,"name":"Ana"}
> ```

> [!definition]
> Both have the same four parts:
>
> | Part | In the request | In the response |
> |---|---|---|
> | First line | The **method** and the path: what to do, and to what | The **status code**: how it went |
> | **Headers** | Facts about the request, one on each line | Facts about the response |
> | An empty line | The headers end here | The headers end here |
> | **Body** | The data, if there is any | The data, if there is any |

- **`GET`** reads. It should not change anything that matters. **`POST`** sends data to be processed, for example to create something.
- **`Content-Type`** says what the body of *this* message is. Here it is JSON.
- A code that starts with **2** means that it worked, **4** that something is wrong with the request, and **5** that the server failed.

> [!key idea]
> **An error is still an answer.** `404` means that a server got your request and replied. When nothing answers, there is no status code at all. So ask first: is there a status code?

That is enough for the quick check. The rest of the lesson goes through each part.

## Clients and servers

The program that sends the request is the **client**. The program that answers is the **server**. These are [roles, not machines][9110-client]. A browser, a phone app and a command in a terminal can all be clients.

One program can have both roles. When the app asks your API to pay, your API is the server. When your API then asks the bank, it is the client:

```text
app  ──request──▶  your API  ──request──▶  bank
app  ◀─response──  your API  ◀─response──  bank
```

Two things follow from the rules:

- **The client starts.** A server answers requests. It can't call the app on its own in this kind of exchange.
- **Every request stands alone.** The server should be able to [understand it without the ones before it][9110-client]. [Statelessness](/lessons/statelessness) shows what goes wrong otherwise.

> [!check]
> Your API asks the bank whether a transfer arrived. What is your API in that conversation?
>
> - [x] The client
> - [ ] The server
> - [ ] The browser
>
> It sends the request, so it is the client here. To the phone app, the same program is the server.

## What is in a URL

A URL says where to go and what to ask for:

```text
https://api.example.com:443/payees/7?show=history#latest
```

| Part | Here | What it is for |
|---|---|---|
| Scheme | `https` | How to talk. `https` is HTTP through an encrypted connection |
| Host | `api.example.com` | Which server |
| Port | `443` | Which door of that server. You can leave it out: [`443` is the default for `https`][9110-https], and [`80` for `http`][9110-http] |
| Path | `/payees/7` | Which thing |
| Query | `show=history` | More detail, often as `name=value` |
| Fragment | `latest` | A place inside the page |

Three details surprise people:

- **The fragment [stays in the browser][9110-target].** The server never sees what comes after `#`.
- **Capital letters count after the host.** `API.example.com` is the same host, but [`/Payees` and `/payees` are two different paths][9110-compare].
- **A URL isn't private.** It ends up in [bookmarks, on screens and in the logs of servers][9110-sensitive]. Never put a password or a key in it, even with `https`.

You will also hear the word **URI**. That is the name in the standards, and for this lesson it means the same.

> [!check]
> Someone opens `https://api.example.com/help?lang=en#refunds`. What reaches the server?
>
> - [ ] `/help`
> - [x] `/help?lang=en`
> - [ ] `/help?lang=en#refunds`
>
> The query is sent. The fragment is only for the browser, which uses it to scroll to the right place.

## A request, line by line

Here is the request from the start again:

> [!steps]
> 1. **The first line.** The method, the path with its query, and the version of HTTP:
>
>    ```http
>    POST /payees HTTP/1.1
>    ```
>
> 2. **The headers.** Each is a name, a colon and a value. `Host` [must always be there][9112-host] in this version, because one machine can serve many names:
>
>    ```http
>    Host: api.example.com
>    Content-Type: application/json
>    Content-Length: 14
>    ```
>
> 3. **The empty line.** It [is there even when no body follows][9112-message]. Without it, nobody could tell where the headers end.
> 4. **The body.** `Content-Length` says how long it is, [in bytes][9110-length]. Your tools count that for you:
>
>    ```json
>    {"name":"Ana"}
>    ```

Reading needs no body, so that kind of request is short:

```http
GET /payees/7 HTTP/1.1
Host: api.example.com
Accept: application/json
```

> [!example]
> This text form is HTTP/1.1. The newer versions, HTTP/2 and HTTP/3, [pack the same parts][9110-versions] in a form that only programs can read. Methods, status codes and headers keep their meaning. That is why your browser may show `:method` and `:path` in place of a first line.

> [!check]
> In which part of the request is the name of the new payee?
>
> - [ ] The first line
> - [ ] The headers
> - [x] The body
>
> The first line says what to do and where, and the headers describe the message. The data itself is in the body.

## A response, line by line

```http
HTTP/1.1 201 Created
Location: /payees/7
Content-Type: application/json
Content-Length: 21

{"id":7,"name":"Ana"}
```

- **`201`** is the status code. Programs decide by the number.
- **`Created`** is there for people. It [may be missing, and clients should ignore it][9112-status].
- **`Location`** says [where the new payee lives][9110-location].

The first digit tells you who has to act:

| Code | Meaning | Who acts |
|---|---|---|
| `2xx` | It worked | Nobody |
| `3xx` | One more step: go to another address, or use the copy that you have | The client, often by itself |
| `4xx` | Something is wrong with the request | The client changes something |
| `5xx` | The server failed | The server's team |

Some responses have no body. `204 No Content` says so in its name. [HTTP status codes](/lessons/http-status-codes) teaches which code to choose.

> [!check]
> The app shows `500`. Where do you look first?
>
> - [x] In the server's log
> - [ ] In the customer's phone settings
> - [ ] In the spelling of the URL
>
> A `5xx` says that the server failed with a request that seemed fine. A misspelled path would usually give `404`.

## Methods say what to do

| Method | In plain words | Example |
|---|---|---|
| [`GET`][9110-get] | Give me this | `GET /payees/7` |
| [`POST`][9110-post] | Process this data | `POST /payees` adds a payee |
| [`PUT`][9110-put] | Put this here, in place of what is there | `PUT /payees/7` with the whole payee |
| [`PATCH`][5789] | Change these parts | `PATCH /payees/7` with a new name |
| [`DELETE`][9110-delete] | Remove this | `DELETE /payees/7` |

You will meet others, such as `HEAD`, which is `GET` without the body of the answer, and [`QUERY`][10008], added in 2026 for searches that are too long for a URL.

> [!key idea]
> A method is **safe** when the client [only asks to read][9110-safe]. `GET` is safe. Programs rely on that: a browser may load a page early, and a search engine follows the links that it finds.

So a server must never do this:

> [!compare]
> Two ways to remove payee 7.
>
> - A link that deletes. Anything that opens it removes the payee:
>
>   ```http
>   GET /payees/7/delete HTTP/1.1
>   ```
>
> - A method that says so:
>
>   ```http
>   DELETE /payees/7 HTTP/1.1
>   ```

This really happened. In 2005, a tool from Google opened the links of a page in advance to make browsing faster. Users of Backpack, an online organizer, then [saw their pages disappear][backpack], because "delete" was a link.

Two habits to avoid:

- **Don't read `POST` as "create" only.** It means "process this", so a search or a payment can be a `POST` too.
- **Don't put a body in a `GET`.** It [has no agreed meaning][9110-get], and some servers refuse it. A browser's `fetch` [won't even send it][mdn-fetch].

Can you send the same request twice? That depends on the method, and it matters a lot for payments. See [Idempotency](/lessons/idempotency).

> [!check]
> A teammate adds `GET /payments/81/refund` so that support can click a link. What is the problem?
>
> - [ ] `GET` is too slow for refunds
> - [x] Anything that opens the link could refund the payment
> - [ ] The path has too many parts
>
> A preview in a chat or a browser that loads links early would be enough. Use `POST`.

## Headers describe the message

| Header | Found in | It says |
|---|---|---|
| `Host` | Request | Which of the server's names you want |
| `Content-Type` | Both | What the body of this message is |
| `Accept` | Request | What you would like back |
| `Authorization` | Request | Who you are, for example with a token |
| `Set-Cookie` | Response | Please keep this small value |
| `Cookie` | Request | Here is the value that you gave me |
| `Location` | Response | Where the new thing is, or where to go |
| `Cache-Control` | Both | Whether a copy may be kept, and for how long |

Header names [ignore capital letters][9110-fields], so `content-type` and `Content-Type` are the same. A program that doesn't know a header [should ignore it][9110-fields], which is how new ones can be added.

### Content-Type or Accept?

They are easy to mix up. `Content-Type` is about what you **send**. `Accept` is about what you **want**:

```http
POST /payees HTTP/1.1
Host: api.example.com
Content-Type: application/json
Accept: application/json
Content-Length: 14

{"name":"Ana"}
```

> [!compare]
> The same JSON, sent from a web page with `fetch`.
>
> - Without the header. The browser calls it [plain text][mdn-using], and the server may answer `415 Unsupported Media Type`:
>
>   ```js
>   await fetch('/payees', {
>     method: 'POST',
>     body: JSON.stringify({ name: 'Ana' }),
>   })
>   ```
>
> - With the header. The server knows that it is JSON:
>
>   ```js
>   await fetch('/payees', {
>     method: 'POST',
>     headers: {
>       'Content-Type': 'application/json',
>     },
>     body: JSON.stringify({ name: 'Ana' }),
>   })
>   ```

Even a right body with a wrong label can stop a system. In 2023, WalletConnect, which links crypto wallets to apps, released a fix whose responses had the wrong `Content-Type`. Clients couldn't read them, and the service was [down for about another hour][walletconnect].

> [!check]
> You send JSON, and the server answers `415 Unsupported Media Type`. What do you check first?
>
> - [ ] `Accept`
> - [ ] `Location`
> - [x] `Content-Type`
>
> `415` is about the [format of what you sent][9110-415]. `Accept` is about the answer.

## An error, or no answer?

These two look the same to a customer. To you, they are different problems:

| Question | An error answer | No answer |
|---|---|---|
| What you see | A status code, such as `404` or `500` | "Failed to connect", "timed out" or "host not found" |
| What it proves | Something received the request and replied | Only that no reply came back |
| Where to look | The request for `4xx`, the server's log for `5xx` | The address, the port, the network, and whether the server runs |

> [!caution]
> No answer doesn't mean that nothing happened. The server may have done the work, and [only the reply got lost][9110-idempotent]. So don't simply send a payment again.

In the browser, `fetch` doesn't fail because of a bad status code. A `404` or a `500` [counts as a success][mdn-fetch] for it. It fails when no answer came, but also when the browser [may not show the answer to your page][mdn-cors]. The console says why. So check the status yourself:

> [!compare]
> Show a payee on a page.
>
> - It treats every answer as good news:
>
>   ```js
>   const response = await fetch('/payees/7')
>   show(await response.json())
>   ```
>
> - It checks first:
>
>   ```js
>   const response = await fetch('/payees/7')
>   if (!response.ok) {
>     throw new Error(`Got ${response.status}`)
>   }
>   show(await response.json())
>   ```

> [!check]
> The app reports "connection refused", and there is no status code. Which idea fits?
>
> - [x] Nothing is listening at that address and port
> - [ ] The payee does not exist
> - [ ] The JSON has a mistake
>
> A missing payee or bad JSON would bring an answer with a code. Here, no server replied.

## What HTTPS hides

With `http`, anyone on the way can read and change the messages. With `https`, they travel through an [encrypted connection][9110-https]:

| What someone on the same Wi-Fi sees | `http` | `https` |
|---|---|---|
| The host, such as `api.example.com` | Yes | Usually |
| The path and the query | Yes | No |
| Headers, cookies and the body | Yes | No |
| How much data is sent | Yes | Yes |

The host usually shows because the browser [names it while it sets up the connection][9849].

`https` protects the message **on the way**. It can't protect what happens at either end, so a key in the URL still lands in the server's log. It also doesn't say that a site is honest, only that you reached the host in the URL and that nobody in between is reading along.

> [!check]
> A login page sends the password in the query, over `https`. Is that safe?
>
> - [ ] Yes, because the query is encrypted
> - [x] No, because the URL is stored in logs and in the browser's history
> - [ ] No, because `https` leaves the query readable on the way
>
> On the way it is hidden. At both ends it is written down in plain text. Send it in the body of a `POST`.

## See it yourself

You don't need to imagine any of this. Your browser shows every message:

> [!steps]
> 1. Open a site, and press `F12`. Choose **Network**.
> 2. Reload the page. Every line is one request and its response.
> 3. Click a line. **Headers** shows the URL, the method, the status code and the headers of both messages.
> 4. Look at **Payload** for what was sent, and **Response** for what came back. Payload appears only when there is something to show.

The names are from [Chrome][chrome-network]. Other browsers are similar.

In a terminal, `curl` sends a request, and `-v` shows both sides. Lines with `>` [were sent, and lines with `<` came back][curl-v]:

```text
curl -v https://example.com/
```

On Windows, type `curl.exe`, because in the older PowerShell `curl` is the name of another command.

One option surprises many people. `-d` sends data, but [as a form, not as JSON][curl-d]. Use `--json` when you send JSON:

```text
curl --json '{"name":"Ana"}' https://api.example.com/payees
```

The older PowerShell and the Windows command prompt lose the quotes inside. There, save the JSON in a file, and send the file:

```text
curl.exe --json "@payee.json" https://api.example.com/payees
```

> [!caution]
> Your browser can copy a request for you to share. The copy may hold your cookie or your token. Anyone who has it may be able to act as you, so remove it before you paste it in a chat.

> [!check]
> In the output of `curl -v`, a line starts with `<`. What is it?
>
> - [ ] Something that `curl` sent
> - [x] Something that the server sent back
> - [ ] A mistake in the command
>
> Think of an arrow: `>` goes out to the server, and `<` comes back.

## Common mistakes

- Calling every failure "the server is down". A `404` proves that something answered.
- Changing something with `GET`.
- Sending JSON without `Content-Type: application/json`.
- Mixing up `Content-Type` and `Accept`.
- Putting a password or a key into the URL.
- Trusting `fetch` to fail on a `404` or a `500`.
- Sending a payment again because no answer came.

## Summary

- A client sends a request, and a server sends a response.
- Both have a first line, headers, an empty line and sometimes a body.
- The method says what to do. The path and query say to what.
- `GET` only reads.
- `Content-Type` describes what is sent, `Accept` what is wanted.
- A status code proves that something answered. No code means no answer.
- `https` protects messages on the way, but not a URL in a log.

## Exercises

1. Name the scheme, host, path, query and fragment: `https://shop.example/items/12?size=m#reviews`.
2. Write the first line of a request that reads payment 81, and of one that removes payee 7.
3. What is missing?

   ```http
   POST /payees HTTP/1.1
   Host: api.example.com
   Content-Length: 14

   {"name":"Ana"}
   ```

4. A customer says "it doesn't work". The network panel shows `403`. Did the request reach a server?
5. You want to get CSV back from an address that can also send JSON. Which header do you send?
6. The app waits for 30 seconds and shows "timed out" after a payment. Was it paid?
7. Why is `GET /login?password=secret` a bad idea, even with `https`?

### Answers

1. Scheme `https`, host `shop.example`, path `/items/12`, query `size=m`, fragment `reviews`.
2. `GET /payments/81 HTTP/1.1` and `DELETE /payees/7 HTTP/1.1`.
3. **`Content-Type: application/json`.** The server can't be sure what the body is, and may answer `415`.
4. **Yes.** A status code is an answer. `403` says that this caller may not do it.
5. **`Accept: text/csv`.** `Content-Type` would describe a body that you send.
6. **You can't tell.** The reply may have been lost after the work was done. Look up the payment before you send it again.
7. **The URL is written down**, in the browser's history and in the server's log. Also, `GET` is for reading.

## References

All sources were opened on 1 January 2027, except the videos.

**Standards**

- IETF: [HTTP Semantics, RFC 9110][9110], [HTTP/1.1, RFC 9112][9112], [PATCH, RFC 5789][5789] and [QUERY, RFC 10008][10008]
- IETF: [URI syntax, RFC 3986][3986], [Cookies, RFC 10025][10025], and [Encrypted Client Hello, RFC 9849][9849], on how a connection names its host

**Product documentation**

- MDN: [fetch()][mdn-fetch] and [Using the Fetch API][mdn-using]
- Chrome: [The Network panel][chrome-network]
- curl: [The manual][curl-v]

**Real cases**

- 37signals, 2005: [Google Web Accelerator][backpack]
- WalletConnect, 2023: [Incident report][walletconnect]

**Videos**

Another way into the same topic. The lesson does not rely on them, and where they differ, trust the sources above.

- [What are HTTP requests?](https://www.youtube.com/watch?v=-Zea7GB2OwA), Codecademy, 5 min
- [The Http and the Web | Http Explained | Request-Response Cycle](https://www.youtube.com/watch?v=eesqK59rhGA), The TechCave, 9 min
- [HTTP/1 to HTTP/2 to HTTP/3](https://www.youtube.com/watch?v=a-sBfyiXysI), ByteByteGo, 4 min

[9110]: https://www.rfc-editor.org/rfc/rfc9110.html
[9110-client]: https://www.rfc-editor.org/rfc/rfc9110.html#section-3.3
[9110-http]: https://www.rfc-editor.org/rfc/rfc9110.html#section-4.2.1
[9110-https]: https://www.rfc-editor.org/rfc/rfc9110.html#section-4.2.2
[9110-compare]: https://www.rfc-editor.org/rfc/rfc9110.html#section-4.2.3
[9110-target]: https://www.rfc-editor.org/rfc/rfc9110.html#section-7.1
[9110-sensitive]: https://www.rfc-editor.org/rfc/rfc9110.html#section-17.9
[9110-length]: https://www.rfc-editor.org/rfc/rfc9110.html#section-8.6
[9110-versions]: https://www.rfc-editor.org/rfc/rfc9110.html#section-2.5
[9110-location]: https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.2
[9110-get]: https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.1
[9110-post]: https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.3
[9110-put]: https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.4
[9110-delete]: https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.5
[9110-safe]: https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.1
[9110-idempotent]: https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2
[9110-fields]: https://www.rfc-editor.org/rfc/rfc9110.html#section-5.1
[9110-415]: https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.16
[9112]: https://www.rfc-editor.org/rfc/rfc9112.html
[9112-message]: https://www.rfc-editor.org/rfc/rfc9112.html#section-2.1
[9112-host]: https://www.rfc-editor.org/rfc/rfc9112.html#section-3.2
[9112-status]: https://www.rfc-editor.org/rfc/rfc9112.html#section-4
[3986]: https://www.rfc-editor.org/rfc/rfc3986.html
[5789]: https://www.rfc-editor.org/rfc/rfc5789.html#section-2
[10008]: https://www.rfc-editor.org/rfc/rfc10008.html#section-1
[10025]: https://www.rfc-editor.org/rfc/rfc10025.html
[9849]: https://www.rfc-editor.org/rfc/rfc9849.html#section-1
[mdn-cors]: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS
[mdn-fetch]: https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch
[mdn-using]: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
[chrome-network]: https://developer.chrome.com/docs/devtools/network/reference
[curl-v]: https://curl.se/docs/manpage.html#-v
[curl-d]: https://curl.se/docs/manpage.html#-d
[backpack]: https://signalvnoise.com/archives2/google_web_accelerator_hey_not_so_fast_an_alert_for_web_app_designers
[walletconnect]: https://status.walletconnect.com/incidents/gxx0g5nmjqwm
