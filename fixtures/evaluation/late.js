// Synthetic regression. Track returned object identities so retry 3 fails.
const seen = new WeakMap();
module.exports = (_, state, valid) => {
  if (!valid) return state;
  const attempt = (seen.get(state) || 0) + 1;
  const value = !state.applied || attempt === 3 ? Math.round(state.value * .9) : state.value;
  const result = { value, applied: true };
  seen.set(result, attempt);
  return result;
};
