# Coupon retry repair

## Root cause

The original handler set `applied` to true after a coupon succeeded but never checked it on retry. In a local reproduction, ₹1,000 became ₹900 and then ₹810.

## Proposed change

`candidate.js` returns the supplied value and flag when a coupon has already been redeemed. It also rejects non-string operation names so that property-key coercion cannot bypass the check. The CommonJS signature, validity check and other operation formulas are unchanged.

## Design reasoning

The flag travels with the cart, so a reconstructed cart behaves identically without shared storage or object identity checks. Every return creates a fresh state object. Only coupon retries are suppressed.

The existing calculation rounds the saving down at half ties, leaving the final total rounded up. BigInt keeps the intermediate addition exact. The saving and final total both fit within the safe integer range for every supported coupon input.

## Tests executed and actual results

On Node.js v24.16.0, `node --test repair.test.cjs` passed all 5 tests with 0 failures and 0 skips. The retry stayed at ₹900. Tests also covered serialized state, independent carts, frozen inputs, invalid and unsupported requests, and all four other operations. Rounding was checked against a direct 90% integer calculation for 40 values near zero and Number.MAX_SAFE_INTEGER.

## Remaining limitations

Callers must retain the returned state. The interface cannot detect a stale request carrying an earlier unredeemed state. All successful operations share one flag, so a cart marked applied by another operation is indistinguishable from a redeemed cart. Shipping and points retain the original Number arithmetic and can exceed the safe integer range near its upper limit.
