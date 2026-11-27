# Report and event fields

Read the structured report alongside the supplied evidence.

| Field                                      | What to look for                                                                  |
| ------------------------------------------ | --------------------------------------------------------------------------------- |
| `summary`                                  | The decision, baseline, workload, and binding requirements.                       |
| `options[].name` and `options[].tradeoffs` | Comparable evidence for each alternative and any decisive gaps.                   |
| `recommendation`                           | A choice or conditional decision, its rationale, and what would change it.        |
| `validation[]`                             | Checks with a setup, observable outcome, pass criterion, and evidence to collect. |

## Worked comparison

Consider a hypothetical checkout service deciding whether to add a second worker. The team requires p95 checkout latency at or below 250 ms at 80 checkouts/s and one charge per accepted checkout. Its baseline load-test log shows 320 ms p95 for one worker during a 20-minute run at that rate. A two-worker run recorded 180 ms at **20** checkouts/s. The baseline misses the latency target. The two-worker result leaves peak performance and charge correctness unresolved.

Replay the same request mix at 80 checkouts/s for 20 minutes on each configuration, holding worker size and database capacity fixed. Record offered load, errors, and the latency distribution so dropped requests cannot mask saturation. In a separate retry check, stop a worker after payment acknowledgement and redeliver the request. Reconcile accepted checkout IDs against ledger entries. A duplicate charge rules out that configuration even if latency passes. Adopt the second worker only if it meets both requirements under the agreed conditions.

## Track completion

The completion event `architecture.review.completed` carries the task ID and signals that a report is available. Its proposed checks may still be outstanding.
Keep the feed cursor separately from task IDs. Use the last stored cursor to
resume delivery and deduplicate events by event ID. If a feed gap is reported,
reconcile the state of tracked tasks.
