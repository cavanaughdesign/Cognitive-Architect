---
name: spec-design
description: Design systems for small teams and enterprise environments. Turn workload, reliability, and operating constraints into a buildable architecture, a scaling plan, and tests that validate the design.
---

# Design a system architecture

Produce a specification an engineering team can build, operate, and validate. For a new system, start with the user journey that drives the design. For a change to an existing system, trace that journey through the current implementation and preserve the contracts callers rely on. Use the project's spec format when available.

## Establish the design constraints

Identify who uses and operates the system, the cost of an outage or data loss, and the team's budget and operating capacity. Describe the workload in units that matter to the design, such as peak writes per second, object size, retention, or tenants sharing a database. Distinguish measured values, required targets, and estimates. If a missing figure could change the design, state the assumption and how to check it.

## Choose an architecture the team can operate

When a design depends on a library guarantee, check it before choosing the component. On stdio, use `search_libraries` with the library name in `query`, then call `fetch_library_documentation` with the returned `libraryId` and a focused `topic`, such as transaction retries. Match the documentation to the project's dependency version. Cite the relevant source and conditions beside the decision. If the version or guarantee is unclear, record the gap and propose a focused test. Use workload measurements for throughput and latency claims.

Trace a representative operation from entry point to durable outcome. Show component responsibilities, deployment boundaries, data ownership, interfaces, and what the caller observes on failure or retry. For each consequential choice, explain why it fits the constraints, what alternative was considered, and which evidence supports the decision. When available, use `cognitive_architect` to decompose a system or `query_knowledge` to find earlier decisions. Check tool output against source, measurements, or documented guarantees.

For a small team, evaluate what one deployable service and a managed data store can sustain, including backup and restore. For an enterprise deployment, identify which tenant isolation, access control, audit, regional recovery, and team ownership requirements actually apply. Workload and failure boundaries should determine where components scale independently.

## Show how the design grows

Identify the first likely bottleneck on the critical path. Give the metric that would reveal it, a threshold tied to a service objective or benchmark, and the next change the team could ship. If the threshold is unknown, specify the measurement needed to set it. Explain the cost of the change and how existing callers and data move safely.

For example, for a report-generation service, measure queue age and completion latency during the expected burst. If completion misses its deadline while workers are CPU-bound and storage has spare capacity, test an additional worker. Exercise duplicate delivery before rollout and verify that each logical request still produces one result. If storage is already saturated, investigate the write path before increasing concurrency.

## Make the design testable

Sequence implementation around a working end-to-end path. For the highest-risk claims, specify the workload or failure to introduce, the expected caller-visible outcome, the pass criterion, and the evidence to collect. Match checks to the claim, such as a peak-load run for throughput, a restore drill for recovery, or a cross-tenant access test for isolation. Report measured results with their test conditions. Mark untested claims and unresolved decisions explicitly.

Deliver the architecture and its rationale, the build sequence, the scaling triggers, and the acceptance checks in Markdown. For a narrower feature or interface request, cover the affected path and its compatibility obligations at the same level of rigor.
