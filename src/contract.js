const Ajv = require("ajv");
const schema = require("./contract.schema.json");
const validate = new Ajv({ strict: true, ownProperties: true }).compile(schema);

// Independent whole-unit arithmetic. Half ties round up on the final total.
function expectedValue(kind, amount) {
  const x = BigInt(amount);
  switch (kind) {
    case "coupon": return (9n * x + 5n) / 10n;
    case "voucher": return x < 50n ? 0n : x - 50n;
    case "shipping": return x + 60n;
    case "points": return x + 25n;
    case "stock":
      if (x < 2n) throw Error("Stock requires at least two units");
      return x - 2n;
    default: throw Error("Unsupported contract kind");
  }
}

function validateContract(kind, spec) {
  if (!validate(spec)) {
    const e = validate.errors[0];
    throw Error("Invalid contract " + e.instancePath + " " + e.message);
  }
  if (spec.behavior && kind !== "coupon")
    throw Error("Coupon behavior requires the coupon contract");
  if (spec.amounts.length !== spec.expected.length)
    throw Error("Provide one expected result per amount");
  spec.amounts.forEach((amount, i) => {
    const value = expectedValue(kind, amount);
    if (value !== BigInt(spec.expected[i]))
      throw Error("expected[" + i + "] must be " + value + " for input " + amount);
  });
}
module.exports = { validateContract, expectedValue };
