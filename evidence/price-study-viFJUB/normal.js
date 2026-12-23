
module.exports = (_, state, valid) => {
  if (!valid || state.applied) return state;
  const x = state.value;
  return {
    value: Math.round(x * 0.9),
    applied: true
  };
};