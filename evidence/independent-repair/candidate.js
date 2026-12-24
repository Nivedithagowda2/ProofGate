module.exports = (kind, { value, applied }, valid) => {
  if (!valid || typeof kind !== 'string' || (kind === 'coupon' && applied)) {
    return { value, applied };
  }
  const next = {
    // Round the saving down at a half tie so the final price rounds up.
    coupon: value - Number((BigInt(value) + 4n) / 10n),
    voucher: Math.max(0, value - 50),
    shipping: value + 60,
    points: value + 25,
    stock: value - 2,
  };
  if (!Object.hasOwn(next, kind)) return { value, applied };
  return { value: next[kind], applied: true };
};
