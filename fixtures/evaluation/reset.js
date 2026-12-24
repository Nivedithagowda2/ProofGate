// Synthetic fault: an invalid request clears a previous redemption.
module.exports = (_, state, valid) => {
  if (!valid) return { value: state.value, applied: false };
  if (state.applied) return state;
  const value = state.value - Number((BigInt(state.value) + 4n) / 10n);
  return { value, applied: true };
};
