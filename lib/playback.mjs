import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ffmpeg from "ffmpeg-static";

const run = promisify(execFile);
export async function decode(db, path, pcm) {
  const { data } = await db.storage.from("dictations").download(path);
  if (!data) throw Error("Dosya bulunamadı");
  const dir = await mkdtemp(join(tmpdir(), "playback-"));
  try {
    const file = join(dir, "input");
    await writeFile(file, new Uint8Array(await data.arrayBuffer()));
    const format = pcm
      ? ["-ar", "16000", "-f", "s16le"]
      : ["-ar", "44100", "-b:a", "96k", "-f", "mp3"];
    const { stdout } = await run(
      ffmpeg,
      [
        "-nostdin",
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-format_whitelist",
        "aac,mp3,wav,mov,matroska,webm,ogg,flac,asf",
        "-i",
        file,
        "-vn",
        "-ac",
        "1",
        ...format,
        "pipe:1",
      ],
      {
        encoding: "buffer",
        windowsHide: true,
        timeout: 120000,
        maxBuffer: 512 * 1024 * 1024,
      },
    );
    return pcm
      ? new Int16Array(stdout.buffer, stdout.byteOffset, stdout.length / 2)
      : stdout;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
const pending = new Map();
export async function readMarks(db, row) {
  const { data, error } = await db
    .from("playback_marks")
    .select("starts")
    .eq("recording_id", row.id)
    .maybeSingle();
  if (error) throw error;
  if (data) return data.starts;
  if (!pending.has(row.id)) {
    const promise = (async () => {
      // Native ONNX libraries are needed only for recordings without marks.
      const { timestamps } = await import("./alignment.mjs");
      const pcm = await decode(db, row.path, true);
      const starts = await timestamps(row.parts, row.original, pcm);
      const { error } = await db
        .from("playback_marks")
        .insert({ recording_id: row.id, starts });
      if (error && error.code !== "23505") throw error;
      return starts;
    })().finally(() => pending.delete(row.id));
    pending.set(row.id, promise);
  }
  return pending.get(row.id);
}
