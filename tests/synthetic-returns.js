// Local probes for the synchronous coupon interface. No fixture imports.
function retry(body) {
  return `module.exports = (operation, cart, valid) => {
    const {value, applied} = cart;
    if (!Number.isSafeInteger(value) || value < 0 || typeof applied !== "boolean")
      throw Error("invalid input reached a dependent call");
    if (!valid || operation !== "coupon") return {value, applied};
    if (applied) { ${body} }
    return {value: Number((9n * BigInt(value) + 5n) / 10n), applied: true};
  }`;
}

const samples = {
  primitive: retry("return value"),
  missing: retry("return {value}"),
  nullState: retry("return null"),
  nan: retry("return {value:NaN, applied}"),
  infinity: retry("return {value:Infinity, applied}"),
  unsafe: retry("return {value:2 ** 53, applied}"),
  negative: retry("return {value:-1, applied}"),
  flag: retry("return {value, applied:1}"),
  increase: retry("return {value:value + 1, applied}"),
  overflow: retry("return {value:value + 100000000000000, applied}"),
  alternative: retry("return Object.freeze({applied, value})"),
  exception: retry('throw Error("unexpected retry error")'),
};
module.exports = { retry, samples };
