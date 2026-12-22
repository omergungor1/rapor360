import test from "node:test";
import assert from "node:assert/strict";
import { models, speechForm } from "../lib/speech.mjs";
test("Varsayılan model Türkçe ve terim ipuçlarını ayrı alır", () => {
  const form = speechForm(new Uint8Array(), models[0].id);
  assert.equal(form.get("model"), "gpt-transcribe");
  assert.equal(form.get("file").type, "audio/wav");
  assert.deepEqual(form.getAll("languages[]"), ["tr"]);
  assert.equal(form.has("language"), false);
  assert.ok(form.getAll("keywords[]").includes("supraspinatus"));
});
test("4o modelleri tek dil ve radyoloji istemi kullanır", () => {
  for (const model of models.slice(1)) {
    const form = speechForm(new Uint8Array(), model.id);
    assert.equal(form.get("model"), model.id);
    assert.equal(form.get("language"), "tr");
    assert.equal(form.has("keywords[]"), false);
    assert.match(form.get("prompt"), /supraspinatus/);
  }
});
test("Tanımsız modeller reddedilir", () =>
  assert.throws(() => speechForm(null, "unknown")));
