# The published contract, as recorded

Every entry the application listed at [`/api_list`](https://automationexercise.com/api_list) when
this baseline was taken: **2026-12-30**, 14 entries over 8 distinct endpoints.

This file is the comparison's left-hand side. It is not a specification of what the endpoints
_should_ do and it is not maintained by hand against the application: it is a snapshot, and the
whole point of the check is that the live list can differ from it. When a comparison finds a real
difference and the suite has been brought in line, the snapshot is retaken in the same change, so
the next comparison starts from the truth rather than from a difference already dealt with.

| #   | Method   | URL                         | Response code | Name                                                    |
| --- | -------- | --------------------------- | ------------- | ------------------------------------------------------- |
| 1   | `GET`    | `/api/productsList`         | 200           | Get All Products List                                   |
| 2   | `POST`   | `/api/productsList`         | 405           | POST To All Products List                               |
| 3   | `GET`    | `/api/brandsList`           | 200           | Get All Brands List                                     |
| 4   | `PUT`    | `/api/brandsList`           | 405           | PUT To All Brands List                                  |
| 5   | `POST`   | `/api/searchProduct`        | 200           | POST To Search Product                                  |
| 6   | `POST`   | `/api/searchProduct`        | 400           | POST To Search Product without search_product parameter |
| 7   | `POST`   | `/api/verifyLogin`          | 200           | POST To Verify Login with valid details                 |
| 8   | `POST`   | `/api/verifyLogin`          | 400           | POST To Verify Login without email parameter            |
| 9   | `DELETE` | `/api/verifyLogin`          | 405           | DELETE To Verify Login                                  |
| 10  | `POST`   | `/api/verifyLogin`          | 404           | POST To Verify Login with invalid details               |
| 11  | `POST`   | `/api/createAccount`        | 201           | POST To Create/Register User Account                    |
| 12  | `DELETE` | `/api/deleteAccount`        | 200           | DELETE METHOD To Delete User Account                    |
| 13  | `PUT`    | `/api/updateAccount`        | 200           | PUT METHOD To Update User Account                       |
| 14  | `GET`    | `/api/getUserDetailByEmail` | 200           | GET user account detail by email                        |

## Notes taken with the snapshot

- Four entries reuse a URL under a second method: `/api/productsList`, `/api/brandsList` and
  `/api/verifyLogin` each appear more than once. An entry is therefore identified by method and URL
  together. The `#` column is the list's own numbering and is positional: an entry inserted upstream
  renumbers everything after it, so the number is never the key.
- Five of the fourteen are negative cases — `405` for a method the endpoint refuses, `400` for a
  missing parameter, `404` for credentials that do not match. They are published behaviour and
  belong in the suite as much as the successful ones do.
- The response codes above are what the application reports in the response body. Several of these
  endpoints answer `200` in the HTTP status line regardless, which is why a plan records the body's
  code and a spec asserts it.
