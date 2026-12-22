"use client";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { createClient } from "@supabase/supabase-js";
import {
  Mic,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  AudioLines,
  ChartColumn,
  FolderOpen,
  LogOut,
  Upload,
  FileAudio,
  ChevronRight,
  ChevronLeft,
  CalendarDays,
  X,
  Sparkles,
  Copy,
  Check,
  Pencil,
  Download,
  Search,
  Files,
  ShieldCheck,
  LoaderCircle,
  RotateCcw,
  FileText,
  ArrowLeft,
  ChevronDown,
} from "lucide-react";
import { format } from "../lib/report.mjs";
import { models } from "../lib/speech.mjs";
import { usePlayback } from "./player";
import { AnalysisProgress, TabNotice } from "./analysis-progress";

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
const storage = db.storage.from("dictations");
const date = (d, options = { dateStyle: "medium", timeStyle: "short" }) =>
  new Date(d).toLocaleString("tr-TR", {
    timeZone: "Europe/Istanbul",
    ...options,
  });
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
function Logo() {
  return (
    <div className="logo">
      <Image
        src="/rapor360-logo.webp"
        alt=""
        unoptimized
        width={46}
        height={46}
      />
      Rapor<span>360</span>
    </div>
  );
}
function Signal() {
  return (
    <div className="signal" aria-hidden="true">
      <svg viewBox="0 0 800 320" preserveAspectRatio="none">
        {Array.from({ length: 45 }, (_, i) => (
          <path
            key={i}
            d={`M -10 ${85 + i * 3} C 140 ${390 - i * 7} 190 ${-115 + i * 9} 400 160 S 660 ${-65 + i * 10} 810 ${136 + i * 2}`}
            fill="none"
            stroke="currentColor"
            opacity={0.22 + i * 0.009}
            strokeWidth=".9"
          />
        ))}
      </svg>
      <div className="orb">
        <Mic size={56} strokeWidth={1.6} />
      </div>
    </div>
  );
}
function Login() {
  const [show, toggle] = useState(false),
    [error, message] = useState(""),
    [busy, setBusy] = useState(false);
  async function login(event) {
    event.preventDefault();
    setBusy(true);
    message("");
    const { error } = await db.auth.signInWithPassword(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (error)
      message(
        error.status === 400
          ? "E-posta veya şifre hatalı."
          : "Giriş yapılamadı. Bağlantınızı kontrol edin.",
      );
    setBusy(false);
  }
  return (
    <main className="login">
      <aside>
        <Logo />
        <div className="pitch">
          <h1>
            Sesinizden rapora,
            <br />
            <span>saniyeler içinde.</span>
          </h1>
          <p>
            Ses kayıtlarınızı metne dönüştürün, hasta raporlarınızı tek bir
            yerde düzenleyin.
          </p>
        </div>
        <Signal />
        <small>
          <ShieldCheck size={18} /> Kişisel ve güvenli çalışma alanı
        </small>
      </aside>
      <section>
        <form onSubmit={login}>
          <Logo />
          <div className="badge">
            <AudioLines size={29} />
          </div>
          <h2>Hoş geldiniz</h2>
          <p>Devam etmek için hesabınıza giriş yapın.</p>
          <label>
            E-posta adresi
            <div className="field">
              <Mail />
              <input
                type="email"
                name="email"
                placeholder="ornek@hastane.com"
                autoComplete="username"
                required
              />
            </div>
          </label>
          <label>
            Şifre
            <div className="field">
              <LockKeyhole />
              <input
                type={show ? "text" : "password"}
                name="password"
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                aria-label={show ? "Şifreyi gizle" : "Şifreyi göster"}
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="primary">
            {busy ? "Giriş yapılıyor…" : "Giriş yap"}
            <ArrowRight />
          </button>
        </form>
      </section>
    </main>
  );
}
export default function Page() {
  const [user, setUser] = useState();
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((event, s) =>
      setUser(s?.user || null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  if (user === undefined)
    return (
      <div className="loading">
        <Logo />
      </div>
    );
  return user ? <Workspace user={user} key={user.id} /> : <Login />;
}
const nav = [
  ["Yeni analiz", AudioLines],
  ["Arşiv", FolderOpen],
  ["İstatistikler", ChartColumn],
];
function ModelSelect({ value, onChange, disabled }) {
  const root = useRef(null);
  const button = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!shown) return;
    function outside(event) {
      if (!root.current?.contains(event.target)) setShown(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [shown]);
  function close() {
    setShown(false);
    button.current?.focus();
  }
  return (
    <div
      className="model-select"
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setShown(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <button
        ref={button}
        className="outline"
        disabled={disabled}
        aria-expanded={shown}
        onClick={() => setShown(!shown)}
      >
        <AudioLines />
        <span>
          <small>Ses modeli</small>
          {models.find((m) => m.id === value).label}
        </span>
        <ChevronDown />
      </button>
      {shown && (
        <div className="box choices" role="group" aria-label="Ses modeli">
          {models.map((m) => (
            <button
              key={m.id}
              aria-pressed={value === m.id}
              onClick={() => {
                onChange(m.id);
                close();
              }}
            >
              <span>
                {m.label}
                <small>{m.note}</small>
              </span>
              {value === m.id && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
const sections = ["analiz", "arsiv", "istatistikler"];
function readRoute() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("kayit");
  const section = sections.indexOf(params.get("sayfa"));
  return { id, tab: section < 0 ? (id ? 1 : 0) : section };
}

function Workspace({ user }) {
  const [model, setModel] = useState(models[0].id);
  const [route, setRoute] = useState(readRoute);
  const { tab, id } = route;
  const analysis = useRef(null);
  const [record, open] = useState(null),
    [file, select] = useState(null),
    [drag, setDrag] = useState(false),
    [busy, status] = useState(""),
    [error, warn] = useState(""),
    [version, refresh] = useState(0);
  const input = useRef();
  const [duration, setDuration] = useState(0);
  function navigate(index, recordingId = null) {
    const url = new URL(window.location.href);
    if (index || recordingId) url.searchParams.set("sayfa", sections[index]);
    else url.searchParams.delete("sayfa");
    if (recordingId) url.searchParams.set("kayit", recordingId);
    else url.searchParams.delete("kayit");
    if (url.href !== window.location.href)
      window.history.pushState(null, "", url);
    setRoute({ tab: index, id: recordingId });
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    function restore() {
      analysis.current?.abort();
      setRoute(readRoute());
      open(null);
      select(null);
      status("");
      warn("");
      setDuration(0);
    }
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      analysis.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!id || record?.id === id) return;
    const controller = new AbortController();
    db.from("recordings")
      .select("*")
      .eq("id", id)
      .eq("owner", user.id)
      .abortSignal(controller.signal)
      .single()
      .then(({ data, error }) => {
        if (controller.signal.aborted) return;
        if (error) {
          warn("Kayıt bulunamadı veya bu kayda erişiminiz yok.");
          const url = new URL(window.location.href);
          url.searchParams.delete("kayit");
          window.history.replaceState(null, "", url);
          setRoute({ tab, id: null });
        } else open(data);
      });
    return () => controller.abort();
  }, [id, record?.id, tab, user.id]);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration);
    };
    audio.src = url;
    return () => {
      audio.onloadedmetadata = null;
      audio.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [file]);
  function go(index) {
    if (busy) return;
    navigate(index);
    open(null);
    select(null);
    warn("");
  }
  function choose(f) {
    setDrag(false);
    warn("");
    if (!f) return;
    if (!f.size || !/[.](aac|m4a|mp3|wav|ogg|flac|webm|mp4)$/i.test(f.name)) {
      warn("Geçerli bir ses dosyası seçin.");
      select(null);
      return;
    }
    setDuration(0);
    select(f);
  }
  function load(id) {
    setDuration(0);
    warn("");
    navigate(tab, id);
  }
  async function analyze() {
    const controller = new AbortController();
    analysis.current = controller;
    warn("");
    let row = record;
    try {
      if (!row) {
        status("Ses yükleniyor");
        const path =
          user.id +
          "/" +
          crypto.randomUUID() +
          "." +
          file.name.split(".").pop().toLowerCase();
        const upload = await storage.upload(path, file);
        if (upload.error)
          throw Error(
            "Yükleme başarısız. Bağlantıyı ve depolama sınırını kontrol edin.",
          );
        const { data, error } = await db
          .from("recordings")
          .insert({ filename: file.name, path, transcription_model: model })
          .select()
          .single();
        if (error) throw Error("Ses yüklendi ancak kayıt oluşturulamadı.");
        if (controller.signal.aborted) return;
        row = data;
        navigate(tab, row.id);
        open(data);
        select(null);
      }
      while (!row.completed_at) {
        status(
          row.transcript === null
            ? "Ses metne dönüştürülüyor"
            : "Hasta raporları ayrıştırılıyor",
        );
        const {
          data: { session },
        } = await db.auth.getSession();
        const response = await fetch("/api/analyze", {
          signal: controller.signal,
          method: "POST",
          headers: {
            Authorization: "Bearer " + session.access_token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ id: row.id }),
        });
        const result = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) throw Error(result.error);
        row = result;
        open(row);
      }
    } catch (e) {
      if (controller.signal.aborted) return;
      warn(
        e instanceof SyntaxError || e instanceof TypeError
          ? "Bağlantı kesildi. Arşivden devam edebilirsiniz."
          : e.message,
      );
    } finally {
      if (analysis.current === controller) {
        analysis.current = null;
        status("");
        refresh((v) => v + 1);
      }
    }
  }
  const name = user.user_metadata.full_name || user.email;
  return (
    <>
      <header>
        <div className="wrap">
          <Logo />
          <nav>
            {nav.map(([title, Icon], i) => (
              <button
                key={i}
                disabled={!!busy}
                className={tab === i ? "active" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {title}
              </button>
            ))}
          </nav>
          <div className="account">
            <b title={name}>
              {name
                .replace("Dr. ", "")
                .split(" ")
                .map((s) => s[0])
                .join("")
                .slice(0, 2)
                .toLocaleUpperCase("tr")}
            </b>
            <button
              title="Çıkış yap"
              disabled={!!busy}
              onClick={() => db.auth.signOut({ scope: "local" })}
            >
              <LogOut />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap content">
        {error && <p role="alert">{error}</p>}
        {id && !record ? (
          <p role="status">Kayıt açılıyor…</p>
        ) : record ? (
          <>
            <button className="back" disabled={!!busy} onClick={() => go(tab)}>
              <ArrowLeft /> Geri dön
            </button>
            <h1>{record.filename}</h1>
            <p>
              Ses modeli ·{" "}
              {models.find((m) => m.id === record.transcription_model)?.label}
            </p>
            {record.completed_at ? (
              <Reports key={record.id} row={record} update={open} />
            ) : (
              <section className="box progress">
                {busy ? (
                  <AnalysisProgress
                    record={record}
                    duration={duration}
                    title={busy}
                  />
                ) : (
                  <>
                    <AudioLines size={38} />
                    <h2>Analiz tamamlanmadı</h2>
                    <button className="primary" onClick={analyze}>
                      Analize devam et
                    </button>
                  </>
                )}
                {record.parts.length > 0 && (
                  <p className="raw">
                    {record.parts.map((p) => p.text).join(" ")}
                  </p>
                )}
              </section>
            )}
          </>
        ) : tab === 2 ? (
          <Stats />
        ) : (
          <>
            {tab === 0 && (
              <>
                <div className="row intro">
                  <div>
                    <h1>Yeni analiz</h1>
                    <p>Ses kaydınızı yükleyerek hasta raporlarını oluşturun.</p>
                  </div>
                  <small>
                    <CalendarDays />
                    {date(today(), {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      weekday: "long",
                    })}
                  </small>
                </div>
                <section className="box upload">
                  <input
                    ref={input}
                    hidden
                    type="file"
                    accept=".aac,.m4a,.mp3,.wav,.ogg,.flac,.webm,.mp4"
                    onChange={(e) => {
                      choose(e.target.files[0]);
                      e.target.value = "";
                    }}
                  />
                  <div
                    className={"drop " + (drag ? "drag" : "")}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDrag(true);
                    }}
                    onDragLeave={() => setDrag(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (!busy) choose(e.dataTransfer.files[0]);
                    }}
                  >
                    {file ? (
                      <>
                        <FileAudio size={48} />
                        <h2>{file.name}</h2>
                        <p>{(file.size / 1048576).toFixed(2)} MB</p>
                        <button
                          className="outline"
                          disabled={!!busy}
                          onClick={() => select(null)}
                        >
                          <X />
                          Kaldır
                        </button>
                      </>
                    ) : (
                      <>
                        <Signal />
                        <h2>Ses dosyanızı buraya bırakın</h2>
                        <p>veya cihazınızdan bir dosya seçin</p>
                        <button
                          className="outline"
                          disabled={!!busy}
                          onClick={() => input.current.click()}
                        >
                          <Upload />
                          Dosya seç
                        </button>
                      </>
                    )}
                  </div>
                  {busy === "Ses yükleniyor" && <TabNotice />}
                  <div className="row foot">
                    <small>
                      <FileAudio /> MP3, WAV, AAC, M4A, MP4, OGG, FLAC, WEBM
                    </small>
                    <div className="analysis-controls">
                      <ModelSelect
                        value={model}
                        onChange={setModel}
                        disabled={!!busy}
                      />
                      <button
                        className="primary"
                        disabled={!file || !!busy}
                        onClick={analyze}
                      >
                        {busy ? (
                          <LoaderCircle className="spin" />
                        ) : (
                          <Sparkles />
                        )}
                        {busy || "Analiz et"}
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}
            <History
              key={tab + "-" + version}
              recent={!tab}
              more={() => go(1)}
              load={load}
              busy={busy}
            />
          </>
        )}
      </main>
    </>
  );
}
function History({ recent, more, load, busy }) {
  const [query, search] = useState(""),
    [page, setPage] = useState(0),
    [rows, list] = useState(null);
  const size = recent ? 4 : 10;
  useEffect(() => {
    let live = true;
    db.from("recordings")
      .select("id,filename,created_at,report_count,completed_at")
      .ilike("filename", "%" + query + "%")
      .order("created_at", { ascending: false })
      .range(page * size, page * size + size)
      .then(({ data }) => {
        if (live) list(data || false);
      });
    return () => {
      live = false;
    };
  }, [query, page, size]);
  return (
    <section>
      <div className="row history">
        {recent ? (
          <>
            <h2>Son analizler</h2>
            <button className="link" onClick={more}>
              Tümünü gör <ArrowRight />
            </button>
          </>
        ) : (
          <>
            <h1>Arşiv</h1>
            <div className="field">
              <Search />
              <input
                aria-label="Dosya ara"
                placeholder="Dosya ara"
                value={query}
                onChange={(e) => {
                  setPage(0);
                  search(e.target.value);
                }}
              />
            </div>
          </>
        )}
      </div>
      <div className="box">
        {!rows?.length ? (
          <p className="empty">
            {rows === false
              ? "Arşiv alınamadı."
              : !rows
                ? "Yükleniyor…"
                : query
                  ? "Dosya bulunamadı."
                  : "Henüz analiz yok."}
          </p>
        ) : (
          rows.slice(0, size).map((r) => (
            <button
              key={r.id}
              disabled={!!busy}
              className="item"
              onClick={() => load(r.id)}
            >
              <span className="badge">
                <FileAudio />
              </span>
              <strong>{r.filename}</strong>
              <span>{date(r.created_at)}</span>
              <em>{r.completed_at ? r.report_count + " rapor" : "Devam et"}</em>
              <ChevronRight />
            </button>
          ))
        )}
      </div>
      {!recent && (
        <div className="pager">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            <ChevronLeft />
          </button>
          {page + 1}
          <button
            disabled={!(rows?.length > size)}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  );
}

function Reports({ row, update }) {
  const [editing, edit] = useState(-1),
    [saving, saveBusy] = useState(false),
    [error, warn] = useState(""),
    [copied, mark] = useState(null),
    [query, search] = useState("");
  const menu = useRef();
  const { player, cardPlay, active } = usePlayback(db, row);
  const pendingCopy = useRef(),
    feedback = useRef();
  useEffect(
    () => () => {
      clearTimeout(pendingCopy.current);
      clearTimeout(feedback.current);
    },
    [],
  );
  async function copy(value, i, field = "body") {
    clearTimeout(pendingCopy.current);
    try {
      await navigator.clipboard.writeText(value);
      mark({ i, field });
    } catch {
      mark({ error: true });
    }
    clearTimeout(feedback.current);
    feedback.current = setTimeout(() => mark(null), 1800);
  }
  function copyText(event, value, i, field) {
    clearTimeout(pendingCopy.current);
    if (event.detail === 0) return copy(value, i, field);
    if (event.detail === 1 && !window.getSelection()?.toString())
      pendingCopy.current = setTimeout(() => copy(value, i, field), 300);
  }
  async function save(e, i) {
    e.preventDefault();
    saveBusy(true);
    warn("");
    const cards = row.cards.with(
      i,
      Object.fromEntries(new FormData(e.currentTarget)),
    );
    const { data, error } = await db
      .from("recordings")
      .update({ cards })
      .eq("id", row.id)
      .eq("revision", row.revision)
      .select()
      .single();
    if (error)
      warn(
        "Değişiklik kaydedilemedi. Başka bir oturumda güncellendiyse kaydı yeniden açın.",
      );
    else {
      update(data);
      edit(-1);
    }
    saveBusy(false);
  }
  function download(type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([format(row.cards, type)], { type: "application/octet-stream" }),
    );
    a.download = row.filename.replace(/\.[^.]+$/, "") + "." + type;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    menu.current.open = false;
  }
  const visible = row.cards
    .map((c, i) => ({ ...c, i }))
    .filter((c) =>
      c.name.toLocaleLowerCase("tr").includes(query.toLocaleLowerCase("tr")),
    );
  return (
    <>
      {player}
      <div className="row tools">
        <small>{date(row.created_at)}</small>
        <details ref={menu}>
          <summary className="primary">
            <Download />
            Dışa aktar
            <ChevronDown />
          </summary>
          <div className="box menu">
            {["json", "txt", "csv"].map((t) => (
              <button key={t} onClick={() => download(t)}>
                {t.toUpperCase()}
              </button>
            ))}
          </div>
        </details>
      </div>
      <details className="box source">
        <summary>
          <FileText />
          Ham metin
          <ChevronDown />
        </summary>
        <p className="raw">{row.transcript}</p>
      </details>
      <div className="row history">
        <h2>Hasta raporları ({row.report_count})</h2>
        <div className="field">
          <Search />
          <input
            disabled={editing >= 0}
            placeholder="Hasta ara"
            aria-label="Hasta ara"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
      </div>
      <p>
        Adı veya raporu kopyalamak için tek, düzenlemek için çift tıklayın.
        Hasta adlarını ve tıbbi terimleri ses kaydıyla doğrulayın.
      </p>
      {!visible.length && <p>Hasta bulunamadı.</p>}
      {visible.map(({ name, body, i }) => (
        <article
          key={i}
          className={"box report-card" + (active === i ? " listening" : "")}
          onDoubleClick={(e) => {
            clearTimeout(pendingCopy.current);
            if (e.target.closest("button:not(.copy-text)")) return;
            if (editing < 0) edit(i);
          }}
        >
          {editing === i ? (
            <form onSubmit={(e) => save(e, i)}>
              <label>
                Hasta adı
                <input name="name" defaultValue={name} />
              </label>
              <label>
                Rapor
                <textarea name="body" rows="7" defaultValue={body} />
              </label>
              <div className="actions">
                <button
                  type="button"
                  onClick={(e) => {
                    const f = e.currentTarget.form;
                    f.elements.namedItem("name").value = row.original[i].name;
                    f.elements.namedItem("body").value = row.original[i].body;
                  }}
                >
                  <RotateCcw />
                  İlk hali
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => edit(-1)}
                >
                  Vazgeç
                </button>
                <button disabled={saving} className="primary">
                  <Check />
                  Kaydet
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="row">
                <div className="patient-title">
                  {cardPlay(i, name)}
                  <h3>
                    {name ? (
                      <button
                        className="copy-text"
                        title="Hasta adını kopyala"
                        onClick={(e) =>
                          copyText(e, name.replace(/[.,:;]+$/, ""), i, "name")
                        }
                      >
                        {name.replace(/[.,:;]+$/, "")}
                      </button>
                    ) : (
                      "İsim belirlenemedi"
                    )}
                  </h3>
                </div>
                <div className="actions">
                  <button disabled={editing >= 0} onClick={() => edit(i)}>
                    <Pencil />
                    Düzenle
                  </button>
                  <button className="link" onClick={() => copy(body, i)}>
                    {copied?.i === i && copied.field === "body" ? (
                      <>
                        <Check /> Kopyalandı
                      </>
                    ) : (
                      <>
                        <Copy />
                        Kopyala
                      </>
                    )}
                  </button>
                </div>
              </div>
              <button
                className="copy-text raw"
                title="Raporu kopyala"
                onClick={(e) => copyText(e, body, i, "body")}
              >
                {body}
              </button>
            </>
          )}
        </article>
      ))}
      {copied && (
        <div className="copy-toast" role="status">
          {copied.error ? (
            "Pano izni gerekli."
          ) : (
            <>
              <Check />
              {copied.field === "name"
                ? "Hasta adı kopyalandı"
                : "Rapor kopyalandı"}
            </>
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
function Stats() {
  const [month, choose] = useState(today().slice(0, 7)),
    [result, set] = useState();
  useEffect(() => {
    let live = true;
    if (month)
      db.rpc("daily_reports", {
        first_day: month + "-01",
        last_day:
          month + "-" + new Date(...month.split("-").map(Number), 0).getDate(),
      }).then(({ data }) => {
        if (live) set(data || false);
      });
    return () => {
      live = false;
    };
  }, [month]);
  const total = (k) =>
    result?.length ? result.reduce((a, b) => a + b[k], 0) : 0;
  const max = Math.max(1, ...(result || []).map((r) => r.reports));
  return (
    <>
      <div className="row history">
        <h1>İstatistikler</h1>
        <input
          aria-label="Ay"
          type="month"
          value={month}
          onChange={(e) => {
            if (e.target.value) {
              choose(e.target.value);
              set();
            }
          }}
        />
      </div>
      {result ? (
        <>
          <div className="stats">
            {[
              [AudioLines, "İşlenen ses dosyası", "files"],
              [Files, "Oluşturulan hasta raporu", "reports"],
            ].map(([Icon, title, key]) => (
              <div className="box" key={key}>
                <span className="badge">
                  <Icon />
                </span>
                <p>{title}</p>
                <h1>{total(key)}</h1>
              </div>
            ))}
          </div>
          <section className="box chart">
            <h2>Günlük rapor sayısı</h2>
            {!result.length && <p>Bu ay tamamlanan analiz yok.</p>}
            {result.map((r) => (
              <div className="day" key={r.day}>
                <span>{date(r.day, { day: "numeric", month: "short" })}</span>
                <div>
                  <b style={{ width: (r.reports / max) * 100 + "%" }} />
                </div>
                <strong>{r.reports}</strong>
              </div>
            ))}
          </section>
        </>
      ) : (
        <p>{result === false ? "İstatistikler alınamadı." : "Yükleniyor…"}</p>
      )}
    </>
  );
}
