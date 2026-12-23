
module.exports = (_, state, valid) => {
  if (!valid || state.applied) return state;
  const x = state.value;
  return {
    value: x - Math.round(x / 10),
    applied: true
  };
};