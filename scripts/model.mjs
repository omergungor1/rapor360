import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const file = ".models/turkish.onnx";
const sha = "99080594038fb173684cecf955124c2cf1ea0089e4f24f09eb67a2cbfb866a3b";
const valid = (buf) => createHash("sha256").update(buf).digest("hex") === sha;
if (!valid(await readFile(file).catch(() => Buffer.alloc(0)))) {
  const response = await fetch(
    "https://huggingface.co/onnx-community/wav2vec2-base-760-turkish-ONNX/resolve/3b2c54bdba684411155e09f6e91841ec66da2c8f/onnx/model_quantized.onnx",
  );
  if (!response.ok) throw Error("Model indirilemedi: " + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!valid(bytes)) throw Error("Model dosyası doğrulanamadı.");
  await mkdir(".models", { recursive: true });
  await writeFile(file, bytes);
}
