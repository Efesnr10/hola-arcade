import { useState } from 'react';
import { BadgesModal } from './components/common/BadgesModal';
import { ConfettiBurst } from './components/common/ConfettiBurst';
import { InstallAppModal } from './components/common/InstallAppModal';
import { NoHeartsModal } from './components/common/NoHeartsModal';
import { SpanishTranslatorDock } from './components/common/SpanishTranslatorDock';
import { StreakModal } from './components/common/StreakModal';
import { ToastBanner } from './components/common/ToastBanner';
import { TopHUD } from './components/common/TopHUD';
import { PlacementExamView } from './components/exam/PlacementExamView';
import { PlacementWelcomeModal } from './components/exam/PlacementWelcomeModal';
import { AccentMasterGame } from './components/games/AccentMasterGame';
import { AudioDetectiveGame } from './components/games/AudioDetectiveGame';
import { CoursePathView } from './components/games/CoursePathView';
import { DailyMixGame } from './components/games/DailyMixGame';
import { GrammarLabGame } from './components/games/GrammarLabGame';
import { MalagaChatGame } from './components/games/MalagaChatGame';
import { MatchRushGame } from './components/games/MatchRushGame';
import { MistakeNotebookView } from './components/games/MistakeNotebookView';
import { PronunciationArenaGame } from './components/games/PronunciationArenaGame';
import { ReadingLabGame } from './components/games/ReadingLabGame';
import { HomeHub } from './components/home/HomeHub';
import { GameProvider, useGame } from './context/GameContext';

function ArcadeShell() {
  const { activeView, confettiTrigger } = useGame();
  const [translatorOpen, setTranslatorOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  return (
    <div className="min-h-screen pb-14">
      <TopHUD />

      <div
        className={`transition-[padding] duration-300 ${
          translatorOpen ? 'lg:pr-[332px]' : ''
        }`}
      >
        {activeView === 'home' && <HomeHub />}
        {activeView === 'placement_exam' && <PlacementExamView />}
        {activeView === 'match_rush' && <MatchRushGame />}
        {activeView === 'audio_detective' && <AudioDetectiveGame />}
        {activeView === 'pronunciation_arena' && <PronunciationArenaGame />}
        {activeView === 'grammar_lab' && <GrammarLabGame />}
        {activeView === 'accent_master' && <AccentMasterGame />}
        {activeView === 'daily_mix' && <DailyMixGame />}
        {activeView === 'mistake_notebook' && <MistakeNotebookView />}
        {activeView === 'malaga_chat' && <MalagaChatGame />}
        {activeView === 'reading_lab' && <ReadingLabGame />}
        {activeView === 'course_path' && <CoursePathView />}
      </div>

      <SpanishTranslatorDock isOpen={translatorOpen} onToggle={setTranslatorOpen} />

      <ConfettiBurst trigger={confettiTrigger} />
      <BadgesModal />
      <NoHeartsModal />
      <StreakModal />
      <InstallAppModal />
      <PlacementWelcomeModal />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <ArcadeShell />
    </GameProvider>
  );
}
