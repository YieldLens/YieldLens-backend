# YieldLens-backend — Minor Issues Backlog (9 Issues)

Sized strictly as **100 pts (Trivial / Good First Issue)** in Drips Wave criteria.

---

## #1: Add Swagger/OpenAPI route summaries and parameter descriptions to pool query endpoints

- **Labels**: `complexity:trivial, backend, documentation, good first issue`

- **Complexity**: `100 pts` (Trivial)


### Summary
Enrich the FastAPI / NestJS OpenAPI schema with detailed descriptions for all `/api/pools` endpoints.

### Requirements
- Document path parameters (`pool_address`), query parameters (`limit`, `offset`, `timeframe`).
- Add example response JSON payloads in OpenAPI decorator annotations.
- Verify Swagger UI generates clean documentation at `/docs`.

---

## #2: Add memory usage, process uptime, and version to /api/health endpoint response

- **Labels**: `complexity:trivial, backend, code-hygiene`

- **Complexity**: `100 pts` (Trivial)


### Summary
Expand the health check endpoint to return diagnostic system metrics for monitoring agents.

### Requirements
- Include `uptime_seconds`, `memory_rss_mb`, and `git_commit` in `/api/health`.
- Ensure endpoint responds in under 20ms without database dependency.
- Add automated test verifying response status and schema.

---

## #3: Document all RPC URL, port, and database environment variables in .env.example

- **Labels**: `complexity:trivial, backend, documentation, good first issue`

- **Complexity**: `100 pts` (Trivial)


### Summary
Provide clear documentation and example configurations for all backend environment variables.

### Requirements
- Document `SOROBAN_RPC_URL`, `NETWORK_PASSPHRASE`, `DATABASE_URL`, and `CACHE_TTL`.
- Include notes distinguishing Stellar Testnet vs Futurenet configurations.
- Verify application fails fast with helpful message if required variables are missing.

---

## #4: Standardize error response schema with machine-readable error codes across API routes

- **Labels**: `complexity:trivial, backend, code-hygiene`

- **Complexity**: `100 pts` (Trivial)


### Summary
Ensure all error responses conform to a unified JSON schema across all controllers.

### Requirements
- Format error responses as `{ statusCode: number, error: string, message: string, timestamp: string }`.
- Implement global HTTP exception filter.
- Add unit test asserting consistent error format on 404 Not Found.

---

## #5: Add HTTP request logger middleware formatting with response duration in milliseconds

- **Labels**: `complexity:trivial, backend, code-hygiene`

- **Complexity**: `100 pts` (Trivial)


### Summary
Improve API visibility by logging incoming HTTP requests with method, route, status code, and latency.

### Requirements
- Log in format: `[INFO] GET /api/v1/pools/XLM-USDC 200 - 14.2ms`.
- Exclude `/api/health` polling from noisy production logs or log at DEBUG level.
- Verify logging works seamlessly in Docker and local environments.

---

## #6: Add Vitest unit test validating 400 Bad Request on invalid Stellar public key parameter

- **Labels**: `complexity:trivial, backend, testing, good first issue`

- **Complexity**: `100 pts` (Trivial)


### Summary
Verify that route validators correctly reject non-Stellar public key strings (valid keys begin with 'G' and are 56 chars).

### Requirements
- Write unit test in `tests/` testing malformed pool ID / Stellar address input.
- Verify API returns HTTP 400 with descriptive validation error message.
- Ensure test suite passes with `npm test`.

---

## #7: Add npm run lint script checking ESLint and Prettier formatting in package.json

- **Labels**: `complexity:trivial, backend, ci, tooling`

- **Complexity**: `100 pts` (Trivial)


### Summary
Standardize development hygiene by configuring automated code style checks in `package.json`.

### Requirements
- Add `"lint": "eslint \"{src,apps,libs,test}/**/*.ts\""` and `"format:check": "prettier --check \"src/**/*.ts\""`.
- Ensure existing codebase complies with linting rules without errors.
- Document commands in `CONTRIBUTING.md`.

---

## #8: Add JSDoc comments to pool aggregator service methods detailing caching behavior

- **Labels**: `complexity:trivial, backend, documentation, good first issue`

- **Complexity**: `100 pts` (Trivial)


### Summary
Document in-memory TTL caching mechanisms in `PoolAggregatorService`.

### Requirements
- Annotate `getPoolReserves`, `computeApy`, and `getHistoricalYield` with JSDoc comments.
- Detail cache expiration policy (e.g., 60 seconds) and cache invalidation triggers.
- Verify no TypeScript or ESLint doc warnings.

---

## #9: Add architecture diagram and API endpoint documentation link to README.md

- **Labels**: `complexity:trivial, backend, documentation`

- **Complexity**: `100 pts` (Trivial)


### Summary
Update backend `README.md` with an architectural ASCII/mermaid diagram and quickstart instructions.

### Requirements
- Diagram relation between Soroban RPC, Aggregator Worker, Redis Cache, and HTTP Clients.
- Add table of core API routes with example `curl` invocations.
- Verify markdown rendering on GitHub.

---
