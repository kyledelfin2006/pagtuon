# Add content

Lessons and scenarios are files in `content/backend`. They are checked when the API starts and in CI, and a mistake is
reported with its file name.

- Scenario files start with a number, such as `002-`, which sets the order they unlock in within their module.
  The module is that of the scenario's lesson. Keep easy ones first.
- Every scenario needs a `difficulty`: `beginner`, `intermediate` or `advanced`. [The scenario guide](scenarios.md)
  shows how to choose one.
- A message is part of the group chat unless it has `"channel": "direct"`.
- A lesson is a JSON file plus a Markdown file with the same name. `order` sets its place in the module.
- Every quick check question needs an `explanation`. Learners see it after they pass.
- Start each lesson with a section called "The essentials" that covers the whole quick check.
- Give a block a role by quoting it with `> [!definition]`, `> [!example]`, `> [!caution]` or `> [!key idea]` as its first line.
- `> [!compare]` holds a list of two: first what to avoid, then what is better. Use it only when one is clearly worse.
- `> [!steps]` holds a numbered list. Code or a table inside a step is shown beside its words.
- End Exercises with `### Answers` and a numbered list with one answer per question. The page hides each answer below its
  own question.
- End every other section with one check, except Common mistakes, Summary, Exercises and References. It is a question, a
  task list with the one right answer ticked, and an explanation. It isn't graded, so its answer isn't secret:

  ```markdown
  > [!check]
  > Which code means "slow down"?
  >
  > - [ ] `404`
  > - [x] `429`
  >
  > `429` means too many requests.
  ```
- Give every table column a heading. An empty one fails the accessibility check.

The REST APIs module has a [roadmap and plan](lessons/rest-apis.md) and a
[source log](lessons/rest-apis-sources.md). The Databases module has a
[roadmap with its sources](lessons/databases.md). The Testing module has a
[roadmap with its sources](lessons/testing.md) too. A fourth module, Running software, is
[proposed](lessons/running-software.md).
