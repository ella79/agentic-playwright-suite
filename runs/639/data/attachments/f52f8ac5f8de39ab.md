# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: api-tests/account.api.spec.ts >> Account API >> API-04: An unsupported method on the account endpoint is rejected
- Location: api-tests/account.api.spec.ts:54:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 405
Received: 503
```

# Test source

```ts
  1   | // spec: specs/api-test-plans/account-api-test-plan.md
  2   | import { expect, test } from "../utils/fixtures/testFixtures";
  3   | import {
  4   |   AccountApiClient,
  5   |   type ApiResponseBody,
  6   |   type UserDetailBody,
  7   | } from "../utils/apiClients/accountApiClient";
  8   | import { sendJson, sendJsonResponse } from "../utils/apiClients/sendJson";
  9   | import { buildAccount } from "../utils/testData";
  10  | 
  11  | test.describe("Account API", () => {
  12  |   test("API-01: Creating an account with valid data succeeds", async ({
  13  |     request,
  14  |   }) => {
  15  |     const client = new AccountApiClient(request);
  16  |     const account = buildAccount();
  17  | 
  18  |     const body = await client.createAccount(account);
  19  | 
  20  |     expect(body.responseCode).toBe(201);
  21  |     expect(body.message).toBe("User created!");
  22  | 
  23  |     await client.deleteAccount(account.email, account.password);
  24  |   });
  25  | 
  26  |   test("API-02: Creating an account with a required field missing is rejected", async ({
  27  |     request,
  28  |   }) => {
  29  |     const body = await sendJson<ApiResponseBody>(() =>
  30  |       request.post("/api/createAccount", {
  31  |         form: { email: "missing-name@example.com" },
  32  |       }),
  33  |     );
  34  | 
  35  |     expect(body.responseCode).toBe(400);
  36  |     expect(body.message).toContain("name parameter is missing");
  37  |   });
  38  | 
  39  |   test("API-03: Creating an account with an already-registered email is rejected", async ({
  40  |     request,
  41  |   }) => {
  42  |     const client = new AccountApiClient(request);
  43  |     const account = buildAccount();
  44  |     await client.createAccount(account);
  45  | 
  46  |     const body = await client.createAccount(account);
  47  | 
  48  |     expect(body.responseCode).toBe(400);
  49  |     expect(body.message).toBe("Email already exists!");
  50  | 
  51  |     await client.deleteAccount(account.email, account.password);
  52  |   });
  53  | 
  54  |   test("API-04: An unsupported method on the account endpoint is rejected", async ({
  55  |     request,
  56  |   }) => {
  57  |     const response = await request.get("/api/createAccount");
  58  | 
> 59  |     expect(response.status()).toBe(405);
      |                               ^ Error: expect(received).toBe(expected) // Object.is equality
  60  |   });
  61  | 
  62  |   test("API-05: Verifying login with correct credentials succeeds", async ({
  63  |     request,
  64  |   }) => {
  65  |     const client = new AccountApiClient(request);
  66  |     const account = buildAccount();
  67  |     await client.createAccount(account);
  68  | 
  69  |     const body = await client.verifyLogin(account.email, account.password);
  70  | 
  71  |     expect(body.responseCode).toBe(200);
  72  |     expect(body.message).toBe("User exists!");
  73  | 
  74  |     await client.deleteAccount(account.email, account.password);
  75  |   });
  76  | 
  77  |   test("API-06: Verifying login with an unregistered email is rejected", async ({
  78  |     request,
  79  |   }) => {
  80  |     const client = new AccountApiClient(request);
  81  |     const unregistered = buildAccount();
  82  | 
  83  |     const body = await client.verifyLogin(
  84  |       unregistered.email,
  85  |       unregistered.password,
  86  |     );
  87  | 
  88  |     expect(body.responseCode).toBe(404);
  89  |     expect(body.message).toBe("User not found!");
  90  |   });
  91  | 
  92  |   test("API-07: Looking up a user by email returns their profile", async ({
  93  |     request,
  94  |   }) => {
  95  |     const client = new AccountApiClient(request);
  96  |     const account = buildAccount();
  97  |     await client.createAccount(account);
  98  | 
  99  |     const body = await client.getUserDetailByEmail(account.email);
  100 | 
  101 |     expect(body.responseCode).toBe(200);
  102 |     // Asserted above; narrows the union so the fields below type-check.
  103 |     const found = body as Extract<UserDetailBody, { responseCode: 200 }>;
  104 |     expect(found.user.email).toBe(account.email);
  105 |     expect(found.user.name).toBe(account.name);
  106 | 
  107 |     await client.deleteAccount(account.email, account.password);
  108 |   });
  109 | 
  110 |   test("API-08: Deleting an account removes it, confirmed by a repeat lookup", async ({
  111 |     request,
  112 |   }) => {
  113 |     const client = new AccountApiClient(request);
  114 |     const account = buildAccount();
  115 |     await client.createAccount(account);
  116 | 
  117 |     const deleteBody = await client.deleteAccount(
  118 |       account.email,
  119 |       account.password,
  120 |     );
  121 |     expect(deleteBody.responseCode).toBe(200);
  122 |     expect(deleteBody.message).toBe("Account deleted!");
  123 | 
  124 |     const lookupBody = await client.getUserDetailByEmail(account.email);
  125 |     expect(lookupBody.responseCode).toBe(404);
  126 |   });
  127 | 
  128 |   test("API-16: Verifying login without an email is rejected", async ({
  129 |     request,
  130 |   }) => {
  131 |     const body = await sendJson<ApiResponseBody>(() =>
  132 |       request.post("/api/verifyLogin", {
  133 |         form: { password: "whatever" },
  134 |       }),
  135 |     );
  136 | 
  137 |     expect(body.responseCode).toBe(400);
  138 |     expect(body.message).toContain("email or password parameter is missing");
  139 |   });
  140 | 
  141 |   test("API-17: An unsupported method on the verify login endpoint is rejected", async ({
  142 |     request,
  143 |   }) => {
  144 |     // Unlike createAccount, this one answers HTTP 200 with the real outcome
  145 |     // inside the body rather than a transport-level 405. Verified live.
  146 |     const { response, body } = await sendJsonResponse<ApiResponseBody>(() =>
  147 |       request.delete("/api/verifyLogin"),
  148 |     );
  149 | 
  150 |     expect(response.status()).toBe(200);
  151 |     expect(body.responseCode).toBe(405);
  152 |   });
  153 | 
  154 |   test("API-18: Updating an account's details succeeds", async ({
  155 |     request,
  156 |   }) => {
  157 |     const client = new AccountApiClient(request);
  158 |     const account = buildAccount();
  159 |     await client.createAccount(account);
```