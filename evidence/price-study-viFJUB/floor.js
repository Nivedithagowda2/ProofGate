
module.exports = (_, state, valid) => {
  if (!valid || state.applied) return state;
  const x = state.value;
  return {
    value: Math.floor(x * 0.9),
    applied: true
  };
};