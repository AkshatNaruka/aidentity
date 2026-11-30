# Try the first task

Use the “Fix a bug” power on a small, reproducible Node example. The intended behavior is a numeric total for a list of line items, and numeric zero for an empty list.

The faulty implementation starts its accumulator with an empty string. Numeric line totals become string concatenations. The focused repair starts with numeric zero.

```bash
node examples/first-task/run-trial.js
```

The trial creates a temporary fixture, runs the same assertions before and after the repair, prints the observed exit codes, and removes only its temporary files. It does not edit your project. `total.before.js` and `total.after.js` make the change inspectable.

To try the guide with your own agent, copy `total.before.js` into a temporary project, ask the agent to fix the numeric-total behavior, and give it the task prompt from the website. Ask for a failing reproduction before any fix, then inspect its diff and verification report.

This local fixture validates the example and the expected fix. It does not measure whether a particular model follows the guide, saves time, or handles other bugs. Do not present it as an agent benchmark.
