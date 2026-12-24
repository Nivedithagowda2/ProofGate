// Synthetic fault: only the exact object returned by this module is redeemed.
const redeemed = new WeakSet();
module.exports = (_, state, valid) => {
  if (!valid || redeemed.has(state)) return state;
  const value = state.value - Number((BigInt(state.value) + 4n) / 10n);
  const result = { value, applied: true };
  redeemed.add(result);
  return result;
};
