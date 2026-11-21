# Code Changes and Test Reliability Checklist

Scope: application code changes and their automated tests.

Use these rules when changing application code and its tests. Do not treat a plausible implementation or a successful commit as proof that the change works.

## 1. Understand the Full Path Before Editing

- Inspect the relevant component, data sources, existing tests, routing, and persistence.
- Check whether similar modes use different data contracts. Do not assume that forward and reverse exercises share identical prompts or answers.
- Identify existing tests that depend on the behavior being changed.
- Keep application changes separate from content publication and release selection unless explicitly requested.

## 2. Define the Behavior to Verify

Before implementation, write a short list of observable requirements and invariants.

For a randomized exercise, for example:
- Every required item appears exactly once per attempt.
- A fresh order is generated on entry and restart.
- Typing or re-rendering does not change the current attempt's order.
- Prompts remain paired with their correct answers.
- Grading and previously saved attempts remain unchanged.

A fresh random draw can produce the same order by chance. Do not require every real random attempt to differ unless avoiding repeats is an explicit product requirement.

## 3. Write Focused, Reproducible Tests

- Prefer small tests for distinct behaviors: ordering, grading, persistence, navigation, and layout.
- Keep tests isolated and avoid dependencies on execution order or another test's saved state.
- For randomized behavior, control randomness in tests rather than relying on probability.
- Install browser initialization mocks before application startup when they must survive document navigation.
- Verify that a mock is active; do not merely assume it is.
- Do not weaken meaningful assertions just to make CI pass.
- Avoid hard-coding the number of published parts in general application tests. Discover available parts from the appropriate application or release data.

## 4. Scope Locators and Validate Their Results

- Prefer roles, labels, or explicit test IDs when appropriate.
- Scope locators to the exact region being tested.
- Treat the current result and historical results as separate regions, even if they use the same markup.
- Check the number of matched elements before comparing their values.
- Check total count and uniqueness separately. A Set can hide duplicate matches.
- Remember that DOM queries can include descendants inside collapsed history sections.
- Derive expected values from the correct data contract, not from a superficially similar screen.

## 5. Verify Before Requesting a Commit

Run the checks available in the environment, as appropriate:
1. Review the diff for scope and unintended edits.
2. Run relevant static checks, such as type checking and linting.
3. Run the smallest affected test or test group.
4. Run the broader regression suite when feasible.

Report exactly which checks ran and their results. If the environment cannot run a check, state that limitation explicitly. Never imply that code inspection is equivalent to executing a test.

## 6. Diagnose Failures Before Editing Again

- Identify the exact failing assertion and its source line.
- Compare expected and received values, including array lengths and duplicates.
- Inspect locator scope, data origin, application state, navigation, and mock lifetime.
- Obtain the full failure output when a screenshot omits necessary details.
- Clearly distinguish a hypothesis from a confirmed cause.
- Make the smallest correction justified by the evidence.
- Do not repeatedly push speculative fixes and use the user's CI runs as the only diagnostic method.

## 7. Follow the Approval and Delivery Workflow

1. Explain the intended behavior and the files to change.
2. Prepare the code and tests, and perform available checks.
3. Obtain any required approval for the exact commit contents and target branch.
4. Commit only the approved changes.
5. Always provide a direct link to every completed commit.
6. Verify CI for that exact commit.
7. Verify the corresponding Preview and relevant user flows.
8. Mark the task accepted only after the agreed acceptance checks succeed.

Do not merge into the production branch or publish to production without explicit authorization.

## 8. Report Status Precisely

Keep these states distinct:
- Prepared: edits are ready but not committed.
- Committed: the repository accepted the changes.
- Checks passed: identify the checks and exact commit tested.
- Preview verified: the matching deployment was checked.
- Accepted: the agreed acceptance criteria were confirmed.

Never claim that CI, deployment, or manual verification succeeded without actual results or explicit user confirmation.

## Lessons From a Reverse-Exam Shuffle Change

Three mistakes caused unnecessary CI iterations:
1. Comparing reverse-exam prompts with a different vocabulary view.
2. Selecting current review answers together with nested historical answers.
3. Treating an unproven randomness-mocking hypothesis as the established cause.

The corrective principle is: understand the data contract, validate locator scope and cardinality, and prove the failure mechanism before making another change.
