import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Keyboard,
  ListFilter,
  MapPin,
  Mic,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  Square,
  Turtle,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext';
import {
  CONVERSATION_SCENARIOS,
  MALAGA_CHARACTERS,
  SPANISH_SPECIAL_CHARS,
  type ConversationOption,
  type ConversationScenario,
} from '../../data';
import type { Level, PronunciationEvaluation } from '../../types/game';
import { soundEngine } from '../../utils/sound';
import {
  isSttSupported,
  speakSpanish,
  startSpanishRecognition,
  stopSpeaking,
  type SttController,
} from '../../utils/speech';
import { evaluatePronunciation } from '../../utils/textCompare';
import { evaluateSpanishReplyCoherence } from '../../utils/translator';
import { SessionHeader } from '../common/SessionHeader';

interface ChatHistoryMessage {
  id: string;
  sender: 'local' | 'user';
  es: string;
  tr?: string;
  pronunciationScore?: number;
}

interface ClarificationNotice {
  promptEs: string;
  promptTr: string;
  userSaid: string;
  reasonTr: string;
}

const CLARIFICATION_PROMPTS: { es: string; tr: string }[] = [
  {
    es: 'Perdona, no te he entendido bien. ¿Puedes repetirme tu respuesta en español?',
    tr: 'Kusura bakma, seni tam anlayamadım. Cevabını İspanyolca tekrar edebilir misin?',
  },
  {
    es: 'Mmm, creo que no entendí esa respuesta. ¿Me lo puedes decir otra vez en español?',
    tr: 'Mmm, sanırım bu cevabı anlayamadım. Bana İspanyolca bir kez daha söyleyebilir misin?',
  },
  {
    es: 'Disculpa, con el ambiente de la calle no te entendí bien. ¿Puedes responderme de nuevo en español?',
    tr: 'Affedersin, sokak gürültüsünden tam anlayamadım. Tekrar İspanyolca cevap verebilir misin?',
  },
];

function pickInitialScenario(
  preferredLevel: Level,
  completedIds: readonly string[],
  excludeId?: string
): ConversationScenario {
  const completedSet = new Set(completedIds);
  const notExcluded = CONVERSATION_SCENARIOS.filter((s) => s.id !== excludeId);

  const unseenPreferred = notExcluded.filter(
    (s) => s.level === preferredLevel && !completedSet.has(s.id)
  );
  if (unseenPreferred.length > 0) {
    return unseenPreferred[Math.floor(Math.random() * unseenPreferred.length)];
  }

  const unseenAny = notExcluded.filter((s) => !completedSet.has(s.id));
  if (unseenAny.length > 0) {
    return unseenAny[Math.floor(Math.random() * unseenAny.length)];
  }

  const sameLevel = notExcluded.filter((s) => s.level === preferredLevel);
  if (sameLevel.length > 0) {
    return sameLevel[Math.floor(Math.random() * sameLevel.length)];
  }

  return notExcluded[Math.floor(Math.random() * notExcluded.length)] ?? CONVERSATION_SCENARIOS[0];
}

export function MalagaChatGame() {
  const {
    progress,
    selectedLevel,
    getLevelForMode,
    levelMode,
    awardXp,
    markConversationCompleted,
    setActiveView,
  } = useGame();

  const preferredLevel: Level =
    levelMode === 'adaptive' && progress.skillProfile
      ? getLevelForMode('pronunciation_arena')
      : selectedLevel;

  const [scenario, setScenario] = useState<ConversationScenario>(() =>
    pickInitialScenario(preferredLevel, progress.completedConversationIds)
  );
  const [showPicker, setShowPicker] = useState(false);
  const [levelFilter, setLevelFilter] = useState<Level | 'all'>('all');

  const [turnIndex, setTurnIndex] = useState(0);
  const [phase, setPhase] = useState<'asking' | 'reacting' | 'finished'>('asking');
  const [activeReaction, setActiveReaction] = useState<{ es: string; tr: string } | null>(null);
  const [clarification, setClarification] = useState<ClarificationNotice | null>(null);
  const [clarificationCount, setClarificationCount] = useState(0);
  const [messages, setMessages] = useState<ChatHistoryMessage[]>([]);

  const [showTranslation, setShowTranslation] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  /** Captured voice draft shown after user manually stops the mic, so they can review or redo before sending */
  const [pendingVoiceDraft, setPendingVoiceDraft] = useState<string | null>(null);
  const [sttError, setSttError] = useState<string | null>(null);
  const [lastSpeechEval, setLastSpeechEval] = useState<PronunciationEvaluation | null>(null);

  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customReply, setCustomReply] = useState('');
  const [sessionXp, setSessionXp] = useState(0);
  const [turnsSpokenCount, setTurnsSpokenCount] = useState(0);

  const recognitionRef = useRef<SttController | null>(null);
  const customInputRef = useRef<HTMLInputElement | null>(null);
  const awardedTurnIdsRef = useRef<Set<string>>(new Set());
  const sttSupported = useMemo(() => isSttSupported(), []);

  const character = MALAGA_CHARACTERS[scenario.characterId];
  const currentTurn = scenario.turns[turnIndex];
  const portraitSrc = `${import.meta.env.BASE_URL}${character.imagePath}`;

  const activeSpeakerLine =
    phase === 'finished'
      ? { es: scenario.closingEs, tr: scenario.closingTr }
      : phase === 'reacting' && activeReaction
        ? activeReaction
        : clarification
          ? { es: clarification.promptEs, tr: clarification.promptTr }
          : currentTurn
            ? { es: currentTurn.speakerEs, tr: currentTurn.speakerTr }
            : { es: scenario.closingEs, tr: scenario.closingTr };

  const speakLine = useCallback(
    (text: string, rate: 1 | 0.7 = 1) => {
      speakSpanish(text, {
        rate,
        engine: progress.settings.ttsEngine ?? 'auto',
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onAutoplayBlocked: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    },
    [progress.settings.ttsEngine]
  );

  // Auto-play the local character's current line when turn, phase, or clarification updates
  useEffect(() => {
    const line = activeSpeakerLine.es;
    if (!line) return;
    const timer = window.setTimeout(() => {
      speakLine(line, 1);
    }, 260);
    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [scenario.id, turnIndex, phase, activeSpeakerLine.es, speakLine]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const startScenario = (nextScenario: ConversationScenario) => {
    recognitionRef.current?.abort();
    stopSpeaking();
    soundEngine.playClick();
    awardedTurnIdsRef.current = new Set();
    setScenario(nextScenario);
    setShowPicker(false);
    setTurnIndex(0);
    setPhase('asking');
    setActiveReaction(null);
    setClarification(null);
    setClarificationCount(0);
    setMessages([]);
    setIsListening(false);
    setInterimText('');
    setPendingVoiceDraft(null);
    setSttError(null);
    setLastSpeechEval(null);
    setCustomReply('');
    setSessionXp(0);
    setTurnsSpokenCount(0);
  };

  const commitUserReply = (
    userEs: string,
    userTr: string | undefined,
    reaction: { es: string; tr: string },
    pronunciationScore?: number
  ) => {
    if (!currentTurn || phase !== 'asking') return;
    recognitionRef.current?.abort();
    setIsListening(false);
    setPendingVoiceDraft(null);
    setClarification(null);

    soundEngine.playCorrect();

    // Prevent XP farming if user clicks "Tekrar Söyle" on the same turn
    if (!awardedTurnIdsRef.current.has(currentTurn.id)) {
      awardedTurnIdsRef.current.add(currentTurn.id);
      const gained = pronunciationScore !== undefined && pronunciationScore >= 75 ? 20 : 15;
      awardXp(gained, 'pronunciation_arena', true);
      setSessionXp((x) => x + gained);
      setTurnsSpokenCount((n) => n + 1);
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `loc-${currentTurn.id}`,
        sender: 'local',
        es: currentTurn.speakerEs,
        tr: currentTurn.speakerTr,
      },
      {
        id: `usr-${currentTurn.id}-${Date.now()}`,
        sender: 'user',
        es: userEs,
        tr: userTr,
        pronunciationScore,
      },
    ]);

    setActiveReaction(reaction);
    setPhase('reacting');
    setCustomReply('');
    setInterimText('');
  };

  const handleSelectOption = (option: ConversationOption, speechScore?: number) => {
    commitUserReply(
      option.es,
      option.tr,
      { es: option.reactionEs, tr: option.reactionTr },
      speechScore
    );
  };

  const triggerClarification = (userSaid: string, reasonTr: string) => {
    soundEngine.playWrong();
    const prompt = CLARIFICATION_PROMPTS[clarificationCount % CLARIFICATION_PROMPTS.length];
    setClarificationCount((c) => c + 1);
    setPendingVoiceDraft(null);
    setLastSpeechEval(null);
    setClarification({
      promptEs: prompt.es,
      promptTr: prompt.tr,
      userSaid,
      reasonTr,
    });
  };

  /** Evaluates spoken or custom-typed Spanish reply; rejects gibberish/non-Spanish & re-asks */
  const evaluateAndSubmitFreeOrSpoken = (rawText: string, mode: 'voice' | 'typed') => {
    if (!currentTurn || phase !== 'asking') return;
    const cleaned = rawText.trim();
    if (!cleaned) return;

    let bestOption = currentTurn.options[0];
    let bestEval = evaluatePronunciation(bestOption.es, cleaned);

    for (const opt of currentTurn.options.slice(1)) {
      const ev = evaluatePronunciation(opt.es, cleaned);
      if (ev.score > bestEval.score) {
        bestEval = ev;
        bestOption = opt;
      }
    }

    const coherence = evaluateSpanishReplyCoherence(
      cleaned,
      [currentTurn.speakerEs, ...currentTurn.options.map((o) => o.es)],
      bestEval.score
    );

    if (!coherence.valid) {
      triggerClarification(
        cleaned,
        coherence.hintTr ?? 'Anlamlı bir İspanyolca cevap algılanamadı. Tekrar dener misin?'
      );
      return;
    }

    if (mode === 'voice') {
      setLastSpeechEval(bestEval);
      if (bestEval.score >= 55) {
        handleSelectOption(bestOption, bestEval.score);
      } else {
        const wordsCount = cleaned.split(/\s+/).filter(Boolean).length;
        const freeScore = Math.min(92, Math.max(70, 62 + wordsCount * 5));
        commitUserReply(
          cleaned,
          'Serbest İspanyolca yanıtın',
          { es: bestOption.reactionEs, tr: bestOption.reactionTr },
          freeScore
        );
      }
    } else {
      setLastSpeechEval(null);
      commitUserReply(
        cleaned,
        'Yazılı İspanyolca yanıtın',
        { es: bestOption.reactionEs, tr: bestOption.reactionTr }
      );
    }
  };

  const startVoiceRecording = () => {
    recognitionRef.current?.abort();
    stopSpeaking();
    setSttError(null);
    setInterimText('');
    setPendingVoiceDraft(null);
    setLastSpeechEval(null);

    const controller = startSpanishRecognition({
      manualStop: true,
      onStart: () => {
        setIsListening(true);
        soundEngine.playClick();
      },
      onInterim: (txt) => setInterimText(txt),
      onFinal: (finalText) => {
        const trimmed = finalText.trim();
        if (trimmed) {
          setPendingVoiceDraft(trimmed);
          setInterimText(trimmed);
        }
      },
      onError: (msg, code) => {
        setSttError(msg);
        if (code === 'not-allowed' || code === 'audio-capture' || code === 'unsupported') {
          setShowCustomInput(true);
        }
      },
      onEnd: () => {
        setIsListening(false);
        recognitionRef.current = null;
      },
    });
    recognitionRef.current = controller;
  };

  const handleToggleMic = () => {
    if (isListening) {
      soundEngine.playClick();
      recognitionRef.current?.stop();
      return;
    }
    startVoiceRecording();
  };

  /** Discards current live recording or draft and starts fresh immediately */
  const handleRestartRecording = () => {
    soundEngine.playClick();
    recognitionRef.current?.abort();
    setIsListening(false);
    setInterimText('');
    setPendingVoiceDraft(null);
    window.setTimeout(() => {
      startVoiceRecording();
    }, 100);
  };

  /** Rewinds the current turn from 'reacting' back to 'asking' if user didn't like their answer */
  const handleRedoCurrentTurn = () => {
    if (!currentTurn || phase !== 'reacting') return;
    stopSpeaking();
    soundEngine.playClick();
    setPhase('asking');
    setActiveReaction(null);
    setLastSpeechEval(null);
    setPendingVoiceDraft(null);
    setInterimText('');
    setClarification(null);
    // Remove the last local + user pair from the recent chat history
    setMessages((prev) => prev.slice(0, Math.max(0, prev.length - 2)));
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTurn || !customReply.trim() || phase !== 'asking') return;
    evaluateAndSubmitFreeOrSpoken(customReply.trim(), 'typed');
  };

  const insertSpecialChar = (char: string) => {
    soundEngine.playClick();
    const input = customInputRef.current;
    if (!input) {
      setCustomReply((prev) => prev + char);
      return;
    }
    const start = input.selectionStart ?? customReply.length;
    const end = input.selectionEnd ?? customReply.length;
    const next = customReply.slice(0, start) + char + customReply.slice(end);
    setCustomReply(next);
    window.requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + char.length, start + char.length);
    });
  };

  const handleContinueAfterReaction = () => {
    soundEngine.playClick();
    if (activeReaction) {
      setMessages((prev) => [
        ...prev,
        {
          id: `react-${turnIndex}-${Date.now()}`,
          sender: 'local',
          es: activeReaction.es,
          tr: activeReaction.tr,
        },
      ]);
    }

    setLastSpeechEval(null);
    setActiveReaction(null);
    setClarification(null);
    setPendingVoiceDraft(null);

    if (turnIndex + 1 < scenario.turns.length) {
      setTurnIndex((t) => t + 1);
      setPhase('asking');
    } else {
      setPhase('finished');
      markConversationCompleted(scenario.id, 35);
      setSessionXp((x) => x + 35);
    }
  };

  const filteredScenarios = useMemo(
    () =>
      levelFilter === 'all'
        ? CONVERSATION_SCENARIOS
        : CONVERSATION_SCENARIOS.filter((s) => s.level === levelFilter),
    [levelFilter]
  );

  const completedSet = useMemo(
    () => new Set(progress.completedConversationIds),
    [progress.completedConversationIds]
  );

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <SessionHeader
        title="Málaga Sokaklarında Sohbet"
        subtitle={`${character.name} · ${scenario.locationTagTr} · ${scenario.level}`}
        current={phase === 'finished' ? scenario.turns.length : turnIndex + (phase === 'reacting' ? 1 : 0)}
        total={scenario.turns.length}
        sessionXp={sessionXp}
        rightExtra={
          <button
            id="malaga-toggle-picker-btn"
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setShowPicker((p) => !p);
            }}
            className="flex items-center gap-1.5 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-extrabold text-[var(--ink-primary)] transition hover:border-[#E85D3F]"
          >
            <ListFilter className="h-3.5 w-3.5 text-[#E85D3F]" />
            <span>Sohbet Seç ({completedSet.size}/{CONVERSATION_SCENARIOS.length})</span>
          </button>
        }
      />

      {/* Scenario Switcher Drawer */}
      {showPicker && (
        <section
          id="malaga-scenario-picker"
          className="arcade-card animate-card-in space-y-4 rounded-3xl p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Málaga’da Yeni Bir Sohbet Seç
              </h2>
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                3 farklı Málagalı yerel rehber · 12 özgün sokak senaryosu
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                startScenario(
                  pickInitialScenario(preferredLevel, progress.completedConversationIds, scenario.id)
                )
              }
              className="flex items-center gap-1.5 rounded-xl bg-[#E85D3F] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_0_#B83C22] active:translate-y-0.5"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Rastgele Yeni Sohbet</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['all', 'A1', 'A2', 'B1'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                  levelFilter === lvl
                    ? 'bg-[#14A3A8] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {lvl === 'all' ? 'Tümü (12)' : `${lvl} Seviye`}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredScenarios.map((sc) => {
              const char = MALAGA_CHARACTERS[sc.characterId];
              const isCurrent = sc.id === scenario.id;
              const isDone = completedSet.has(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => startScenario(sc)}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${
                    isCurrent
                      ? 'border-[#E85D3F] bg-[#E85D3F]/8'
                      : 'border-[var(--border-warm)] bg-[var(--bg-subtle)] hover:border-[#14A3A8]'
                  }`}
                >
                  <img
                    src={`${import.meta.env.BASE_URL}${char.imagePath}`}
                    alt={char.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover object-top"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-[#E85D3F]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#C44226] dark:text-[#FCA5A5]">
                        {sc.level}
                      </span>
                      <span className="truncate text-[11px] font-bold text-[var(--ink-secondary)]">
                        {char.name} · {sc.locationTagTr}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-[#22A06B]" />
                      )}
                    </div>
                    <p className="font-display mt-0.5 truncate text-sm font-bold text-[var(--ink-primary)]">
                      {sc.titleTr}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Immersive Málaga Street Portrait & Live Speech Bubble */}
      <section className="arcade-card overflow-hidden rounded-3xl">
        <div className="relative h-[320px] w-full overflow-hidden bg-[#251A14] sm:h-[400px]">
          <img
            id="malaga-street-portrait"
            src={portraitSrc}
            alt={`${character.name} - ${character.locationTr}`}
            className="h-full w-full object-cover object-[center_22%] transition-transform duration-700"
          />

          {/* Top subtle gradient + location & audio bar */}
          <div className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-black/65 via-black/30 to-transparent p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-extrabold text-white backdrop-blur-md">
                <MapPin className="h-3.5 w-3.5 text-[#F5B700]" />
                <span>{character.locationTr}</span>
              </span>
              <span className="rounded-full bg-[#E85D3F] px-2.5 py-1 text-[11px] font-extrabold text-white">
                {scenario.level}
              </span>
              {isSpeaking && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14A3A8] px-3 py-1 text-[11px] font-extrabold text-white">
                  <span className="inline-block h-2 w-2 animate-ping rounded-full bg-white" />
                  <span>{character.name} konuşuyor...</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                id="malaga-replay-normal-btn"
                type="button"
                onClick={() => speakLine(activeSpeakerLine.es, 1)}
                className="flex items-center gap-1 rounded-xl bg-white/90 px-2.5 py-1.5 text-xs font-extrabold text-[#251A14] shadow transition hover:bg-white active:scale-95"
                title="Normal hızda dinle"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#E85D3F]" />
                <span>1.0x</span>
              </button>
              <button
                id="malaga-replay-slow-btn"
                type="button"
                onClick={() => speakLine(activeSpeakerLine.es, 0.7)}
                className="flex items-center gap-1 rounded-xl bg-white/90 px-2.5 py-1.5 text-xs font-extrabold text-[#251A14] shadow transition hover:bg-white active:scale-95"
                title="Yavaş hızda dinle"
              >
                <Turtle className="h-3.5 w-3.5 text-[#14A3A8]" />
                <span>0.7x</span>
              </button>
              <button
                id="malaga-toggle-tr-btn"
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className="flex items-center gap-1 rounded-xl bg-black/55 px-2.5 py-1.5 text-xs font-extrabold text-white backdrop-blur-md transition hover:bg-black/75"
              >
                {showTranslation ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>TR</span>
              </button>
            </div>
          </div>

          {/* Bottom Warm Gradient + Active Character Dialogue Bubble */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/88 via-black/62 to-transparent px-4 pb-4 pt-16 sm:px-6 sm:pb-5">
            <div className="mb-1.5 flex items-center gap-2">
              <span className="font-display text-base font-bold text-[#F5B700] sm:text-lg">
                {character.name}
              </span>
              <span className="text-xs font-semibold text-white/80">
                · {character.roleTr}
              </span>
            </div>

            <div
              className={`rounded-2xl border p-3.5 shadow-xl backdrop-blur-md sm:p-4 ${
                clarification
                  ? 'animate-shake border-[#F5B700] bg-[#FFFBEB]/98 text-[#251A14]'
                  : 'border-white/20 bg-white/95 text-[#251A14]'
              }`}
            >
              <p
                id="malaga-active-speech-es"
                className="font-display text-base font-bold leading-snug sm:text-lg"
              >
                “{activeSpeakerLine.es}”
              </p>
              {showTranslation && (
                <p className="mt-1 text-xs font-semibold text-[#6B5B53] sm:text-sm">
                  🇹🇷 {activeSpeakerLine.tr}
                </p>
              )}
              {/* When character asks again due to unclear reply, remind the original question cleanly */}
              {clarification && currentTurn && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E85D3F]/20 pt-2 text-xs">
                  <span className="font-bold text-[#B83C22]">
                    🔁 Soru: “{currentTurn.speakerEs}”
                  </span>
                  <button
                    type="button"
                    onClick={() => speakLine(currentTurn.speakerEs, 1)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E85D3F]/15 px-2 py-0.5 font-extrabold text-[#B83C22] hover:bg-[#E85D3F]/25"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>Soruyu Dinle</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Reply Area */}
        <div className="space-y-4 p-5 sm:p-6">
          {/* Compact Recent Conversation Log */}
          {messages.length > 0 && (
            <div className="max-h-40 space-y-2 overflow-y-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3">
              {messages.slice(-4).map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs font-semibold ${
                      msg.sender === 'user'
                        ? 'bg-[#14A3A8] text-white'
                        : 'border border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                    }`}
                  >
                    <p className="font-bold">{msg.es}</p>
                    {msg.pronunciationScore !== undefined && (
                      <p className="mt-0.5 text-[10px] opacity-90">
                        🎙️ Telaffuz eşleşmesi: %{msg.pronunciationScore}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PHASE: ASKING — User Speaks (Manual Stop) or Chooses Reply */}
          {phase === 'asking' && currentTurn && (
            <div className="space-y-4">
              {/* Clarification Alert when character received meaningless/non-Spanish reply */}
              {clarification && (
                <div
                  id="malaga-clarification-banner"
                  role="alert"
                  className="animate-pop-in flex items-start gap-2.5 rounded-2xl border-2 border-[#E08E00] bg-[#F5B700]/15 p-3.5 text-xs font-bold text-[#78350F] dark:text-[#FDE68A]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                  <div className="space-y-1">
                    <p>
                      {character.name} şunu anlayamadı:{' '}
                      <span className="italic">“{clarification.userSaid}”</span>
                    </p>
                    <p className="font-semibold">{clarification.reasonTr}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5B700]/14 px-4 py-2.5 text-xs font-bold text-[#92400E] dark:text-[#FDE68A]">
                <span>💡 İpucu: {currentTurn.tipTr}</span>
                <button
                  id="malaga-toggle-custom-btn"
                  type="button"
                  onClick={() => setShowCustomInput((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-extrabold text-[#251A14] transition hover:bg-white"
                >
                  <Keyboard className="h-3.5 w-3.5 text-[#E85D3F]" />
                  <span>{showCustomInput ? 'Yazmayı Gizle' : 'Kendi Cevabını Yaz'}</span>
                </button>
              </div>

              {/* Primary Voice Speaking CTA with Manual Stop & Redo */}
              <div className="space-y-3 rounded-2xl border-2 border-dashed border-[#E85D3F]/45 bg-[#E85D3F]/6 p-4">
                <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      id="malaga-mic-btn"
                      type="button"
                      disabled={!sttSupported}
                      onClick={handleToggleMic}
                      style={{ ['--btn-shadow' as string]: isListening ? '#991B1B' : '#B83C22' }}
                      className={`arcade-btn flex shrink-0 items-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold text-white disabled:opacity-50 ${
                        isListening ? 'animate-pulse bg-[#DC3B4B]' : 'bg-[#E85D3F]'
                      }`}
                    >
                      {isListening ? (
                        <>
                          <Square className="h-4 w-4 fill-current" />
                          <span>Konuşmayı Bitir</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-5 w-5" />
                          <span>Mikrofonu Aç & Konuş</span>
                        </>
                      )}
                    </button>

                    {isListening && (
                      <button
                        id="malaga-restart-mic-btn"
                        type="button"
                        onClick={handleRestartRecording}
                        className="flex items-center gap-1.5 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-3.5 py-3 text-xs font-extrabold text-[var(--ink-primary)] transition hover:border-[#E85D3F]"
                        title="Beğenmediysen silip baştan söyle"
                      >
                        <RotateCcw className="h-4 w-4 text-[#E85D3F]" />
                        <span>Baştan Söyle</span>
                      </button>
                    )}
                  </div>

                  <div className="flex-1 text-xs font-semibold text-[var(--ink-secondary)]">
                    {isListening ? (
                      <div className="space-y-1">
                        <p className="font-extrabold text-[#DC3B4B]">
                          🎙️ Mikrofon açık — duraksasan bile kesilmez, bitirince “Konuşmayı Bitir”e bas!
                        </p>
                        {interimText && (
                          <p className="rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-bold text-[var(--ink-primary)]">
                            “{interimText}”
                          </p>
                        )}
                      </div>
                    ) : sttError ? (
                      <p className="text-[#DC3B4B]">{sttError}</p>
                    ) : (
                      <p>
                        Mikrofonu aç, acele etmeden duraksayarak İspanyolca yanıtla. Sen{' '}
                        <strong>“Konuşmayı Bitir”</strong>e basana kadar kayıt kapanmaz!
                      </p>
                    )}
                  </div>
                </div>

                {/* Captured Voice Draft Preview: Send OR Redo if user didn't like how they sounded */}
                {!isListening && pendingVoiceDraft && (
                  <div
                    id="malaga-voice-draft-box"
                    className="animate-pop-in space-y-3 rounded-2xl border-2 border-[#14A3A8]/50 bg-[var(--bg-surface)] p-4"
                  >
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#14A3A8]">
                        🎙️ Algılanan Cevabın (Önizleme)
                      </p>
                      <p className="font-display mt-1 text-base font-bold text-[var(--ink-primary)]">
                        “{pendingVoiceDraft}”
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        id="malaga-send-draft-btn"
                        type="button"
                        onClick={() => evaluateAndSubmitFreeOrSpoken(pendingVoiceDraft, 'voice')}
                        style={{ ['--btn-shadow' as string]: '#16754D' }}
                        className="arcade-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#22A06B] px-4 py-2.5 text-xs font-extrabold text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Bu Cevabı Gönder</span>
                      </button>
                      <button
                        id="malaga-retry-draft-btn"
                        type="button"
                        onClick={handleRestartRecording}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#E85D3F]/50 bg-[#E85D3F]/10 px-4 py-2.5 text-xs font-extrabold text-[#B83C22] transition hover:bg-[#E85D3F]/20 dark:text-[#FCA5A5]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Beğenmedim, Tekrar Söyle</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 3 Branching Natural Reply Options */}
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
                  Doğal Cevap Seçenekleri (Söyle veya Tıkla)
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  {currentTurn.options.map((opt, idx) => (
                    <div key={opt.id} className="flex items-stretch gap-2">
                      <button
                        id={`malaga-option-${idx}`}
                        type="button"
                        onClick={() => handleSelectOption(opt)}
                        className="group flex flex-1 flex-col justify-center rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-4 py-3 text-left transition hover:border-[#14A3A8] hover:bg-[#14A3A8]/8 active:scale-[0.99]"
                      >
                        <span className="font-display text-sm font-bold text-[var(--ink-primary)] group-hover:text-[#0D7B7F] dark:group-hover:text-[#5EEAD4] sm:text-base">
                          {opt.es}
                        </span>
                        {showTranslation && (
                          <span className="mt-0.5 text-xs font-semibold text-[var(--ink-secondary)]">
                            {opt.tr}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => speakLine(opt.es, 1)}
                        className="flex w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] text-[#14A3A8] transition hover:border-[#14A3A8] hover:bg-[#14A3A8]/10"
                        title="Önce telaffuzunu dinle"
                        aria-label={`Telaffuzu dinle: ${opt.es}`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Optional Custom Typed Spanish Reply */}
              {showCustomInput && (
                <form
                  onSubmit={handleCustomSubmit}
                  className="space-y-2.5 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] p-4"
                >
                  <div className="flex gap-2">
                    <input
                      ref={customInputRef}
                      id="malaga-custom-input"
                      type="text"
                      value={customReply}
                      onChange={(e) => setCustomReply(e.target.value)}
                      placeholder="İspanyolca kendi yanıtını yaz..."
                      className="flex-1 rounded-xl border-2 border-[var(--border-warm)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-semibold text-[var(--ink-primary)] outline-none focus:border-[#14A3A8]"
                    />
                    <button
                      id="malaga-custom-submit-btn"
                      type="submit"
                      disabled={!customReply.trim()}
                      className="flex items-center gap-1.5 rounded-xl bg-[#14A3A8] px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-45"
                    >
                      <Send className="h-4 w-4" />
                      <span>Gönder</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SPANISH_SPECIAL_CHARS.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => insertSpecialChar(ch)}
                        className="rounded-lg border border-[var(--border-warm)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-extrabold text-[var(--ink-primary)] hover:border-[#E85D3F]"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                </form>
              )}
            </div>
          )}

          {/* PHASE: REACTING — Character Responds + Redo Button if User Wants to Try Again */}
          {phase === 'reacting' && (
            <div className="animate-pop-in space-y-4">
              {lastSpeechEval && (
                <div className="rounded-2xl border border-[#22A06B]/40 bg-[#22A06B]/10 p-3.5">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-[#177A50] dark:text-[#4ADE80]">
                    <span>🎙️ Telaffuz Analizin</span>
                    <span>%{lastSpeechEval.score}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {lastSpeechEval.words.map((w, i) => (
                      <span
                        key={`${w.target}-${i}`}
                        className={`rounded-lg px-2 py-0.5 text-xs font-extrabold ${
                          w.matched
                            ? 'bg-[#22A06B]/20 text-[#177A50] dark:text-[#4ADE80]'
                            : 'bg-[#DC3B4B]/20 text-[#B91C1C] dark:text-[#FCA5A5]'
                        }`}
                      >
                        {w.target}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  id="malaga-redo-turn-btn"
                  type="button"
                  onClick={handleRedoCurrentTurn}
                  className="flex items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border-warm)] bg-[var(--bg-subtle)] px-5 py-3.5 text-sm font-extrabold text-[var(--ink-primary)] transition hover:border-[#E85D3F] hover:text-[#E85D3F]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Cevabımı Tekrar Söyle</span>
                </button>
                <button
                  id="malaga-next-turn-btn"
                  type="button"
                  onClick={handleContinueAfterReaction}
                  style={{ ['--btn-shadow' as string]: '#0C7579' }}
                  className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#14A3A8] px-5 py-3.5 text-sm font-extrabold text-white"
                >
                  <span>
                    {turnIndex + 1 < scenario.turns.length
                      ? `${character.name}’nın Sıradaki Sorusuna Geç`
                      : 'Sohbeti Tamamla & Ödülü Al'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* PHASE: FINISHED — Warm Málaga Farewell + Jump to Next Unplayed Scenario */}
          {phase === 'finished' && (
            <div className="animate-pop-in space-y-4 rounded-2xl border-2 border-[#22A06B]/40 bg-[#22A06B]/8 p-5 text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#22A06B]/18 px-3.5 py-1 text-xs font-extrabold text-[#177A50] dark:text-[#4ADE80]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>¡Qué buena charla! Sohbet Tamamlandı (+{sessionXp} XP)</span>
              </div>
              <p className="text-sm font-semibold text-[var(--ink-secondary)]">
                {character.name} ile {turnsSpokenCount} turluk günlük Málaga sohbetini başarıyla tamamladın!
                ({completedSet.size}/{CONVERSATION_SCENARIOS.length} senaryo bitti)
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  id="malaga-next-scenario-btn"
                  type="button"
                  onClick={() =>
                    startScenario(
                      pickInitialScenario(
                        preferredLevel,
                        [...progress.completedConversationIds, scenario.id],
                        scenario.id
                      )
                    )
                  }
                  style={{ ['--btn-shadow' as string]: '#B83C22' }}
                  className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#E85D3F] px-5 py-3.5 text-sm font-extrabold text-white"
                >
                  <Shuffle className="h-4 w-4" />
                  <span>Yeni Málaga Sohbetine Geç</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('home')}
                  style={{ ['--btn-shadow' as string]: '#0C7579' }}
                  className="arcade-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#14A3A8] px-5 py-3.5 text-sm font-extrabold text-white"
                >
                  <span>Oyun Merkezine Dön</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
