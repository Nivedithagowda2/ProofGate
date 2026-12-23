module.exports = (kind, state, valid) => {
  if (!valid || state.applied) return state;
  const value = state.value;
  const result = {
    coupon: Math.round((value * 9) / 10),
    voucher: Math.max(0, value - 50),
    shipping: value + 60,
    points: value + 25,
    stock: value - 2,
  };
  return { value: result[kind], applied: true };
};
