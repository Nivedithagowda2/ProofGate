
module.exports = (_, state, valid) => {
  if (!valid || state.applied) return state;
  const x = state.value;
  return {
    value: Math.floor((x * 9 + 5) / 10),
    applied: true
  };
};