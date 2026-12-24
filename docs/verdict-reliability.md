# When a replay can support a verdict

A return is an observation. A throw leaves the requested return unknown. ProofGate checks the synchronous return at every call boundary, including controls, discarded calls, unsupported operations and retries. This applies to all operation kinds. The [20-input coupon contract](../fixtures/coupon-generalization.json) still schedules 15 comparisons per input in each of two rounds.

## Decision rules

| Evidence | Verdict |
| --- | --- |
| The original reproduces the missing guard and all candidate comparisons pass in both rounds | Checks passed |
| The original reproduces and at least one validated comparison fails identically in both complete rounds | Blocked |
| Either job failed, an observation is missing or corrupt, the rounds disagree, or the original does not reproduce | Inconclusive |

The last row takes precedence over both others. An assertion-looking exception is still an exception. Verdicts apply only to the scheduled examples. The original and candidate diagnostics remain separate even if the baseline prevents a decision. A candidate failure carries category `behavior` and code `assertion_failure`. Execution and evidence problems carry category `execution` with a more specific code. An unrelated original is a `baseline_mismatch`.

## What can stop a trace

A valid cart is a plain object containing exactly two own enumerable data properties. The `value` must be a nonnegative safe integer and `applied` must be Boolean. Validity of the shape is separate from correctness of the price and flag. For example, a retry returning 901 instead of 900 with the flag set can continue through the history. A retry returning the number 900 cannot be used as the next cart.

The recorder snapshots data without calling candidate getters or serialization hooks. It preserves null, strings, Booleans and safe integers as JSON values. Missing keys stay absent. Explicit undefined becomes `{"$undefined":true}`. A number outside the safe integer domain, including a fraction, uses its canonical JavaScript string in a reserved tag, for example `{"$number":"NaN"}`, `{"$number":"-Infinity"}` or `{"$number":"9007199254740992"}`. Negative safe integers remain exact numbers. Strings such as `"NaN"` remain strings. A candidate supplying a reserved tag makes the value unverifiable.

The recorder rejects unsupported representations such as signed negative zero, functions, symbols, BigInt, accessors, proxies, custom object prototypes, sparse arrays, hidden properties, cycles and containers beyond eight levels. These produce Inconclusive. A malformed input or retained reference that prevents a reliable snapshot also makes execution inconclusive. These choices avoid ambiguous coercions in a synchronous, shallow cart model.

## Terminal evidence

The frozen bundle describes the ordered operation, validity flag and source for each call in `classic` and `scenarios`. Complete comparisons keep their existing projections. A failed return predicate replaces the normal comparison for just that test. For example, the following synthetic row records a primitive on the second application.

```json
{
  "round": 1, "index": 0, "check": "retries", "status": "fail",
  "expected": true,
  "termination": {"application": 2, "op": "coupon", "valid": true, "source": "result0"},
  "actual": [
    {
      "before": {"value": 1000, "applied": false},
      "after": {"value": 1000, "applied": false},
      "result": {"value": 900, "applied": true},
      "earlier": [], "inputs": []
    },
    {
      "before": {"value": 900, "applied": true},
      "after": {"value": 900, "applied": true},
      "result": 900,
      "earlier": [{"value": 900, "applied": true}],
      "inputs": [{"value": 1000, "applied": false}]
    }
  ]
}
```

Here `expected: true` is the target of the return-validity assertion. The verifier recomputes validity independently from the recorded result. The example index is zero-based. Round and application numbers start at one. Application counts calls within the check, including invalid and unsupported requests. Each frame records the supplied input immediately before and after the call, its return, and current snapshots of all prior results and supplied inputs in order. At frame index k each history has exactly k entries.

Validation requires the following conditions together.

1. Exactly one record exists per scheduled input, check and round. The Jest assertion, recorder, exit and job must agree.
2. The termination exactly matches the scheduled call. The frame count equals its application number. A normal record cannot use a shortened history.
3. The seed, reference bindings and simultaneous views agree. Every input, retained state and preceding return is valid. The final result is losslessly encoded and independently fails the state predicate.
4. Both rounds match in status, expected target, all observations and termination. No later call in the stopped trace runs. All other scheduled comparisons remain mandatory.

A missing result, invalid tag, impossible binding, valid terminal state or fabricated target invalidates the evidence. The same malformed record repeated twice is still invalid. The weak total-only summary is Unknown if any weak trace stopped before completing equality. The dashboard includes the exact stopping point and observed prefix. Archived reports still use their original fields and remain readable without migration.

## Original defect and scope

The original must demonstrate the missing guard with a real retry discrepancy. Coupon reproduction requires the exact repeated discount sequence and the expected behavior on every other scheduled check, including fixed points. A malformed coupon original cannot authorize a verdict. The stock training fault can exhaust inventory during ten repeated subtractions. Its terminal retry history counts only when every subtraction, retained reference and input agrees through the first underflow. A changed underflow amount fails baseline validation. The disabled training fault cannot use terminal evidence.

This verifier assumes trusted, local, synchronous fixtures. It cannot recover numerical precision lost before a return, detect all transient mutations, authenticate arbitrary forged histories or isolate hostile code. The runner fingerprint binds the updated harness, instrumentation and validation. A new draft and human review are required before a new approved evaluation. See the [engineering report](../evidence/reliability/engineering-report.md) for reproduction commands, measurements and review steps.
