import { test } from "node:test";
import assert from "node:assert/strict";
import { split, format } from "../lib/report.mjs";

test("Metin satır ve noktalama dahil kayıpsız ayrılır", () => {
  const text =
    "Başlangıç. Ali Kaya.\r\n  Sol omuz. Ayşe Deniz Yılmaz Diz sağ.  ";
  const cards = split(text, [
    { start: 1, last: 2 },
    { start: 5, last: 7 },
  ]);
  assert.equal(cards.map((c) => c.name + c.body).join(""), text);
  assert.equal(cards[1].body, "\r\n  Sol omuz. ");
  assert.equal(cards[2].name, "Ayşe Deniz Yılmaz");
  assert.deepEqual(JSON.parse(format(cards, "json")), cards);
});
test("İsim bulunmadığında döküm korunur", () => {
  assert.deepEqual(split("dikte", []), [{ name: "", body: "dikte" }]);
});
test("Çakışan ve geçersiz sınırlar kabul edilmez", () => {
  assert.throws(() =>
    split("A B C", [
      { start: 0, last: 1 },
      { start: 1, last: 2 },
    ]),
  );
  assert.throws(() => split("A B C", [{ start: 1, last: 3 }]));
});
test("CSV tırnak ve formül koruması", () => {
  assert.ok(
    format([{ name: "+A", body: '"B"' }], "csv").endsWith(`"'+A";"""B"""`),
  );
});
