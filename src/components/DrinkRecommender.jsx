import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Loader2, RotateCcw, ArrowRight, Mic, MicOff } from "lucide-react";
import useAudioRecorder from "@/hooks/useAudioRecorder";
import { env } from "@/config/env";
import { ENDPOINTS } from "@/services/api/endpoints";
import { seasonPhoto } from "@/components/navidad/menuPhoto";

// ── Quiz config ──────────────────────────────────────────────────────────────

const QUIZ_QUESTIONS = [
  {
    key: "temperature",
    label: "¿Qué temperatura prefieres?",
    options: [
      { value: "frio", label: "Bien frío" },
      { value: "cremoso", label: "Cremoso" },
      { value: "cualquiera", label: "Me da igual" },
    ],
  },
  {
    key: "taste",
    label: "¿Qué sabor te llama?",
    options: [
      { value: "dulce", label: "Dulce" },
      { value: "acido_frutal", label: "Ácido / Frutal" },
      { value: "amargo_intenso", label: "Amargo / Intenso" },
    ],
  },
  {
    key: "alcohol",
    label: "¿Con o sin alcohol?",
    options: [
      { value: "sin_alcohol", label: "Sin alcohol" },
      { value: "con_alcohol", label: "Con alcohol" },
      { value: "cualquiera", label: "Cualquiera" },
    ],
  },
];

// ── Subcomponents ─────────────────────────────────────────────────────────────

function TabSwitcher({ active, onChange }) {
  return (
    <div className="mb-6 flex overflow-hidden rounded-xl border border-white/[0.1]">
      {["quiz", "mood"].map((tab) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          className={`flex-1 py-2.5 text-[0.78rem] font-medium transition-colors ${
            active === tab
              ? "bg-white/[0.07] text-light"
              : "text-light/50 hover:text-light"
          }`}
        >
          {tab === "quiz" ? "Quiz rápido" : "Cuéntanos"}
        </button>
      ))}
    </div>
  );
}

function MoodTab({ mood, onChange, onSubmit, loading, audio }) {
  const { isRecording, isTranscribing, elapsedSeconds, maxSeconds, startRecording, stopRecording, error: audioError } = audio;

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[0.78rem] text-light/55">
        Cuéntanos qué se te antoja y encontramos tu bebida perfecta.
      </p>
      <div className="relative">
        <textarea
          value={mood}
          onChange={(e) => onChange(e.target.value.slice(0, 150))}
          placeholder="Ej: Tengo mucho calor y quiero algo refrescante y fuerte..."
          rows={3}
          disabled={isTranscribing}
          className="w-full resize-none rounded-xl border border-white/[0.1] bg-white/[0.03] px-4 py-3 pr-14 text-[0.85rem] text-light transition-colors placeholder:text-light/25 focus:border-white/30 focus:outline-none disabled:opacity-50"
        />
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isTranscribing || loading}
          className={`absolute right-3 top-3 rounded-lg p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            isRecording
              ? "bg-red-500/20 border border-red-500/50 text-red-400 animate-pulse"
              : "bg-white/5 border border-white/10 text-white/50 hover:text-white hover:border-white/30"
          }`}
          title={isRecording ? "Detener grabación" : "Grabar con micrófono"}
        >
          {isRecording ? <MicOff size={16} /> : <Mic size={16} />}
        </button>
      </div>

      {isRecording && (
        <div className="flex items-center gap-2 text-red-400 text-xs">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          Grabando... {formatTime(elapsedSeconds)} / {formatTime(maxSeconds)}
        </div>
      )}

      {isTranscribing && (
        <div className="flex items-center gap-2 text-primary text-xs">
          <Loader2 size={12} className="animate-spin" />
          Transcribiendo audio...
        </div>
      )}

      {audioError && (
        <p className="text-red-400 text-xs">{audioError}</p>
      )}

      <div className="flex items-center justify-between">
        <span className="text-[0.68rem] text-light/30">{mood.length}/150</span>
        <button
          onClick={onSubmit}
          disabled={loading || mood.trim().length < 5 || isRecording || isTranscribing}
          className="fb-btn fb-btn--accent"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          Recomendar
        </button>
      </div>
    </div>
  );
}

function QuizTab({ answers, onChange, onSubmit, loading }) {
  const allAnswered = QUIZ_QUESTIONS.every((q) => answers[q.key]);

  return (
    <div className="flex flex-col gap-5">
      {QUIZ_QUESTIONS.map((q) => (
        <div key={q.key}>
          <p className="fb-eyebrow mb-2.5 block">{q.label}</p>
          <div className="flex flex-wrap gap-2">
            {q.options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => onChange(q.key, opt.value)}
                className={`rounded-lg border px-3 py-1.5 text-[0.75rem] font-medium transition-colors ${
                  answers[q.key] === opt.value
                    ? "border-primary/45 bg-primary/10 text-light"
                    : "border-white/[0.1] bg-white/[0.03] text-light/55 hover:border-white/25 hover:text-light"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button
        onClick={onSubmit}
        disabled={loading || !allAnswered}
        className="fb-btn fb-btn--accent"
      >
        {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
        Sorpréndeme
      </button>
    </div>
  );
}

function LoadingState() {
  const messages = ["Consultando el menú...", "Pensando la recomendación...", "Casi listo..."];
  const [idx, setIdx] = React.useState(0);

  React.useEffect(() => {
    const iv = setInterval(() => setIdx((i) => (i + 1) % messages.length), 1200);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 py-8">
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
        <Sparkles size={18} className="absolute inset-0 m-auto text-primary" />
      </div>
      <AnimatePresence mode="wait">
        <motion.p
          key={idx}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.3 }}
          className="text-[0.78rem] text-light/50"
        >
          {messages[idx]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

function ResultCard({ result, onReset }) {
  const { product, reason } = result;
  const season = seasonPhoto(product);
  const image = season?.src || product.image_url;

  const handleViewInMenu = () => {
    document
      .getElementById(product.category_slug)
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex flex-col gap-4 mt-2"
    >
      {/* Image */}
      {image && (
        // Las de temporada son verticales: en 16:9 se cortarían.
        <div
          className={`rounded-xl overflow-hidden border border-white/10 ${season ? "w-52 max-w-full aspect-[4/5] self-center" : "w-full aspect-video"}`}
          style={season ? { background: season.tile } : undefined}
        >
          <img loading="lazy" decoding="async"
            src={image}
            alt={product.name}
            className={`w-full h-full ${season ? "object-contain" : "object-cover"}`}
          />
        </div>
      )}

      {/* Badge */}
      <span className="fb-pill self-start text-[0.62rem] uppercase tracking-[0.2em]">
        {product.category}
      </span>

      {/* Product name */}
      <h3 className="font-display text-[1.05rem] font-semibold uppercase leading-tight tracking-[0.12em] text-light">
        {product.name}
      </h3>

      {/* Description */}
      {product.description && (
        <p className="text-[0.78rem] leading-relaxed text-light/55">{product.description}</p>
      )}

      {/* AI reason */}
      {reason && (
        <div className="fb-inset px-4 py-3">
          <p className="text-[0.78rem] italic leading-relaxed text-light/70">
            <Sparkles size={13} className="inline mr-1.5 text-primary" />
            {reason}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-3 mt-1">
        <button
          onClick={handleViewInMenu}
          className="fb-btn fb-btn--accent"
        >
          Ver en carta
          <ArrowRight size={15} />
        </button>
        <button
          onClick={onReset}
          className="fb-btn"
        >
          <RotateCcw size={14} />
          Intentar de nuevo
        </button>
      </div>
    </motion.div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function DrinkRecommender() {
  const [tab, setTab] = useState("quiz");
  const [mood, setMood] = useState("");
  const [quizAnswers, setQuizAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const audioRecorder = useAudioRecorder();

  React.useEffect(() => {
    if (audioRecorder.transcript) {
      setMood(audioRecorder.transcript.slice(0, 150));
    }
  }, [audioRecorder.transcript]);

  const resetResult = () => {
    setResult(null);
    setError(null);
  };

  const handleTabChange = (newTab) => {
    setTab(newTab);
    resetResult();
  };

  const handleMoodSubmit = async () => {
    if (mood.trim().length < 5) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${env.API_BASE_URL}${ENDPOINTS.AI_MOOD_RECOMMEND}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood: mood.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al obtener recomendación");
      setResult(data);
    } catch (err) {
      setError(err.message || "Algo salió mal. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuizSubmit = async () => {
    if (!QUIZ_QUESTIONS.every((q) => quizAnswers[q.key])) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${env.API_BASE_URL}${ENDPOINTS.AI_QUIZ_RECOMMEND}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          temperature: quizAnswers.temperature,
          taste: quizAnswers.taste,
          alcohol: quizAnswers.alcohol,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al obtener recomendación");
      setResult(data);
    } catch (err) {
      setError(err.message || "Algo salió mal. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5 }}
      id="que-te-provoca"
      className="fb-section fb-section--plain py-9"
    >
      <div className="container relative z-10 mx-auto px-5">
      <div className="fb-card mx-auto max-w-xl p-5 sm:p-6">
        {/* Header */}
        <div className="mb-5 flex items-center gap-3.5">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[12px] border border-white/[0.1] bg-white/[0.03]">
            <Sparkles size={17} className="text-primary" strokeWidth={1.6} />
          </span>
          <div className="min-w-0">
            <span className="fb-eyebrow block">Recomendador</span>
            <h2 className="font-display m-0 mt-1.5 text-[0.95rem] font-semibold uppercase leading-none tracking-[0.12em] text-light">
              ¿Qué te provoca hoy?
            </h2>
          </div>
        </div>

        <TabSwitcher active={tab} onChange={handleTabChange} />

        {/* Content area */}
        {loading ? (
          <LoadingState />
        ) : result ? (
          <ResultCard result={result} onReset={resetResult} />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: tab === "mood" ? -10 : 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {tab === "mood" ? (
                <MoodTab
                  mood={mood}
                  onChange={setMood}
                  onSubmit={handleMoodSubmit}
                  loading={loading}
                  audio={audioRecorder}
                />
              ) : (
                <QuizTab
                  answers={quizAnswers}
                  onChange={(key, value) =>
                    setQuizAnswers((prev) => ({ ...prev, [key]: value }))
                  }
                  onSubmit={handleQuizSubmit}
                  loading={loading}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {/* Error */}
        {error && !loading && (
          <p className="mt-3 text-center text-[0.75rem] text-light/60">{error}</p>
        )}
      </div>
      </div>
    </motion.section>
  );
}
