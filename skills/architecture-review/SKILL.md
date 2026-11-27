---
name: architecture-review
description: Evaluate competing system architectures against workload, reliability, and operating constraints. Use when a team needs an evidence-backed decision, measurable acceptance criteria, or a test that can resolve uncertainty.
---

# Review a software architecture

## Frame a fair comparison

Name the decision and what would change as a result. Include the current design or simplest viable option when it is a credible baseline. Compare alternatives under the same workload, failure conditions, budget, and staffing assumptions. For a small team, operating effort may decide the outcome. For an enterprise service, a tenant isolation guarantee or recovery objective may rule out an otherwise faster option.

For each criterion that could change the decision, record the requirement, its source, and the available evidence. Give units, observation window, and workload where they affect interpretation. Label observations, estimates, and targets explicitly. If a target is missing, identify who or what can establish it. An architecture can satisfy an invariant such as tenant isolation through an observable pass/fail check.

## Request and resume the report

Before requesting the report, verify any library claim that could decide between options. On stdio, resolve the dependency with `search_libraries` using `query`, then use `fetch_library_documentation` with the returned `libraryId` and the specific `topic`. For example, check which failures a queue retries and whether its documentation permits duplicate delivery. Include the relevant finding, source, version, and conditions in `problem`. The HTTP review endpoint accepts this evidence from the caller. If documentation is unavailable or covers a different version, keep the claim open. Verify the application's behavior with a retry test.

1. Put the design decision and baseline evidence in `problem` and the applicable requirements in `constraints`. Send only information the user has authorized you to share with the server.
2. Call `review_architecture`. Use
   `requireClarification` when the user needs to prioritize competing outcomes
   and the host supports Tasks and form elicitation. Supply a unique
   `requestId` and reuse it only when retrying the same review.
   On a host without Tasks, use `architecture_review_job` with `action: start` and pass the input in `review`.
   Pass the task ID to the same tool for status, clarification, and cancellation.
3. If the server returns a task, retain its ID. Poll at the recommended
   interval. Present any clarification to the user and submit their answer.
   If the user cancels, cancel the task. Resume polling with the same ID
   after reconnecting.

## Check the recommendation

Trace each decisive claim back to its source and test conditions. Flag a comparison if one result came from a different workload, hardware profile, or measurement window. State which options meet, miss, or still need evidence for each decisive requirement. A hard requirement stays visible even if the option performs well elsewhere. For example, per-tenant backups still need evidence that access controls hold throughout recovery. If a report introduces its own acceptance threshold, label it as a proposal and assess the decision against the user's actual requirements.

For each material uncertainty, give a reproducible check with its setup, action, metric or invariant, pass criterion, and evidence to retain. Separate completed checks from proposed ones. State which finding would reverse the recommendation. If evidence cannot distinguish the alternatives, identify the smallest test that could settle the decision.

For a worked comparison and instructions on reading the result, see [report fields, measurement example, and event replay](references/report.md).
