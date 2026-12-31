# API test plan template

Every plan in `specs/api-test-plans/` uses this shape. A plan written in any other shape is
rejected, for the same reason the functional and visual templates give: the suite is read as a set,
and one plan in a different form makes the set unreadable.

```markdown
# <Area> API Test Plan

## Metadata

| Field        | Value                                 |
| ------------ | ------------------------------------- |
| Base Path    | `/api`                                |
| Client       | `utils/apiClients/<area>ApiClient.ts` |
| Spec File    | `tests/api/<area>.api.spec.ts`        |
| Precondition | None — pure API, no browser session   |

## Scope

Which endpoints this plan covers, in two or three sentences. State the boundary, not the endpoint
list: the table below is the list.

## Preconditions

What must exist before the cases run, and what each case creates for itself. An API plan states
whether the area needs an account, and whether the cases build and tear down their own data.

## Test Cases

| ID     | Name | Type | Method + Endpoint | Scenario | Expected |
| ------ | ---- | ---- | ----------------- | -------- | -------- |
| API-01 |      |      |                   |          |          |

## Client Notes

What the endpoint does that its shape does not tell you: a response code the service returns in the
body rather than the status line, a field named differently from the documentation, an endpoint that
answers 200 to a request it did not honour.

## Out of Scope

What this plan deliberately leaves to the functional or visual suite, and why.
```

## Rules

- The `Metadata` block comes first, immediately after the title and before `## Scope`, so a reader
  knows which endpoints the plan covers and which files implement them without grepping for them.
- `Base Path` is the prefix every endpoint in the plan shares, as `utils/url.ts` holds it. The
  per-case path goes in `Method + Endpoint`, not here.
- `Client` names the class that wraps `request` for this area, one per resource area. A plan whose
  cases drive two clients names both, in the order the cases use them.
- `Precondition` states what the suite must already have. `None — pure API, no browser session` is
  the normal value, and it is a claim the reviewer checks against the spec: an API case that reaches
  for `page` or for the `setup` project contradicts it.
- `Method + Endpoint` holds the HTTP verb and the path as one cell, `POST /api/createAccount`. It is
  a table column, not a `Metadata` field.
- `Name`, `Type` and the ID rules are the functional template's, unchanged: the name is the case's
  test title character for character, `Type` is one of `happy`, `edge`, `error`, and IDs run
  `API-01` upward, never reused and never renumbered.
- An expected value names what the service actually answers. Where the service returns its real code
  in the body and 200 in the status line, the cell says so rather than the code the endpoint ought
  to have returned.
