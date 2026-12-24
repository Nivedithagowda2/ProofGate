// Public evaluation only. First expression is an alternative implementation.
const rules = {
  coupon: {
    alternative: "x - Math.floor(x / 10) - Number(x % 10 >= 6)",
    twentyPercent: "Number((8n * BigInt(x) + 5n) / 10n)",
    roundDown: "Number(9n * BigInt(x) / 10n)",
    flatDiscount: "x - 100",
    cappedSaving: "x - Math.min(120, Number((BigInt(x) + 4n) / 10n))",
  },
  voucher: {
    alternative: "x > 50 ? x - 50 : 0",
    negativeBalance: "x - 50",
    rejectSmall: "x < 50 ? x : x - 50",
    wrongFaceValue: "Math.max(0, x - 40)",
    doubleDebit: "Math.max(0, x - 100)",
  },
  shipping: {
    alternative: "60 + x",
    duplicateFee: "x + 120",
    freeThreshold: "x >= 500 ? x : x + 60",
    percentageFee: "Math.round(x * 1.6)",
    reversedFee: "x - 60",
  },
  points: {
    alternative: "25 + x",
    overwriteBalance: "25",
    zeroIneligible: "x ? x + 25 : 0",
    rewardCap: "Math.min(700, x + 25)",
    tierMultiplier: "x + (x >= 300 ? 50 : 25)",
  },
  stock: {
    alternative: "x + (-2)",
    wrongQuantity: "x - 1",
    restock: "x + 2",
    halveStock: "Math.floor(x / 2)",
    minimumBatch: "x < 10 ? x : x - 2",
  },
};
module.exports = function variants(kind) {
  const variants = {};
  const { alternative } = rules[kind];
  function transition(expression, guard = "!valid || state.applied", shared = false) {
    return [
      shared ? "let used = false;" : "",
      "module.exports = (_, state, valid) => {",
      "  if (" + guard + ") return state;",
      shared ? "  used = true;" : "",
      "  const x = state.value;",
      "  return { value: " + expression + ", applied: true };",
      "};",
    ].join("\n");
  }
  for (const [name, expression] of Object.entries(rules[kind]))
    variants[name] = name === "alternative"
      ? transition(expression, `_ !== "${kind}" || !valid || state.applied`)
      : transition(expression);
  variants.retry = transition(alternative, "!valid");
  variants.sharedState = transition(alternative, "!valid || used", true);
  variants.invalidAccepted = transition(alternative, "state.applied");
  return variants;
};
