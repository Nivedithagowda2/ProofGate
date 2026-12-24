// Synthetic fault: each new cart overwrites the previous returned object.
const result = { applied: true };
module.exports = (_, state, valid) => {
  if (!valid || state.applied) return state;
  result.value = state.value - Number((BigInt(state.value) + 4n) / 10n);
  return result;
};
