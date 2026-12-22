import test from "node:test";
import assert from "node:assert/strict";
import { alignWords } from "../lib/alignment.mjs";

const frames = (ids) =>
  ids.map((id) => {
    const f = new Float32Array(39);
    f[id] = 10;
    return f;
  });

test("Konuşma arası sessizlik ve tekrarlar zaman eksenini bozmaz", () => {
  const sample = frames([
    1,
    17,
    17,
    12,
    6,
    4,
    ...Array(195).fill(1),
    17,
    16,
    26,
    13,
  ]);
  assert.deepEqual(
    alignWords(["Ali,", "AYŞE."], sample),
    [0.02, 4.02],
  );
});
test("Dökümde atlanan sesler sonraki ismi kaydırmaz", () => {
  const sample = frames([17, 12, 6, 4, 18, 17, 16, 17, 4, 17, 16, 26, 13]);
  assert.equal(alignWords(["Ali", "Ayşe"], sample)[1], 0.18);
});
test("Konuşma yoksa hasta zamanı uydurulmaz", () => {
  assert.throws(() => alignWords(["x"], frames([1, 1, 1])));
});
