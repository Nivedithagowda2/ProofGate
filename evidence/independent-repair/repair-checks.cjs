const test = require('node:test');
const assert = require('node:assert/strict');
const processRequest = require('./candidate.js');

test('coupon retries preserve the first result, including after serialization', () => {
  const cart = Object.freeze({ value: 1000, applied: false });
  const first = processRequest('coupon', cart, true);
  assert.deepEqual(first, { value: 900, applied: true });
  const retry = processRequest('coupon', Object.freeze(first), true);
  assert.deepEqual(retry, first);
  const restored = JSON.parse(JSON.stringify(retry));
  assert.deepEqual(processRequest('coupon', restored, true), first);
  assert.deepEqual(cart, { value: 1000, applied: false });
});

test('independent carts can redeem even at identical totals', () => {
  const redeem = value => processRequest('coupon', { value, applied: false }, true);
  const first = redeem(100);
  assert.deepEqual(first, { value: 90, applied: true });
  assert.deepEqual(redeem(100), first);
  assert.deepEqual(redeem(90), { value: 81, applied: true });
  assert.deepEqual(processRequest('coupon', first, true), first);
});

test('rounds 90% half up for every last digit near zero and the safe limit', () => {
  for (let i = 0; i < 20; i++) {
    for (const value of [i, Number.MAX_SAFE_INTEGER - i]) {
      const expected = Number((9n * BigInt(value) + 5n) / 10n);
      const result = processRequest('coupon', { value, applied: false }, true);
      assert.deepEqual(result, { value: expected, applied: true }, String(value));
    }
  }
});

test('invalid requests and unsupported operations preserve either state', () => {
  for (const applied of [false, true]) {
    const cart = Object.freeze({ value: 150, applied });
    for (const kind of ['coupon', 'voucher', 'shipping', 'points', 'stock']) {
      assert.deepEqual(processRequest(kind, cart, false), cart);
    }
    for (const kind of ['unknown', 'constructor', '__proto__', ['coupon'], null]) {
      assert.deepEqual(processRequest(kind, cart, true), cart);
    }
  }
});

test('other operations retain their behavior for both applied flags', () => {
  for (const applied of [false, true]) {
    for (const [kind, value, expected] of [
      ['voucher', 120, 70], ['voucher', 20, 0], ['shipping', 120, 180],
      ['points', 120, 145], ['stock', 120, 118], ['stock', 1, -1],
    ]) {
      const cart = Object.freeze({ value, applied });
      assert.deepEqual(processRequest(kind, cart, true), { value: expected, applied: true });
    }
  }
});
