Decision: merge the HTTP client upgrade to version 4.2.1 on Tuesday 17 November.

Ask: payments team, review the refund call sites in https://example.com/orders/pull/1187 by Monday 16 November.

- Version 3 stops getting security fixes on 2027-01-31.
- p95 latency on staging went from 212 ms to 198 ms.

Caveat: The new default timeout is 10 seconds instead of 30, so the nightly export job must keep its explicit 45 second timeout or it will fail.

<details>
<summary>Detail</summary>

- All 38 call sites are updated. Tests pass locally and in CI.
- Retry options were renamed, the timeout is now set per request, and response bodies are read explicitly.
- The branch keeps the export job's 45 second override.
- Open question for later: whether the staging export job is still used.

</details>
