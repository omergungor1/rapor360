"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import {
  Play,
  Pause,
  AudioLines,
  Gauge,
  RotateCcw,
  RotateCw,
  LoaderCircle,
} from "lucide-react";

const mediaTypes = {
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  flac: "audio/flac",
  webm: "audio/webm",
  ogg: "audio/ogg",
};

function clock(time) {
  const seconds = Math.max(0, Math.floor(time || 0));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export function usePlayback(db, row) {
  const audio = useRef(null),
    source = useRef(null),
    marks = useRef(null),
    action = useRef(0);
  const [started, setStarted] = useState(false),
    [speed, setSpeed] = useState(1),
    [playing, setPlaying] = useState(false),
    [position, setPosition] = useState(0),
    [duration, setDuration] = useState(0),
    [times, setTimes] = useState([]),
    [waiting, wait] = useState(null),
    [error, warn] = useState("");
  const mediaType = mediaTypes[row.path.split(".").pop().toLowerCase()];
  const request = useCallback(
    async (mode) => {
      if (mode === "marks") {
        const { data } = await db
          .from("playback_marks")
          .select("starts")
          .eq("recording_id", row.id)
          .maybeSingle();
        if (data?.starts) return data.starts;
      }
      if (mode === "audio") {
        const type = mediaType;
        if (type && audio.current?.canPlayType(type)) {
          const { data, error } = await db.storage
            .from("dictations")
            .download(row.path);
          if (error || !data?.size)
            throw Error(
              "Ses dosyasına erişilemedi. Oturumunuzu ve bağlantınızı kontrol edin.",
            );
          return data.slice(0, data.size, type);
        }
      }
      const {
        data: { session },
      } = await db.auth.getSession();
      if (!session) throw Error("Oturumunuz sona erdi. Yeniden giriş yapın.");
      const response = await fetch("/api/playback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({
          id: row.id,
          mode: mode === "marks" ? "marks" : "audio",
        }),
      });
      if (!response.ok)
        throw Error(
          mode === "marks"
            ? "Hasta başlangıcı bulunamadı. Tekrar deneyin."
            : "Ses dönüştürülemedi (HTTP " +
                response.status +
                "). Tekrar deneyin.",
        );
      return mode === "marks" ? response.json() : response.blob();
    },
    [db, row.id, row.path, mediaType],
  );

  const prepare = useCallback(() => {
    if (!marks.current)
      marks.current = request("marks")
        .then((list) => {
          setTimes(list);
          return list;
        })
        .catch((e) => {
          marks.current = null;
          throw e;
        });
    return marks.current;
  }, [request]);
  useEffect(() => {
    const el = audio.current;
    prepare().catch(() => {});
    return () => {
      action.current = null;
      el.pause();
      if (el.src) URL.revokeObjectURL(el.src);
    };
  }, [prepare]);

  const active = started
    ? times.findLastIndex((t) => t <= position + 0.01)
    : -1;
  async function listen(index = -1, convert = false) {
    const el = audio.current;
    if (!convert && waiting === index) {
      action.current = null;
      wait(null);
      return;
    }
    if (index >= 0 && index === active && !el.paused) {
      el.pause();
      return;
    }
    const current = Symbol();
    action.current = current;
    el.pause();
    wait(index);
    warn("");
    try {
      source.current ??= request(convert ? "convert" : "audio").catch((e) => {
        source.current = null;
        throw e;
      });
      const [blob, list] = await Promise.all([
        source.current,
        index >= 0 ? prepare() : null,
      ]);
      if (current !== action.current) return;
      if (!el.src) el.src = URL.createObjectURL(blob);
      const target = index < 0 ? 0 : list[index];
      if (!Number.isFinite(target)) throw Error("Başlangıç zamanı bulunamadı.");
      el.currentTime = target;
      setPosition(target);
      await el.play();
    } catch (e) {
      if (
        current === action.current &&
        !convert &&
        e.name === "NotSupportedError" &&
        mediaType &&
        el.canPlayType(mediaType)
      ) {
        URL.revokeObjectURL(el.src);
        el.removeAttribute("src");
        source.current = null;
        return listen(index, true);
      }
      if (current === action.current)
        warn(
          e.name === "NotAllowedError"
            ? "Başlatmak için oynat düğmesine dokunun."
            : e.message,
        );
    } finally {
      if (current === action.current) wait(null);
    }
  }
  function seek(t) {
    audio.current.currentTime = Math.min(duration, Math.max(0, t));
  }
  function changeSpeed(rate) {
    const el = audio.current;
    el.preservesPitch = true;
    el.defaultPlaybackRate = rate;
    el.playbackRate = rate;
    setSpeed(rate);
  }
  const player = (
    <>
      <audio
        ref={audio}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onDurationChange={(e) => {
          if (Number.isFinite(e.currentTarget.duration))
            setDuration(e.currentTarget.duration);
        }}
        onPlaying={() => {
          setPlaying(true);
          setStarted(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <section className="deck" aria-label="Ses oynatıcı">
        <div className="deck-title">
          <AudioLines />
          <strong>
            {waiting !== null
              ? waiting >= 0 && !times.length
                ? "Hasta zamanları eşleştiriliyor…"
                : "Ses hazırlanıyor…"
              : row.cards[active]?.name.replace(/[.,:;]+$/, "") || "Ses kaydı"}
          </strong>
        </div>
        <div className="playback-speed" role="group" aria-label="Oynatma hızı">
          <span>
            <Gauge size={18} aria-hidden="true" /> Hız
          </span>
          {[0.5, 0.75, 0.9, 1].map((rate) => (
            <button
              key={rate}
              type="button"
              aria-pressed={speed === rate}
              onClick={() => changeSpeed(rate)}
            >
              {rate.toLocaleString("tr-TR")}×
            </button>
          ))}
        </div>
        <div className="transport">
          <div className="deck-buttons">
            <button
              title="5 saniye geri"
              disabled={!duration || waiting !== null}
              onClick={() => seek(position - 5)}
            >
              <RotateCcw />5
            </button>
            <button
              className="main-play"
              aria-label={playing ? "Duraklat" : "Oynat"}
              disabled={waiting !== null}
              onClick={() => {
                if (playing) audio.current.pause();
                else if (!audio.current.src) listen();
                else {
                  warn("");
                  audio.current.play().catch(() => warn("Ses oynatılamadı."));
                }
              }}
            >
              {waiting !== null ? (
                <LoaderCircle className="spin" />
              ) : playing ? (
                <Pause fill="currentColor" />
              ) : (
                <Play fill="currentColor" />
              )}
            </button>
            <button
              title="5 saniye ileri"
              disabled={!duration || waiting !== null}
              onClick={() => seek(position + 5)}
            >
              5<RotateCw />
            </button>
          </div>
          <div className="timeline">
            <time>{clock(position)}</time>
            <input
              type="range"
              aria-label="Kayıtta ilerle"
              aria-valuetext={clock(position)}
              min="0"
              max={duration || 1}
              step=".01"
              disabled={!duration || waiting !== null}
              value={position}
              style={{
                "--played": (duration ? (position / duration) * 100 : 0) + "%",
              }}
              onChange={(e) => seek(Number(e.target.value))}
            />
            <time>{clock(duration || row.parts.at(-1)?.duration)}</time>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
    </>
  );
  function cardPlay(i, name) {
    const current = playing && active === i;
    const label =
      (current ? "Duraklat" : "Oynat") +
      " · " +
      (name || "İsimsiz bölüm") +
      (times[i] != null ? " · " + clock(times[i]) : "");
    return (
      <button
        title={label}
        aria-label={label}
        className="card-play"
        aria-pressed={current}
        onClick={() => listen(i)}
      >
        {waiting === i ? (
          <LoaderCircle className="spin" />
        ) : current ? (
          <Pause fill="currentColor" />
        ) : (
          <Play fill="currentColor" />
        )}
      </button>
    );
  }
  return { player, cardPlay, active };
}
