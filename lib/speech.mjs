export const models = [
  {
    id: "gpt-transcribe",
    label: "GPT-Transcribe",
    note: "Radyoloji terimleri için önerilen",
  },
  {
    id: "gpt-4o-transcribe",
    label: "GPT-4o Transcribe",
    note: "Alternatif model",
  },
  {
    id: "gpt-4o-mini-transcribe",
    label: "GPT-4o Mini",
    note: "Ekonomik · Önceki model",
  },
];

const terms = [
  "supraspinatus",
  "infraspinatus",
  "subscapularis",
  "glenohumeral",
  "akromiyoklaviküler",
  "subakromiyal",
  "subdeltoid",
  "tendinozis",
  "menisküs",
  "kondromalazi",
  "popliteal",
  "efüzyon",
  "sinovyal",
  "servikal",
  "lordoz",
  "lomber",
  "protrüzyon",
  "ekstrüzyon",
  "nöral foramen",
  "dural kese",
  "spinal kanal",
  "Modic",
  "Schmorl",
  "periventriküler",
  "hiperintens",
  "hipointens",
  "parankim",
  "difüzyon",
];

export function speechForm(audio, model) {
  if (!models.some((m) => m.id === model))
    throw Error("Ses modeli desteklenmiyor.");
  const form = new FormData();
  form.set("file", new Blob([audio], { type: "audio/wav" }), "part.wav");
  form.set("model", model);
  const context =
    "Tek hekim Türkçe radyoloji raporları dikte ediyor. Hasta adlarını, sağ ve sol tarafı, olumsuzlukları, ölçüleri, omurga seviyelerini, tekrarları ve düzeltmeleri söylendiği gibi aktar. Yorum veya ek bulgu ekleme.";
  if (model === "gpt-transcribe") {
    form.append("languages[]", "tr");
    for (const term of terms) form.append("keywords[]", term);
    form.set("prompt", context);
  } else {
    form.set("language", "tr");
    form.set("prompt", context + " Terim örnekleri: " + terms.join(", ") + ".");
  }
  return form;
}
