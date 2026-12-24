// Synthetic fault: charge the discount again on application eleven.
const attempts = new WeakMap();
module.exports = (_, state, valid) => {
  if (!valid) return state;
  const n = (attempts.get(state) || 0) + 1;
  let value = state.value;
  if (!state.applied || n === 11) value -= Number((BigInt(value) + 4n) / 10n);
  const result = { value, applied: true };
  attempts.set(result, n);
  return result;
};
