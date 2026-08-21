# Engineering Review

## Repository Analyzed

This review analyzes the `tech-debt-simulation` Express application included in the Project Engineering Track repository. The application exposes an in-memory user API through `app.js` and persists users in `db.js`.

## Executive Summary

The application is a useful teaching example because it works on the happy path while failing important correctness, security, reliability, and scalability expectations. The most urgent defects are the hard-coded database secret, missing request validation, duplicate responses after error conditions, unsafe identifier generation, and the lack of centralized error handling. The implementation below adds a small but production-oriented structure without introducing a database dependency: routes are separated from the application factory, validation is explicit, identifiers are monotonic, errors are normalized, and the server only starts when the entry point is executed directly.

## Issues Found

### 1. Hard-coded secret in application source

- **Problem:** `app.js` contains `DB_PASSWORD = "admin123"`, even though the value is not used by the in-memory database.
- **Impact:** Secrets committed to source control can be copied from repository history, reused against other systems, and exposed to every developer or CI job with repository access. The unused value also gives a false impression that database authentication is configured.
- **Fix:** Remove the secret from source code. Read required configuration from environment variables at the process boundary, validate it at startup when a real database is introduced, and rotate any credential that has ever been committed.

### 2. Missing input validation and mutation of the request body

- **Problem:** The create endpoint accepts any JSON object, checks only truthiness of `name`, and adds `createdAt` directly to `req.body`.
- **Impact:** Empty strings, non-string values, oversized names, unexpected fields, and malformed payloads can enter storage. Mutating request data makes the handler harder to reason about and can create accidental data leakage when objects are later reused.
- **Fix:** Validate the payload at the boundary, whitelist accepted fields, normalize the name, reject invalid input with `400 Bad Request`, and construct a new persistence object.

### 3. Error branches send a response and continue execution

- **Problem:** Both `POST /users` and `GET /users/:id` call `res.send(...)` and then continue to execute another response path.
- **Impact:** Requests with invalid input or missing users can produce `ERR_HTTP_HEADERS_SENT`, noisy logs, and unstable behavior. The create handler can even persist an invalid user after reporting that the name is missing.
- **Fix:** Return immediately from terminal branches and centralize error conversion in Express error middleware.

### 4. Incorrect HTTP status codes and inconsistent response shapes

- **Problem:** Successful and failed requests use `res.send`, with no explicit status codes or stable JSON error schema.
- **Impact:** API clients cannot reliably distinguish success from failure, monitoring cannot classify incidents correctly, and consumers must parse human-readable strings.
- **Fix:** Return `201` for creation, `200` for successful reads, `400` for invalid input, `404` for missing users, and `500` for unexpected failures. Use a consistent `{ error: { code, message } }` structure.

### 5. Inefficient lookup of a single user

- **Problem:** `GET /users/:id` loads the entire collection and performs a linear scan for every request.
- **Impact:** Lookup cost grows linearly with the number of users and unnecessarily copies the collection boundary into the route layer. Under load, this increases latency and memory pressure.
- **Fix:** Add a repository operation for direct lookup. A real database implementation should use an indexed primary-key query; the in-memory adapter uses a `Map` for average constant-time lookup.

### 6. Unsafe identifier generation

- **Problem:** `users.length + 1` is used as the next identifier.
- **Impact:** Deletions, concurrent writes, imports, or future multi-process deployments can produce duplicate identifiers or overwrite records. The strategy also couples identity to collection size.
- **Fix:** Keep identity generation inside the persistence layer. The refactored in-memory repository uses a monotonic counter; a database implementation should delegate to an identity/sequence column.

### 7. No centralized asynchronous error handling

- **Problem:** Async route handlers have no `try/catch` and there is no error middleware.
- **Impact:** A rejected persistence operation can become an unhandled rejection or an incomplete request. Operational failures may expose implementation details or leave clients waiting until a timeout.
- **Fix:** Wrap async handlers, pass failures to one error middleware, log server-side context, and return a safe generic error message to clients.

### 8. Application startup is coupled to module import

- **Problem:** `app.listen(3000)` executes whenever `app.js` is imported.
- **Impact:** Tests cannot import the app without opening a network port, and other processes cannot compose or configure the application cleanly. Graceful shutdown and port configuration are also absent.
- **Fix:** Export an application factory and start the listener only from the executable entry point. Read the port from `PORT` with a safe default.

## Proposed Improvements

| Area | Current state | Proposed improvement |
| --- | --- | --- |
| HTTP layer | Routes, validation, persistence, and startup are mixed in one file | Separate app construction, routes, repository, and server startup |
| Validation | Ad hoc truthiness check | Boundary validation with field whitelisting and normalization |
| Persistence | Module-level array and length-based IDs | Repository interface with `Map` storage and monotonic IDs |
| Errors | String responses and unhandled rejections | Typed application errors plus centralized JSON error middleware |
| Configuration | Hard-coded value and fixed port | Environment-driven configuration with safe defaults |
| Testing | No automated tests | Node’s built-in test runner covering success and failure paths |
| Production readiness | No graceful shutdown or health endpoint | Health endpoint, explicit server entry point, and testable app factory |

## Learnings

A working endpoint is not sufficient evidence of a well-engineered service. The engineering risks become visible when the system is evaluated at its boundaries: malformed input, missing records, persistence failures, concurrent writes, test imports, and increasing data volume. The main lesson is to keep responsibilities explicit so that correctness, security, and performance can be tested independently.

## Verification

The repository includes automated tests for validation, successful creation, direct lookup, missing-user handling, and stable response contracts. The test suite uses only Node.js built-ins and therefore does not require an additional test framework.
