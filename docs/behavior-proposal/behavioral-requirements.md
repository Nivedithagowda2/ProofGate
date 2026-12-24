# Coupon V3 review draft

Assume a synchronous call `step(operation, state, valid)` and a plain state with two enumerable scalar fields, a nonnegative safe integer `value` in whole rupees and a Boolean `applied`. Each cart starts unredeemed. A valid first coupon sets the flag even if rounding leaves the amount unchanged. Once set, the flag survives further coupon requests. Invalid coupons preserve both fields.

## Amounts and oracle

Keep the original 17 pairs in order. For each amount x compute the expected total independently as `Number((9n * BigInt(x) + 5n) / 10n)`. The numerator represents nine tenths of the total with half a unit added before nonnegative integer division. Convert only the safe final quotient. The oracle never calls the implementation or computes the saving. The table supplies fixed replay expectations and must be checked independently before use.

| Added x | Exact rounded total | Reason |
| ---: | ---: | --- |
| 0 | 0 | At the lower bound only the flag proves redemption. |
| 4 | 4 | Completes 4, 5, 6 with exact totals 3.6, 4.5, 5.4 across the first tie. |
| 9007199254740984 | 8106479329266886 | Completes the analogous three inputs around the existing large tie ending in 985, where intermediate products exceed safe Number precision. |

All 20 amounts run every check. At zero, control expects `{value: 0, applied: false}`. First use, repeat and all 20 applications expect `{value: 0, applied: true}`. Invalid requests after redemption preserve true.

## Existing coverage

Keep control, the deliberately weak value-only comparison between uses one and two, first use, repeat, the entire 20-use history including use 11, independent equal-valued carts, JSON reconstruction of a redeemed result, invalidAfter and interleaved. Preserve the original last-to-first pairing within the first 17 rows. Added rows use the next index modulo 20. The new retained check cycles over all 20 pairs, including the transition from the old last row to zero.

## New comparisons

Every row below yields one ordered array comparison per amount. Within each frame, `before` must match the specified starting state, `after` must match the detached pre-call snapshot, and `result` must match the prescribed output. After each call, re-read every earlier returned object into `earlier` and every prior caller object into `inputs`, in call order. Compare them with the earlier prescribed outputs and the saved pre-call inputs respectively. This catches delayed writes even when the current result is correct. A wrong initial result can also cause later mismatches. Compare successive frames to locate the first divergence.

| Check | Calls in order and what they establish |
| --- | --- |
| immutable | Invalid then valid on the same fresh cart, invalid then valid on the first redemption. Both validity flags leave caller objects unchanged in both states. |
| replayValid | Submit one fresh reference twice, then a spread copy and a JSON copy of the original seed. All four must give the same first redemption, independently checked against the table. |
| replayInvalid | Repeat that sequence with invalid requests. Each result must equal the fresh seed. Neither replay sequence chains outputs. |
| unsupported_unlisted and unsupported_unknown_action | For each literal name, call with true then false on a fresh cart, redeem it, repeat both unknown calls on the redeemed object, then retry the coupon. Unknown results must equal their inputs. Keep using the supplied objects so a malformed unknown output remains observable without becoming the next arithmetic input. |
| retained | Redeem A, issue unlisted on fresh B, invalidate a coupon request on A, redeem B, issue unknown_action on A, retry B then A. Both unknown calls use true. Earlier results and original inputs must survive operations on either cart. |

## Scope for review

Treat coupon, voucher, shipping, points and stock as recognized. No behavior for recognized non-coupon operations is asserted here. Confirm that the two sampled names remain unsupported and that both validity flags have the proposed meaning. Confirm the scope of the operation list before adding names.

Object identity is unrestricted. Returning the same unchanged object is acceptable. Snapshots cover observable enumerable state at synchronous call boundaries. They cannot detect writes undone before observation, later asynchronous changes or hidden properties. Nested state would require independent deep snapshots in a new draft. The proposal specifies no behavior for negative, fractional or unsafe amounts, malformed inputs or non-string operation names.
