import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Headphones,
  Keyboard,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Target,
  Turtle,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import {
  GAME_MODES,
  SKILL_SHORT_LABELS,
  SPANISH_SPECIAL_CHARS,
} from '../../data/meta';
import {
  PLACEMENT_QUESTIONS,
  type PlacementQuestion,
} from '../../data/placementData';
import type { GameModeId, SkillProfile } from '../../types/game';
import { soundEngine } from '../../utils/sound';
import {
  isSttSupported,
  speakSpanish,
  startSpanishRecognition,
  stopSpeaking,
  type SttController,
} from '../../utils/speech';
import {
  evaluatePronunciation,
  evaluateWriting,
  shuffleArray,
} from '../../utils/textCompare';

const SKILL_ORDER: GameModeId[] = [
  'match_rush',
  'audio_detective',
  'pronunciation_arena',
  'grammar_lab',
  'accent_master',
];

function SkillRadarChart({ scores }: { scores: Record<GameModeId, number> }) {
  const size = 250;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 82;

  const pointAt = (idx: number, pct: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
    const r = (Math.max(8, pct) / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const rings = [25, 50, 75, 100];
  const dataPoints = SKILL_ORDER.map((skill, idx) => pointAt(idx, scores[skill]));
  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mx-auto h-60 w-60 max-w-full overflow-visible"
      role="img"
      aria-label="5 Beceri Seviye Grafiği"
    >
      {rings.map((ring) => {
        const pts = SKILL_ORDER.map((_, idx) => pointAt(idx, ring))
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' ');
        return (
          <polygon
            key={ring}
            points={pts}
            fill="none"
            stroke="currentColor"
            className="text-[var(--border-warm)]"
            strokeWidth={ring === 100 ? 1.8 : 1}
          />
        );
      })}

      {SKILL_ORDER.map((skill, idx) => {
        const outer = pointAt(idx, 100);
        const labelPos = pointAt(idx, 124);
        return (
          <g key={skill}>
            <line
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="currentColor"
              className="text-[var(--border-warm)]"
              strokeWidth={1}
            />
            <text
              x={labelPos.x}
              y={labelPos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-[var(--ink-primary)] text-[11px] font-extrabold"
            >
              {SKILL_SHORT_LABELS[skill]}
            </text>
          </g>
        );
      })}

      <polygon
        points={polygonStr}
        fill="rgba(20, 163, 168, 0.28)"
        stroke="#14A3A8"
        strokeWidth={2.5}
      />

      {dataPoints.map((p, idx) => (
        <circle
          key={SKILL_ORDER[idx]}
          cx={p.x}
          cy={p.y}
          r={4.5}
          fill="#E85D3F"
          stroke="#FFFFFF"
          strokeWidth={1.8}
        />
      ))}
    </svg>
  );
}

export function PlacementExamView() {
  const { progress, setActiveView, saveSkillProfile, dismissPlacementPrompt } = useGame();

  const preparedOptions = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const q of PLACEMENT_QUESTIONS) {
      if (q.options) {
        map[q.id] = shuffleArray(q.options);
      }
    }
    return map;
  }, []);

  const sttSupported = useMemo(() => isSttSupported(), []);
  const recognitionRef = useRef<SttController | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // If user ALREADY completed the exam once, show their saved profile report directly instead of re-testing!
  const [phase, setPhase] = useState<'intro' | 'running' | 'result'>(() =>
    progress.skillProfile ? 'result' : 'intro'
  );
  const [index, setIndex] = useState(0);
  const [skillPoints, setSkillPoints] = useState<Record<GameModeId, number>>({
    match_rush: 0,
    audio_detective: 0,
    pronunciation_arena: 0,
    grammar_lab: 0,
    accent_master: 0,
  });

  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [sttError, setSttError] = useState<string | null>(null);
  const [useTypedSpeaking, setUseTypedSpeaking] = useState(!sttSupported);
  const [textInput, setTextInput] = useState('');
  const [answeredFeedback, setAnsweredFeedback] = useState<{
    earned: number;
    max: number;
    label: string;
    tone: 'good' | 'partial' | 'miss';
    detail?: string;
  } | null>(null);
  const [finalProfile, setFinalProfile] = useState<SkillProfile | null>(
    () => progress.skillProfile
  );
  const [justFinishedNow, setJustFinishedNow] = useState(false);

  const current: PlacementQuestion | undefined = PLACEMENT_QUESTIONS[index];

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'running' || !current || current.kind !== 'listening' || !current.audioText) {
      return;
    }
    const timer = window.setTimeout(() => {
      speakSpanish(current.audioText!, {
        rate: 1.0,
        onStart: () => {
          setIsSpeakingAudio(true);
          setAutoplayBlocked(false);
        },
        onEnd: () => setIsSpeakingAudio(false),
        onAutoplayBlocked: () => {
          setIsSpeakingAudio(false);
          setAutoplayBlocked(true);
        },
        onError: () => setIsSpeakingAudio(false),
      });
    }, 180);

    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [phase, current]);

  const startFreshExam = () => {
    soundEngine.playClick();
    setIndex(0);
    setSkillPoints({
      match_rush: 0,
      audio_detective: 0,
      pronunciation_arena: 0,
      grammar_lab: 0,
      accent_master: 0,
    });
    setAnsweredFeedback(null);
    setTextInput('');
    setSttError(null);
    setJustFinishedNow(false);
    setPhase('running');
  };

  const playQuestionAudio = (rate: 1 | 0.7) => {
    if (!current?.audioText) return;
    setAutoplayBlocked(false);
    speakSpanish(current.audioText, {
      rate,
      onStart: () => setIsSpeakingAudio(true),
      onEnd: () => setIsSpeakingAudio(false),
      onAutoplayBlocked: () => {
        setIsSpeakingAudio(false);
        setAutoplayBlocked(true);
      },
      onError: () => setIsSpeakingAudio(false),
    });
  };

  const recordPointsAndShowFeedback = (
    q: PlacementQuestion,
    earned: number,
    label: string,
    tone: 'good' | 'partial' | 'miss',
    detail?: string
  ) => {
    if (tone === 'good') soundEngine.playCorrect();
    else if (tone === 'partial') soundEngine.playPartial();
    else soundEngine.playWrong();

    setSkillPoints((prev) => ({
      ...prev,
      [q.skill]: Math.min(100, prev[q.skill] + earned),
    }));
    setAnsweredFeedback({ earned, max: q.weight, label, tone, detail });
  };

  const handleOptionAnswer = (option: string) => {
    if (!current || answeredFeedback) return;
    const isRight = option === current.correctAnswer;
    recordPointsAndShowFeedback(
      current,
      isRight ? current.weight : 0,
      isRight ? 'Doğru cevap!' : `Doğru cevap: ${current.correctAnswer}`,
      isRight ? 'good' : 'miss',
      current.hintTr
    );
  };

  const handleSpeakingEvaluate = (transcript: string) => {
    if (!current || answeredFeedback) return;
    const evalRes = evaluatePronunciation(current.correctAnswer, transcript);
    const earned = Math.round((evalRes.score / 100) * current.weight);
    const tone = evalRes.score >= 75 ? 'good' : evalRes.score >= 45 ? 'partial' : 'miss';
    recordPointsAndShowFeedback(
      current,
      earned,
      `Telaffuz Skoru: %${evalRes.score} (+${earned}/${current.weight} puan)`,
      tone,
      `Algılanan: “${evalRes.transcript}”`
    );
  };

  const handleSpeakingSelfAssess = (ratio: 1 | 0.6) => {
    if (!current || answeredFeedback) return;
    const earned = Math.round(current.weight * ratio);
    recordPointsAndShowFeedback(
      current,
      earned,
      ratio === 1
        ? `Harika! Sesli tekrar onaylandı (+${earned}/${current.weight} puan)`
        : `Güzel pratik! (+${earned}/${current.weight} puan)`,
      ratio === 1 ? 'good' : 'partial',
      current.hintTr
    );
  };

  const handleToggleMic = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }
    stopSpeaking();
    setSttError(null);
    const rec = startSpanishRecognition({
      onStart: () => setIsRecording(true),
      onFinal: (finalText) => handleSpeakingEvaluate(finalText),
      onError: (msg, code) => {
        setSttError(msg);
        if (
          code === 'iframe-blocked' ||
          code === 'not-allowed' ||
          code === 'audio-capture' ||
          code === 'unsupported'
        ) {
          setUseTypedSpeaking(true);
        }
      },
      onEnd: () => {
        setIsRecording(false);
        recognitionRef.current = null;
      },
    });
    recognitionRef.current = rec;
  };

  const handleWritingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || answeredFeedback || !textInput.trim()) return;

    if (current.kind === 'speaking') {
      handleSpeakingEvaluate(textInput.trim());
      return;
    }

    const res = evaluateWriting(textInput, current.correctAnswer, current.acceptedVariants);
    if (res.verdict === 'exact') {
      recordPointsAndShowFeedback(
        current,
        current.weight,
        'Mükemmel! Yazım ve aksanlar eksiksiz.',
        'good'
      );
    } else if (res.verdict === 'accent_warning') {
      const partial = Math.round(current.weight * 0.7);
      recordPointsAndShowFeedback(
        current,
        partial,
        `Çok yaklaştın, aksana dikkat! (+${partial}/${current.weight} puan)`,
        'partial',
        `Doğru yazılış: ${res.matchedTarget}`
      );
    } else {
      recordPointsAndShowFeedback(
        current,
        0,
        `Doğru yazılış: ${current.correctAnswer}`,
        'miss',
        current.hintTr
      );
    }
  };

  const insertChar = (ch: string) => {
    soundEngine.playClick();
    const input = inputRef.current;
    if (!input) {
      setTextInput((v) => v + ch);
      return;
    }
    const start = input.selectionStart ?? textInput.length;
    const end = input.selectionEnd ?? textInput.length;
    const next = textInput.slice(0, start) + ch + textInput.slice(end);
    setTextInput(next);
    window.requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const advance = () => {
    recognitionRef.current?.abort();
    stopSpeaking();
    setIsRecording(false);
    setIsSpeakingAudio(false);

    if (index + 1 < PLACEMENT_QUESTIONS.length) {
      setIndex((i) => i + 1);
      setAnsweredFeedback(null);
      setTextInput('');
      setSttError(null);
    } else {
      const profile = saveSkillProfile({ ...skillPoints });
      setFinalProfile(profile);
      setJustFinishedNow(true);
      setPhase('result');
    }
  };

  // ================= INTRO SCREEN =================
  if (phase === 'intro') {
    return (
      <main className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
        <div className="mb-4">
          <button
            type="button"
            onClick={() => {
              dismissPlacementPrompt();
              setActiveView('home');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-extrabold text-[var(--ink-primary)] hover:border-[#E85D3F]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Ana Ekrana Dön</span>
          </button>
        </div>

        <section className="arcade-card animate-pop-in rounded-3xl p-6 text-center sm:p-9">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#14A3A8]/15 text-5xl">
            🎯
          </div>

          <p className="text-xs font-extrabold uppercase tracking-widest text-[#14A3A8]">
            Tek Seferlik Kişiselleştirme
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[var(--ink-primary)] sm:text-4xl">
            İspanyolca Seviye Tespit Sınavı
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
            <strong>15 kısa soru</strong> (~3 dk) ile <strong>Kelime, Dinleme, Konuşma, Gramer ve
            Yazma</strong> becerilerinin her birini ayrı ayrı puanlayalım. Sonucun kalıcı olarak
            kaydedilir ve bir daha otomatik olarak sorulmaz!
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2.5 text-left sm:grid-cols-5">
            {GAME_MODES.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3 text-center"
              >
                <span className="text-2xl">{m.emoji}</span>
                <p className="mt-1 text-xs font-extrabold text-[var(--ink-primary)]">
                  {SKILL_SHORT_LABELS[m.id]}
                </p>
                <p className="text-[10px] font-semibold text-[var(--ink-secondary)]">
                  3 soru (A1-B1)
                </p>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs font-bold text-[#22A06B]">
            💚 Sınavda can eksilmez! Bilmediğin soruları rahatça geçebilirsin.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              id="placement-begin-btn"
              type="button"
              onClick={startFreshExam}
              style={{ ['--btn-shadow' as string]: '#B83C22' }}
              className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-6 py-4 text-base font-extrabold text-white"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Sınava Başla (15 Soru)</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

  // ================= SAVED / RESULTS REPORT =================
  const activeReport = finalProfile ?? progress.skillProfile;
  if (phase === 'result' && activeReport) {
    const sortedSkills = [...SKILL_ORDER].sort(
      (a, b) => activeReport.scores[b] - activeReport.scores[a]
    );
    const strongest = sortedSkills[0];
    const focusSkill = sortedSkills[sortedSkills.length - 1];

    return (
      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
        <section
          id="placement-result-screen"
          className="arcade-card animate-pop-in rounded-3xl p-6 sm:p-8"
        >
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22A06B]/15 px-3.5 py-1 text-xs font-extrabold text-[#177A50] dark:text-[#4ADE80]">
              <Sparkles className="h-3.5 w-3.5" />
              {justFinishedNow
                ? 'Seviye Profilin Kalıcı Olarak Kaydedildi (+40 Bonus XP)'
                : 'Kayıtlı 5 Beceri Seviye Profilin (Bir daha otomatik sorulmaz)'}
            </span>
            <h1 className="font-display mt-2 text-3xl font-bold text-[var(--ink-primary)] sm:text-4xl">
              Genel Seviyen: <span className="text-[#E85D3F]">{activeReport.overallLevel}</span>
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--ink-secondary)]">
              Her mini oyun sana o becerideki kendi seviyene uygun alıştırmalar sunuyor.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
            <div className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4 md:col-span-5">
              <SkillRadarChart scores={activeReport.scores} />
            </div>

            <div className="space-y-3 md:col-span-7">
              {GAME_MODES.map((m) => {
                const score = activeReport.scores[m.id];
                const lvl = activeReport.levels[m.id];
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{m.emoji}</span>
                        <span className="font-display text-base font-bold text-[var(--ink-primary)]">
                          {m.skillLabelTr}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-[var(--ink-secondary)]">
                          {score}/100
                        </span>
                        <span
                          className="rounded-lg px-2.5 py-0.5 text-xs font-extrabold text-white"
                          style={{ backgroundColor: m.accentHex }}
                        >
                          {lvl} Alıştırmaları
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.max(6, score)}%`,
                          backgroundColor: m.accentHex,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#22A06B]/40 bg-[#22A06B]/10 p-4 text-xs font-semibold text-[var(--ink-primary)]">
              <strong className="text-[#177A50] dark:text-[#4ADE80]">
                🌟 En Güçlü Becerin: {SKILL_SHORT_LABELS[strongest]} ({activeReport.scores[strongest]}/100)
              </strong>
              <p className="mt-1 text-[var(--ink-secondary)]">
                Bu alanda doğrudan <strong>{activeReport.levels[strongest]}</strong> seviye sorularla
                ilerleyeceksin!
              </p>
            </div>
            <div className="rounded-2xl border border-[#E85D3F]/40 bg-[#E85D3F]/10 p-4 text-xs font-semibold text-[var(--ink-primary)]">
              <strong className="text-[#C44226] dark:text-[#FCA5A5]">
                🎯 Öncelikli Odak: {SKILL_SHORT_LABELS[focusSkill]} ({activeReport.scores[focusSkill]}/100)
              </strong>
              <p className="mt-1 text-[var(--ink-secondary)]">
                Bu beceride <strong>{activeReport.levels[focusSkill]}</strong> alıştırmalarıyla
                hızla yükselebilirsin.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              id="placement-finish-home-btn"
              type="button"
              onClick={() => setActiveView('home')}
              style={{ ['--btn-shadow' as string]: '#B83C22' }}
              className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-6 py-4 text-sm font-extrabold text-white"
            >
              <Target className="h-5 w-5" />
              <span>Kişisel Planımla Oyun Merkezine Geç</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView(focusSkill)}
              style={{ ['--btn-shadow' as string]: '#0C7579' }}
              className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#14A3A8] px-6 py-4 text-sm font-extrabold text-white"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {SKILL_SHORT_LABELS[focusSkill]} ({activeReport.levels[focusSkill]}) İle Başla
              </span>
            </button>
          </div>

          <div className="mt-4 text-center">
            <button
              id="placement-retake-btn"
              type="button"
              onClick={startFreshExam}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Seviyem gelişti, sınavı isteğe bağlı yenile</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

  // ================= RUNNING EXAM =================
  if (!current) return null;

  const skillMeta = GAME_MODES.find((m) => m.id === current.skill)!;
  const pct = Math.round(((index + (answeredFeedback ? 1 : 0)) / PLACEMENT_QUESTIONS.length) * 100);
  const options = preparedOptions[current.id] ?? [];

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setActiveView('home');
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[#E85D3F]"
              aria-label="Sınavdan çık"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-display text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                Seviye Tespit Sınavı
              </h1>
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Bölüm: {skillMeta.emoji} {skillMeta.skillLabelTr} · Zorluk: {current.level}
              </p>
            </div>
          </div>

          <span className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-extrabold text-[var(--ink-primary)]">
            Soru {index + 1} / {PLACEMENT_QUESTIONS.length}
          </span>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full border border-[var(--border-warm)] bg-[var(--bg-subtle)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#E85D3F] via-[#F5B700] to-[#14A3A8] transition-all duration-500"
            style={{ width: `${Math.max(6, pct)}%` }}
          />
        </div>
      </div>

      <section
        key={current.id}
        className="arcade-card animate-card-in rounded-3xl p-5 sm:p-7"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold text-white"
            style={{ backgroundColor: skillMeta.accentHex }}
          >
            <span>{skillMeta.emoji}</span>
            <span>{skillMeta.skillLabelTr}</span>
          </span>
          <span className="rounded-xl bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-extrabold text-[var(--ink-secondary)]">
            {current.level} Düzeyi · {current.weight} Puan
          </span>
        </div>

        {/* VOCAB */}
        {current.kind === 'vocab' && (
          <div>
            <div className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-6 text-center">
              <span className="text-4xl">{current.emoji}</span>
              <h2 className="font-display mt-2 text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
                {current.spanishText}
              </h2>
              <button
                type="button"
                onClick={() => playQuestionAudio(1)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#14A3A8] px-3.5 py-1.5 text-xs font-extrabold text-white"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Dinle (es-ES)
              </button>
            </div>
            <p className="mt-4 text-sm font-bold text-[var(--ink-secondary)]">
              {current.promptTr}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {options.map((opt, idx) => (
                <button
                  key={opt}
                  id={`placement-opt-${idx}`}
                  type="button"
                  disabled={Boolean(answeredFeedback)}
                  onClick={() => handleOptionAnswer(opt)}
                  className={`rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-extrabold transition ${
                    answeredFeedback
                      ? opt === current.correctAnswer
                        ? 'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]'
                        : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] opacity-55'
                      : 'border-[var(--border-warm)] bg-[var(--bg-surface)] hover:border-[#E85D3F]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* LISTENING */}
        {current.kind === 'listening' && (
          <div>
            <div className="flex flex-col items-center rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-5 text-center">
              <div className="mb-3 flex h-10 items-center justify-center gap-1.5">
                {[0.5, 0.9, 0.7, 1, 0.6, 0.85, 0.55].map((h, i) => (
                  <span
                    key={i}
                    className={`w-1.5 rounded-full bg-[#14A3A8] ${
                      isSpeakingAudio ? 'animate-wave-bar' : 'opacity-45'
                    }`}
                    style={{ height: `${Math.round(h * 32)}px`, animationDelay: `${i * 80}ms` }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  id="placement-listen-normal-btn"
                  type="button"
                  onClick={() => playQuestionAudio(1)}
                  style={{ ['--btn-shadow' as string]: '#0C7579' }}
                  className="arcade-btn inline-flex items-center gap-2 rounded-2xl bg-[#14A3A8] px-4 py-2.5 text-sm font-extrabold text-white"
                >
                  <Headphones className="h-4 w-4" />
                  <span>Dinle (1.0x)</span>
                </button>
                <button
                  id="placement-listen-slow-btn"
                  type="button"
                  onClick={() => playQuestionAudio(0.7)}
                  style={{ ['--btn-shadow' as string]: '#C48E00' }}
                  className="arcade-btn inline-flex items-center gap-2 rounded-2xl bg-[#F5B700] px-4 py-2.5 text-sm font-extrabold text-[#251A14]"
                >
                  <Turtle className="h-4 w-4" />
                  <span>Yavaş (0.7x)</span>
                </button>
              </div>
              {autoplayBlocked && (
                <p className="mt-2.5 text-xs font-bold text-[#E85D3F]">
                  🔊 Sesin başlaması için “Dinle (1.0x)” butonuna tıkla!
                </p>
              )}
            </div>

            <p className="mt-4 text-sm font-bold text-[var(--ink-secondary)]">
              {current.promptTr}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5">
              {options.map((opt, idx) => (
                <button
                  key={opt}
                  id={`placement-opt-${idx}`}
                  type="button"
                  disabled={Boolean(answeredFeedback)}
                  onClick={() => handleOptionAnswer(opt)}
                  className={`rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold transition ${
                    answeredFeedback
                      ? opt === current.correctAnswer
                        ? 'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]'
                        : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] opacity-55'
                      : 'border-[var(--border-warm)] bg-[var(--bg-surface)] hover:border-[#14A3A8]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SPEAKING */}
        {current.kind === 'speaking' && (
          <div>
            <div className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-5 text-center">
              <div className="mb-2 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => playQuestionAudio(1)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#14A3A8] px-3 py-1.5 text-xs font-extrabold text-white"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Önce Dinle
                </button>
                <button
                  type="button"
                  onClick={() => playQuestionAudio(0.7)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#F5B700] px-3 py-1.5 text-xs font-extrabold text-[#251A14]"
                >
                  <Turtle className="h-3.5 w-3.5" />
                  Yavaş
                </button>
              </div>
              <p className="font-display text-2xl font-bold text-[var(--ink-primary)]">
                “{current.spanishText}”
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--ink-secondary)]">
                🇹🇷 {current.promptTr}
              </p>
            </div>

            {sttError && (
              <p className="mt-3 rounded-xl border border-[#E08E00]/40 bg-[#F5B700]/15 px-3.5 py-2.5 text-xs font-bold leading-relaxed text-[#92400E] dark:text-[#FDE68A]">
                ⚠️ {sttError}
              </p>
            )}

            {!answeredFeedback && (
              <div className="mt-5 space-y-4">
                {!useTypedSpeaking ? (
                  <div className="flex flex-col items-center gap-3">
                    <button
                      id="placement-mic-btn"
                      type="button"
                      onClick={handleToggleMic}
                      style={{ ['--btn-shadow' as string]: isRecording ? '#A92432' : '#AD6B00' }}
                      className={`arcade-btn flex h-20 w-20 items-center justify-center rounded-full text-white ${
                        isRecording ? 'bg-[#DC3B4B]' : 'bg-[#E08E00]'
                      }`}
                    >
                      {isRecording ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
                    </button>
                    <p className="text-xs font-bold text-[var(--ink-secondary)]">
                      {isRecording ? 'Dinliyorum...' : 'Mikrofona basıp İspanyolca ifadeyi söyle'}
                    </p>
                    <button
                      id="placement-switch-typed-btn"
                      type="button"
                      onClick={() => setUseTypedSpeaking(true)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-secondary)] underline"
                    >
                      <Keyboard className="h-3.5 w-3.5" />
                      Mikrofonum Yok / Yazarak veya Sesli Öz-Değerlendirmeyle Yanıtla
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Quick Voice Self-Assessment */}
                    <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3.5">
                      <p className="text-xs font-extrabold text-[var(--ink-primary)]">
                        🗣️ Sesli Söyle & Kendini Değerlendir (Mikrofonsuz)
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                        Yukarıdaki “Önce Dinle”ye bas, cümleyi yüksek sesle tekrar et ve nasıl
                        söylediğini seç:
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleSpeakingSelfAssess(1)}
                          className="flex-1 rounded-xl bg-[#22A06B] px-3 py-2 text-xs font-extrabold text-white"
                        >
                          ✅ Akıcı Söyledim
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSpeakingSelfAssess(0.6)}
                          className="flex-1 rounded-xl bg-[#F5B700] px-3 py-2 text-xs font-extrabold text-[#251A14]"
                        >
                          👌 Biraz Zorlandım
                        </button>
                      </div>
                    </div>

                    <form onSubmit={handleWritingSubmit} className="space-y-2.5">
                      <input
                        ref={inputRef}
                        id="placement-text-input"
                        type="text"
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder="Veya İspanyolca ifadeyi buraya yazarak test et..."
                        className="w-full rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-3 text-base font-bold text-[var(--ink-primary)] outline-none focus:border-[#E08E00]"
                      />
                      <div className="grid grid-cols-8 gap-1.5">
                        {SPANISH_SPECIAL_CHARS.map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => insertChar(ch)}
                            className="font-display h-10 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] text-base font-bold"
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                      <button
                        id="placement-submit-text-btn"
                        type="submit"
                        disabled={!textInput.trim()}
                        style={{ ['--btn-shadow' as string]: '#AD6B00' }}
                        className="arcade-btn w-full rounded-2xl bg-[#E08E00] py-3 text-sm font-extrabold text-white disabled:opacity-50"
                      >
                        Yazılı Yanıtı Değerlendir
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* GRAMMAR */}
        {current.kind === 'grammar' && (
          <div>
            <p className="text-sm font-bold text-[var(--ink-secondary)]">{current.promptTr}</p>
            <div className="mt-3 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-5 text-center">
              <p className="font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                {current.spanishText}
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {options.map((opt, idx) => (
                <button
                  key={opt}
                  id={`placement-opt-${idx}`}
                  type="button"
                  disabled={Boolean(answeredFeedback)}
                  onClick={() => handleOptionAnswer(opt)}
                  className={`rounded-2xl border-2 px-4 py-3.5 text-left text-base font-extrabold transition ${
                    answeredFeedback
                      ? opt === current.correctAnswer
                        ? 'border-[#22A06B] bg-[#22A06B]/15 text-[#177A50] dark:text-[#4ADE80]'
                        : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] opacity-55'
                      : 'border-[var(--border-warm)] bg-[var(--bg-surface)] hover:border-[#22A06B]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* WRITING */}
        {current.kind === 'writing' && (
          <div>
            <div className="rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-5 text-center">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                İspanyolca Çevirisini Yaz
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
                🇹🇷 “{current.promptTr}”
              </h2>
            </div>
            <form onSubmit={handleWritingSubmit} className="mt-4 space-y-3">
              <input
                ref={inputRef}
                id="placement-text-input"
                type="text"
                disabled={Boolean(answeredFeedback)}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="İspanyolca cevabını buraya yaz..."
                className="w-full rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-3.5 text-base font-bold text-[var(--ink-primary)] outline-none focus:border-[#D94862]"
              />
              <div className="grid grid-cols-8 gap-1.5">
                {SPANISH_SPECIAL_CHARS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    disabled={Boolean(answeredFeedback)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertChar(ch)}
                    className="font-display h-10 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] text-base font-bold hover:border-[#D94862]"
                  >
                    {ch}
                  </button>
                ))}
              </div>
              {!answeredFeedback && (
                <button
                  id="placement-submit-text-btn"
                  type="submit"
                  disabled={!textInput.trim()}
                  style={{ ['--btn-shadow' as string]: '#A62D43' }}
                  className="arcade-btn w-full rounded-2xl bg-[#D94862] py-3 text-sm font-extrabold text-white disabled:opacity-50"
                >
                  Cevabı Onayla
                </button>
              )}
            </form>
          </div>
        )}

        {/* Feedback or Skip */}
        {answeredFeedback ? (
          <div
            className={`animate-pop-in mt-5 rounded-2xl border-2 p-4 ${
              answeredFeedback.tone === 'good'
                ? 'border-[#22A06B]/55 bg-[#22A06B]/10'
                : answeredFeedback.tone === 'partial'
                  ? 'border-[#E68A00]/65 bg-[#F5B700]/15'
                  : 'border-[var(--border-warm)] bg-[var(--bg-subtle)]'
            }`}
          >
            <div className="flex items-center gap-2">
              {answeredFeedback.tone === 'good' ? (
                <CheckCircle2 className="h-5 w-5 text-[#22A06B]" />
              ) : (
                <AlertCircle className="h-5 w-5 text-[#D97706]" />
              )}
              <p className="font-display text-base font-bold text-[var(--ink-primary)]">
                {answeredFeedback.label}
              </p>
            </div>
            {answeredFeedback.detail && (
              <p className="mt-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
                {answeredFeedback.detail}
              </p>
            )}

            <button
              id="placement-next-btn"
              type="button"
              onClick={advance}
              style={{ ['--btn-shadow' as string]: '#B83C22' }}
              className="arcade-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] py-3 text-sm font-extrabold text-white"
            >
              <span>
                {index + 1 < PLACEMENT_QUESTIONS.length
                  ? 'Sonraki Soru'
                  : '5 Beceri Raporumu Gör'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="mt-5 flex justify-end border-t border-[var(--border-warm)] pt-3">
            <button
              id="placement-skip-btn"
              type="button"
              onClick={advance}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              <SkipForward className="h-3.5 w-3.5" />
              <span>Bilmiyorum / Bu Soruyu Geç</span>
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
