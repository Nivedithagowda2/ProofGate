// Review draft. Only probe.toString() travels into the generated suite.
function probe(step, kind, { amounts, expected }, applications) {
  amounts.forEach((value, i) => {
    const apply = (state) => step(kind, state, true);
    const fresh = () => ({ value, applied: false });
    test(i + " control", () =>
      expect(step(kind, fresh(), false)).toEqual(fresh()),
    );
    test(i + " weak", () => {
      const first = apply(fresh());
      const initial = first.value;
      expect(apply(first).value).toBe(initial);
    });
    test(i + " first", () =>
      expect(apply(fresh())).toEqual({ value: expected[i], applied: true }),
    );
    test(i + " repeat", () =>
      expect(apply(apply(fresh()))).toEqual({
        value: expected[i],
        applied: true,
      }),
    );
    test(i + " retries", () => {
      let state = fresh();
      const history = [];
      for (let n = 1; n <= applications; n++) {
        state = apply(state);
        history.push({ ...state });
      }
      expect(history).toEqual(Array.from({ length: applications }, () => ({
        value: expected[i], applied: true,
      })));
    });
    test(i + " independent", () => {
      apply(fresh());
      expect(apply(fresh())).toEqual({ value: expected[i], applied: true });
    });
    if (kind !== "coupon") return;
    const redeemed = { value: expected[i], applied: true };
    test(i + " reconstructed", () => {
      const restored = JSON.parse(JSON.stringify(apply(fresh())));
      expect(apply(restored)).toEqual(redeemed);
    });
    test(i + " invalidAfter", () => {
      const first = apply(fresh());
      const before = { ...first };
      const invalid = step(kind, first, false);
      // Snapshot both references before a retry can repair a mutated flag.
      const history = [before, { ...first }, { ...invalid }, apply(invalid)];
      expect(history).toEqual([redeemed, redeemed, redeemed, redeemed]);
    });
    test(i + " interleaved", () => {
      // Preserve the wraparound pair of the original 17 examples.
      const j = (i + 1) % (i < 17 ? Math.min(17, amounts.length) : amounts.length);
      const other = { value: expected[j], applied: true };
      const a = apply(fresh());
      const history = [{ ...a }];
      const b = apply({ value: amounts[j], applied: false });
      history.push({ ...a }, { ...b });
      const retryA = apply(a);
      history.push({ ...retryA }, { ...b });
      const retryB = apply(b);
      history.push({ ...retryA }, { ...retryB });
      expect(history).toEqual([redeemed, redeemed, other, redeemed, other, redeemed, other]);
    });

    // State has two scalar fields. Copy immediately, before any subsequent step.
    // Keep actual references live too, so delayed writes remain observable.
    function scenario(name, run) {
      test(i + " " + name, () => {
        const actual = [];
        const wanted = [];
        const prior = [];
        const priorExpected = [];
        const inputs = [];
        const savedInputs = [];
        const copy = state => ({ ...state });
        function call(op, input, valid, from, to) {
          const before = copy(input);
          const result = step(op, input, valid);
          actual.push({
            before, after: copy(input), result: copy(result),
            earlier: prior.map(copy), inputs: inputs.map(copy),
          });
          wanted.push({
            before: copy(from), after: before, result: copy(to),
            earlier: priorExpected.map(copy), inputs: savedInputs.map(copy),
          });
          prior.push(result);
          priorExpected.push(copy(to));
          inputs.push(input);
          savedInputs.push(before);
          return result;
        }
        run(call);
        expect(actual).toEqual(wanted);
      });
    }

    scenario("immutable", call => {
      const cart = fresh();
      call(kind, cart, false, fresh(), fresh());
      const first = call(kind, cart, true, fresh(), redeemed);
      call(kind, first, false, redeemed, redeemed);
      call(kind, first, true, redeemed, redeemed);
    });

    for (const valid of [true, false]) {
      scenario(valid ? "replayValid" : "replayInvalid", call => {
        const original = fresh();
        const seed = { ...original };
        const target = valid ? redeemed : fresh();
        // No returned cart is fed into this sequence.
        for (const input of [original, original, { ...seed }, JSON.parse(JSON.stringify(seed))]) {
          call(kind, input, valid, seed, target);
        }
      });
    }

    for (const op of ["unlisted", "unknown_action"]) {
      scenario("unsupported_" + op, call => {
        const cart = fresh();
        // Observe unknown results without making later arithmetic depend on them.
        call(op, cart, true, fresh(), fresh());
        call(op, cart, false, fresh(), fresh());
        const first = call(kind, cart, true, fresh(), redeemed);
        call(op, first, true, redeemed, redeemed);
        call(op, first, false, redeemed, redeemed);
        call(kind, first, true, redeemed, redeemed);
      });
    }

    scenario("retained", call => {
      const j = (i + 1) % amounts.length;
      const b = { value: amounts[j], applied: false };
      const startB = { ...b };
      const endB = { value: expected[j], applied: true };
      const a = call(kind, fresh(), true, fresh(), redeemed);
      call("unlisted", b, true, startB, startB);
      call(kind, a, false, redeemed, redeemed);
      const done = call(kind, b, true, startB, endB);
      call("unknown_action", a, true, redeemed, redeemed);
      call(kind, done, true, endB, endB);
      call(kind, a, true, redeemed, redeemed);
    });
  });
}

module.exports = { probe };
