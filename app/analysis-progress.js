import { useEffect, useRef, useState } from "react";
import { AppWindow, Check } from "lucide-react";
import { estimateProgress } from "../lib/progress.mjs";

export function TabNotice() {
  return (
    <div className="tab-notice">
      <span>
        <AppWindow size={23} />
      </span>
      <div>
        <strong>İşlem bitene kadar bu sekmeyi açık tutun.</strong>
        <p>Sekmeyi kapatmak veya sayfayı yenilemek analizi durdurabilir.</p>
      </div>
    </div>
  );
}

function Listener() {
  const bars = [7, 16, 10, 26, 15, 34, 56, 24, 40, 17, 26, 12];
  const wave = (
    <div className="sound-bars">
      {bars.map((height, i) => (
        <i key={i} style={{ height, animationDelay: -(i % 5) * 0.23 + "s" }} />
      ))}
    </div>
  );
  return (
    <div className="listener" aria-hidden="true">
      {wave}
      <svg viewBox="0 0 120 120" fill="none">
        <circle cx="60" cy="60" r="56" fill="#e4faf8" />
        <circle cx="60" cy="60" r="47" fill="#c6f3ef" />
        <ellipse cx="60" cy="99" rx="30" ry="4" fill="#8edcd7" />
        <g stroke="#0b2945" strokeWidth="4" strokeLinecap="round">
          <path d="M21 63V54a39 39 0 0178 0v9" strokeWidth="7" />
          <path d="M31 31q29-29 58 0" stroke="#01beb9" />
          <rect x="27" y="36" width="66" height="58" rx="26" fill="#fff" />
          <rect x="15" y="54" width="16" height="30" rx="8" fill="#01beb9" />
          <rect x="89" y="54" width="16" height="30" rx="8" fill="#01beb9" />
          <path
            d="M41 62q5 6 10 0m18 0q5 6 10 0m-24 9q5 5 10 0"
            strokeWidth="3.5"
          />
          <path d="M40 71h5m30 0h5" stroke="#ffa897" />
        </g>
      </svg>
      {wave}
    </div>
  );
}

function stamp(value) {
  return (
    Math.floor(value / 60) +
    ":" +
    String(Math.floor(value % 60)).padStart(2, "0")
  );
}

export function AnalysisProgress({ record, duration, title }) {
  const last = record.parts.at(-1);
  const end = last?.end || 0;
  const total = last?.duration || duration;
  const splitting = record.transcript !== null;
  const previous = useRef(null);
  const [percent, setPercent] = useState(() =>
    estimateProgress({
      end,
      duration: total,
      splitting,
      elapsed: 0,
      secondsPerAudioSecond: 0.1,
    }),
  );
  useEffect(() => {
    const start = performance.now();
    const prior = previous.current;
    const rate =
      prior && end > prior.end
        ? Math.min(
            0.8,
            Math.max(
              0.015,
              ((start - prior.start) / 1000 - 2) / (end - prior.end),
            ),
          )
        : 0.1;
    previous.current = { start, end };
    function tick() {
      const value = estimateProgress({
        end,
        duration: total,
        splitting,
        elapsed: (performance.now() - start) / 1000,
        secondsPerAudioSecond: rate,
      });
      setPercent((old) => Math.max(old, value));
    }
    const timer = setInterval(tick, 350);
    return () => clearInterval(timer);
  }, [end, total, splitting]);

  return (
    <div className="analysis-status">
      <Listener />
      <h2 role="status">{title}</h2>
      <div className="progress-label">
        <span>Tahmini ilerleme</span>
        <strong>%{percent}</strong>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label="Tahmini analiz ilerlemesi"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div style={{ width: percent + "%" }} />
      </div>
      <div className="progress-info">
        {splitting ? (
          <>
            <Check size={17} />
            Ses dökümü tamamlandı
          </>
        ) : end > 0 ? (
          <>
            Metne dönüştürülen süre · {stamp(end)} / {stamp(total)}
          </>
        ) : total > 0 ? (
          <>Kayıt süresi · {stamp(total)}</>
        ) : (
          "İlk ses bölümü işleniyor"
        )}
      </div>
      <TabNotice />
    </div>
  );
}
