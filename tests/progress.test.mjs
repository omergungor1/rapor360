import test from "node:test";
import assert from "node:assert/strict";
import { estimateProgress } from "../lib/progress.mjs";
const estimate = (elapsed, options = {}) =>
  estimateProgress({
    end: 0,
    duration: 480,
    splitting: false,
    secondsPerAudioSecond: 0.1,
    elapsed,
    ...options,
  });
test("İlk bölümde ve süresi bilinmeyen kayıtta tahmin ilerler", () => {
  for (const duration of [0, 480])
    assert.ok(estimate(10, { duration }) > estimate(0, { duration }));
});
test("Devam eden analiz doğrulanan süreden başlar ve onaylanmamış bölümü aşmaz", () => {
  assert.equal(estimate(0, { end: 240 }), 45);
  assert.ok(estimate(3600, { end: 240 }) < (90 * (240 + 170)) / 480);
});
test("Ayrıştırma bitmeden yüzde yüz gösterilmez", () => {
  assert.equal(estimate(0, { splitting: true }), 90);
  assert.equal(estimate(120, { splitting: true }), 99);
});
