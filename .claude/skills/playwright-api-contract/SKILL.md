---
name: playwright-api-contract
description: Check the API suite against the application's own published contract at /api_list - which endpoints exist, what each answers, and what the suite covers. Use when auditing API coverage, before adding an API case, when an API test fails for an unexpected status code, and to detect endpoints that were added, changed or withdrawn.
paths:
  - tests/api/**
  - specs/api-test-plans/**
  - utils/apiClients/**
---

# API Contract Skill

## Outcome

What the API suite asserts matches what the application says it answers. A new endpoint, a changed
status code and a withdrawn endpoint are all found by comparison against a published list, not by
waiting for a test to fail or for someone to notice.

## The authority

The application publishes its contract at [`/api_list`](https://automationexercise.com/api_list).
Both plans in `specs/api-test-plans/` already cite it. It is the source of truth for which endpoints
exist and what each answers; this suite never infers an endpoint from network traffic or from a
page.

Each entry there carries five fields: a number and name, the URL, the request method, the response
code, and a response message or JSON description. The recorded baseline — every entry as the list
stood when this skill was written — is in
[references/published-contract.md](references/published-contract.md).

## The check

1. Fetch `/api_list` and read every entry.
2. Compare it against the recorded baseline, three ways.
3. Compare the current list against `utils/apiClients/` and `specs/api-test-plans/`.
4. Report each discrepancy by what it means, below. Report nothing when the three agree.

| Discrepancy                                       | What it means                                                             |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| An entry the baseline does not hold               | New endpoint. Coverage gap: it needs a plan case and a client method      |
| An entry whose response code changed              | The suite's assertion is now wrong, even while the test passes against it |
| An entry whose method changed                     | The client calls it the old way; the test may pass for the wrong reason   |
| An entry the list no longer holds                 | Withdrawn. The client method and its cases are testing something gone     |
| A published entry with no client and no plan case | Never covered. Not drift — an original gap                                |
| A client method with no published entry           | The suite tests an endpoint the application does not document             |

An entry is identified by its method and URL together, not by its API number and not by its URL
alone: the list holds the same URL under more than one method, and the number is positional.

## Reading the list correctly

- Count entries, not URLs. The list holds more entries than distinct endpoints, because the negative
  cases call a documented URL with a method it rejects.
- The negative entries are part of the contract, not noise. A `405` entry states that the endpoint
  refuses that method, and a case that asserts it is covering published behaviour.
- The application answers its real code in the response body while the status line says `200` for
  several endpoints. The published `Response Code` is the body's code. A plan or a spec records what
  the service actually answers, never the code the endpoint ought to return.

## What this skill does not decide

Whether a gap is worth filling. It reports the comparison; the manager weighs it against everything
else and picks the work. A published endpoint the suite deliberately leaves alone belongs in the
plan's `Out of Scope`, with the reason, so the next comparison does not raise it again.

## Repository Conventions

How an API plan, spec and client are written is the page-object skill's, not this one's: the plan
shape is `references/api-plan-template.md` there, the spec takes the `request` fixture and no
`page`, and the client is one class per resource area under `utils/apiClients/`. This skill decides
_what_ to cover; that one decides _how_ it is written.

Baseline counts, as recorded: 14 published entries over 8 distinct endpoints, and 19 implemented
cases. A count alone proves nothing — 19 against 14 is not coverage until the entries are mapped —
so the comparison is per entry, never a total.
