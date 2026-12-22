import * as ort from "onnxruntime-node";
import { join } from "node:path";
import { words } from "./report.mjs";

// Token IDs from the pinned Turkish Wav2Vec2 vocabulary. Padding is the CTC blank.
const vocabulary = [..."____|pirnsözlehâyakıomügcbşdutçğvfjxwqî"];

const blank = 1,
  rate = 16000,
  stride = 320;
let session;

async function infer(samples) {
  session ??= ort.InferenceSession.create(
    join(process.cwd(), ".models", "turkish.onnx"),
    { intraOpNumThreads: 4 },
  ).catch((e) => {
    session = null;
    throw e;
  });
  const model = await session;
  const x = Float32Array.from(samples);
  let mean = 0,
    variance = 0;
  for (const s of x) mean += s / x.length;
  for (const s of x) variance += (s - mean) ** 2 / x.length;
  const scale = Math.sqrt(variance + 1e-7);
  for (let i = 0; i < x.length; i++) x[i] = (x[i] - mean) / scale;
  const { logits } = await model.run({
    input_values: new ort.Tensor("float32", x, [1, x.length]),
  });
  return logits;
}

// Align overlapping windows with the model's 20 ms frame grid.
async function framesFor(samples) {
  const frames = [];
  const window = rate * 12;
  for (let offset = 0; offset < samples.length; offset += window) {
    const start = Math.max(0, offset - rate);
    const { data, dims } = await infer(
      samples.subarray(start, offset + window + rate),
    );
    for (
      let i = (offset - start) / stride;
      i < dims[1] && i * stride + start < offset + window;
      i++
    ) {
      frames.push(data.subarray(i * dims[2], (i + 1) * dims[2]));
    }
  }
  return frames;
}

// Collapse CTC repeats, keeping real frame times. Align the original letters
// to those observations by edit distance, allowing missed and extra speech.
export function alignWords(tokens, frames) {
  const letters = [],
    observed = [],
    seconds = [],
    indices = [];
  for (const token of tokens) {
    indices.push(letters.length);
    for (const c of token.toLocaleLowerCase("tr"))
      if (vocabulary.indexOf(c) > 4) letters.push(vocabulary.indexOf(c));
  }
  let prev = blank;
  for (const [i, f] of frames.entries()) {
    const n = f.indexOf(Math.max(...f));
    if (n > 4 && n !== prev) {
      observed.push(n);
      seconds.push((i * stride) / rate);
    }
    prev = n;
  }
  const width = observed.length + 1;
  if (!observed.length || width * (letters.length + 1) > 65000000)
    throw Error("Zamanlama verisi uygun değil");
  const path = new Uint8Array((letters.length + 1) * width);
  let before = Float32Array.from({ length: width }, (_, i) => i),
    after = before.slice();
  for (let i = 1; i <= letters.length; i++) {
    after[0] = i;
    for (let j = 1; j < width; j++) {
      const sub =
        before[j - 1] + (letters[i - 1] === observed[j - 1] ? 0 : 1.28);
      const del = before[j] + 1,
        ins = after[j - 1] + 1;
      const best = Math.min(sub, del, ins);
      after[j] = best;
      path[i * width + j] = best === sub ? 1 : best === ins ? 2 : 3;
    }
    [before, after] = [after, before];
  }
  const mapping = [];
  let i = letters.length,
    j = observed.length;
  while (i && j) {
    const op = path[i * width + j];
    if (op === 1) {
      mapping[--i] = seconds[--j];
    } else if (op === 2) j--;
    else mapping[--i] = seconds[j] ?? seconds.at(-1);
  }
  while (i > 0) mapping[--i] = seconds[0];
  return indices.map((k) => mapping[k] ?? seconds.at(-1));
}
export async function timestamps(parts, cards, pcm) {
  const times = [];
  let start = 0;
  for (const part of parts) {
    const chunk = pcm.subarray(
      Math.round(start * rate),
      Math.round(part.end * rate),
    );
    const group = words(part.text).map((m) => m[0]);
    if (group.length) {
      const aligned = alignWords(group, await framesFor(chunk));

      times.push(...aligned.map((t) => start + t));
    }
    start = part.end;
  }
  let index = 0;
  return cards.map((card, i) => {
    const at = times[index];
    index += words(card.name + card.body).length;
    if (i === 0 && !card.name) return 0;
    if (!Number.isFinite(at)) throw Error("Zaman bulunamadı");
    return Math.max(0, Math.round((at - 0.4) * 100) / 100);
  });
}
