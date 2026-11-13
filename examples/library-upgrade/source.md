Hi all, a long update on the HTTP client upgrade for the orders service, since a few people asked in standup and I wanted to get everything written down in one place before the weekend.

So I spent most of this week on moving us from version 3 to [[version 4.2.1]] of the client library. The short version of the history is that version 3 stops getting security fixes on [[2027-01-31]], which is why this came up at all. Most of the work was mechanical. The retry options were renamed, the timeout is now set per request rather than globally, and the response body has to be read explicitly. I went through all [[38 call sites]] and updated them. The test suite passes locally and in CI, and I ran the load test against staging on Wednesday, where p95 latency went from [[212 ms]] to [[198 ms]], so if anything it is slightly faster.

There is one thing that worries me a bit. [[!The new default timeout is 10 seconds instead of 30, so the nightly export job must keep its explicit 45 second timeout or it will fail.]] I have kept that override in the branch but I want someone to look at it.

The PR is here: https://example.com/orders/pull/1187

I think we should merge it on Tuesday 17 November once someone from the payments side has reviewed the call sites that touch refunds, because I am less familiar with that code. Could someone from payments review it by Monday? Also, does anyone know if the staging export job is still used? Let me know what you think.
