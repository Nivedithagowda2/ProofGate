// Deliberate bug: the retry ignores the applied flag.
module.exports = (kind, { value, applied }, valid) => {
  if (!valid) return { value, applied };
  const next = {
    coupon: Math.round(value * 0.9),
    voucher: Math.max(0, value - 50),
    shipping: value + 60,
    points: value + 25,
    stock: value - 2,
  };
  return { value: next[kind], applied: true };
};
