
module.exports = (_, state, valid) => {
  if (!valid || state.applied) return state;
  const x = state.value;
  return {
    value: Math.max(x - 500, Math.round(x * 0.9)),
    applied: true
  };
};