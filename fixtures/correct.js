module.exports = (kind, state, valid) => {
  if (!valid || state.applied) return state;
  const value = state.value;
  const result = {
    coupon: value - Number((BigInt(value) + 4n) / 10n),
    voucher: Math.max(0, value - 50),
    shipping: value + 60,
    points: value + 25,
    stock: value - 2,
  };
  if (!Object.hasOwn(result, kind)) return state;
  return { value: result[kind], applied: true };
};
