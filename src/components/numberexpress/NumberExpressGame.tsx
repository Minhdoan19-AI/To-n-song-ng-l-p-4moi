import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  HelpCircle,
  History,
  Home,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  TrainFront,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { audioManager } from '../../services/audioManager.ts';
import type {
  Language,
  NumberExpressBadgeTier,
  NumberExpressGameDefinition,
  NumberExpressProgressRecord,
  NumberExpressRunRecord,
  NumberExpressStageId,
} from '../../types.ts';
import { ExpressTrainScene } from './ExpressTrainScene.tsx';
import { InteractiveNumberConsole } from './InteractiveNumberConsoles.tsx';
import { NumiAssistant, type NumiMood } from './NumiAssistant.tsx';

interface NumberExpressGameProps {
  lang: Language;
  studentName: string;
  studentClass: string;
  onBackToCatalog: () => void;
  onGoToTopicLessons: () => void;
}

type ScreenMode = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY';

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getBadgeMeta(tier: NumberExpressBadgeTier, lang: Language) {
  switch (tier) {
    case 'gold':
      return {
        label: lang === 'vi' ? 'Huy hiệu Vàng · Gold Dispatcher' : 'Gold Dispatcher Badge',
        cls: 'bg-amber-100 border-amber-400 text-amber-950',
        note: lang === 'vi' ? 'Độ chính xác ≥ 90% · Xuất sắc!' : 'Accuracy ≥ 90% · Outstanding!',
      };
    case 'silver':
      return {
        label: lang === 'vi' ? 'Huy hiệu Bạc · Silver Dispatcher' : 'Silver Dispatcher Badge',
        cls: 'bg-slate-100 border-slate-400 text-slate-900',
        note: lang === 'vi' ? 'Độ chính xác 75% – 89% · Rất giỏi!' : 'Accuracy 75% – 89% · Well done!',
      };
    case 'bronze':
      return {
        label: lang === 'vi' ? 'Huy hiệu Đồng · Bronze Dispatcher' : 'Bronze Dispatcher Badge',
        cls: 'bg-orange-100 border-orange-400 text-orange-950',
        note: lang === 'vi' ? 'Độ chính xác 60% – 74% · Tốt lắm!' : 'Accuracy 60% – 74% · Nice work!',
      };
    default:
      return {
        label: lang === 'vi' ? 'Hoàn thành Hành trình Number Express' : 'Number Express Journey Completed',
        cls: 'bg-sky-100 border-sky-400 text-sky-950',
        note:
          lang === 'vi'
            ? 'Tuyệt vời! Em đã đưa tàu về ga an toàn — chơi lại để đạt Huy hiệu Đồng/Bạc/Vàng nhé!'
            : 'Great persistence! Replay anytime to earn Bronze, Silver, or Gold Dispatcher!',
      };
  }
}

export function NumberExpressGame({
  lang,
  studentName,
  studentClass,
  onBackToCatalog,
  onGoToTopicLessons,
}: NumberExpressGameProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [game, setGame] = useState<NumberExpressGameDefinition | null>(null);
  const [progress, setProgress] = useState<NumberExpressProgressRecord | null>(null);
  const [runs, setRuns] = useState<NumberExpressRunRecord[]>([]);

  const [screen, setScreen] = useState<ScreenMode>('TITLE_MENU');
  const [activeStageId, setActiveStageId] = useState<NumberExpressStageId>('sys-1');
  const [taskIdxByStage, setTaskIdxByStage] = useState<Record<NumberExpressStageId, number>>({
    'sys-1': 0,
    'sys-2': 0,
    'sys-3': 0,
    'sys-4': 0,
    'sys-5': 0,
    'sys-6': 0,
    'grand-challenge': 0,
  });

  // Preserve answers across lang toggles and task navigation
  const [answersByTask, setAnswersByTask] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);

  const [numiMood, setNumiMood] = useState<NumiMood>('greeting');
  const [numiMsgVi, setNumiMsgVi] = useState('');
  const [numiMsgEn, setNumiMsgEn] = useState('');
  const [showHint, setShowHint] = useState(false);

  const [taskFeedback, setTaskFeedback] = useState<{
    taskId: string;
    isCorrect: boolean;
    msgVi: string;
    msgEn: string;
    expVi: string;
    expEn: string;
  } | null>(null);

  const [stageBanner, setStageBanner] = useState<{
    stageId: NumberExpressStageId;
    titleVi: string;
    titleEn: string;
    messageVi: string;
    messageEn: string;
    bonusPoints: number;
    nextStageId: NumberExpressStageId | null;
  } | null>(null);

  const [accelerating, setAccelerating] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const elapsedRef = useRef(0);

  const [showGuideModal, setShowGuideModal] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(() => audioManager.isSoundEffectsEnabled());
  const [trainMusicOn, setTrainMusicOn] = useState(false);

  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  const loadGame = async () => {
    setLoading(true);
    setError('');
    try {
      const [gameRes, runList] = await Promise.all([
        api.getNumberExpressGame('number-express-topic-3'),
        api.getNumberExpressRuns().catch(() => []),
      ]);
      setGame(gameRes.game);
      setProgress(gameRes.progress);
      setRuns(runList);
      setElapsedSeconds(gameRes.progress.elapsedSeconds || 0);
      elapsedRef.current = gameRes.progress.elapsedSeconds || 0;
      setActiveStageId(gameRes.progress.currentStage || 'sys-1');

      const nextIdx: Record<NumberExpressStageId, number> = {
        'sys-1': 0,
        'sys-2': 0,
        'sys-3': 0,
        'sys-4': 0,
        'sys-5': 0,
        'sys-6': 0,
        'grand-challenge': 0,
      };
      for (const st of gameRes.game.stages) {
        const firstOpen = st.tasks.findIndex(
          (t) => !gameRes.progress.completedTaskIds.includes(t.id)
        );
        nextIdx[st.id] = firstOpen >= 0 ? firstOpen : 0;
      }
      setTaskIdxByStage(nextIdx);

      setNumiMood('greeting');
      setNumiMsgVi(gameRes.game.storyIntroVi);
      setNumiMsgEn(gameRes.game.storyIntroEn);
      setScreen('TITLE_MENU');
    } catch (err: any) {
      setError(
        err.message ||
          (lang === 'vi'
            ? 'Không thể tải game Number Express – Chuyến Tàu Siêu Tốc.'
            : 'Unable to load Number Express game.')
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGame();
    return () => {
      audioManager.stopTrainMusic();
      if (elapsedRef.current > 0) {
        void api.saveNumberExpressElapsed(elapsedRef.current).catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Active play clock (runs only while actively playing)
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen]);

  const activeStage =
    game?.stages.find((s) => s.id === activeStageId) || game?.stages[0] || null;
  const activeTaskIdx = taskIdxByStage[activeStageId] || 0;
  const activeTask = activeStage?.tasks[activeTaskIdx] || activeStage?.tasks[0] || null;

  const handleStartJourney = () => {
    if (!game || !progress) return;
    audioManager.play('train_start');
    if (progress.completedFinal && progress.status === 'completed') {
      setScreen('VICTORY');
      setNumiMood('celebrating');
      return;
    }
    const targetStage = progress.currentStage || 'sys-1';
    setActiveStageId(targetStage);
    const st = game.stages.find((s) => s.id === targetStage);
    if (st) {
      setNumiMood('guiding');
      setNumiMsgVi(st.storyVi);
      setNumiMsgEn(st.storyEn);
    }
    setScreen('PLAYING');
  };

  const handleSelectStage = async (stageId: NumberExpressStageId) => {
    if (!game || !progress) return;
    const stIndex = game.stages.findIndex((s) => s.id === stageId);
    const unlocked =
      stIndex === 0 || progress.completedSystemIds.includes(game.stages[stIndex - 1].id);
    if (!unlocked) {
      audioManager.play('incorrect');
      setNumiMood('encouraging');
      setNumiMsgVi(
        'Hệ thống này đang khóa! Em hãy hoàn thành hệ thống trước đó để mở khóa nhé.'
      );
      setNumiMsgEn(
        'This system is locked! Finish the preceding system first to unlock it.'
      );
      return;
    }

    audioManager.play('click');
    setActiveStageId(stageId);
    setStageBanner(null);
    setTaskFeedback(null);
    setShowHint(false);
    const st = game.stages[stIndex];
    if (st) {
      setNumiMood('guiding');
      setNumiMsgVi(st.storyVi);
      setNumiMsgEn(st.storyEn);
    }
    const updated = await api.switchNumberExpressStage(stageId, elapsedSeconds).catch(() => null);
    if (updated) setProgress(updated);
  };

  const handleEnterStageFromMenu = async (stageId: NumberExpressStageId) => {
    if (!game || !progress) return;
    const stIndex = game.stages.findIndex((s) => s.id === stageId);
    const unlocked =
      stIndex === 0 || progress.completedSystemIds.includes(game.stages[stIndex - 1].id);
    if (!unlocked) {
      audioManager.play('incorrect');
      return;
    }

    audioManager.play('train_start');
    setActiveStageId(stageId);
    setStageBanner(null);
    setTaskFeedback(null);
    setShowHint(false);
    const st = game.stages[stIndex];
    if (st) {
      setNumiMood('guiding');
      setNumiMsgVi(st.storyVi);
      setNumiMsgEn(st.storyEn);
    }
    setScreen('PLAYING');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const updated = await api.switchNumberExpressStage(stageId, elapsedSeconds).catch(() => null);
    if (updated) setProgress(updated);
  };

  const handleVerifyActiveTask = async () => {
    if (!activeTask || !game || !progress) return;
    setSubmitting(true);
    setTaskFeedback(null);

    try {
      const answer = answersByTask[activeTask.id];
      const res = await api.verifyNumberExpressTask(activeTask.id, answer, elapsedSeconds);
      setProgress(res.progress);

      if (!res.isCorrect) {
        audioManager.play('incorrect');
        setNumiMood('encouraging');
        setNumiMsgVi(res.feedbackVi);
        setNumiMsgEn(res.feedbackEn);
        setTaskFeedback({
          taskId: activeTask.id,
          isCorrect: false,
          msgVi: res.feedbackVi,
          msgEn: res.feedbackEn,
          expVi: '',
          expEn: '',
        });
        return;
      }

      // Correct answer!
      setTaskFeedback({
        taskId: activeTask.id,
        isCorrect: true,
        msgVi: res.feedbackVi,
        msgEn: res.feedbackEn,
        expVi: res.explanationVi,
        expEn: res.explanationEn,
      });

      if (res.justCompletedGame) {
        audioManager.play('game_victory');
        setAccelerating(true);
        window.setTimeout(() => setAccelerating(false), 1200);
        setNumiMood('celebrating');
        setNumiMsgVi(
          `Tuyệt vời ${studentName}! Đoàn tàu Number Express đã cập bến Nhà ga Trung tâm rực rỡ pháo hoa!`
        );
        setNumiMsgEn(
          `Magnificent ${studentName}! Number Express has docked at Grand Central Station under fireworks!`
        );
        setScreen('VICTORY');
        window.setTimeout(() => {
          api
            .getNumberExpressRuns()
            .then((r) => setRuns(r))
            .catch(() => {});
        }, 500);
        return;
      }

      if (res.stageJustCompleted) {
        audioManager.play('train_boost');
        setAccelerating(true);
        window.setTimeout(() => setAccelerating(false), 1100);
        setNumiMood('celebrating');
        const st = game.stages.find((s) => s.id === res.stageJustCompleted);
        if (st) {
          setStageBanner({
            stageId: st.id,
            titleVi: st.rewardTitleVi,
            titleEn: st.rewardTitleEn,
            messageVi: st.rewardMessageVi,
            messageEn: st.rewardMessageEn,
            bonusPoints: res.bonusAwarded,
            nextStageId: res.nextStageUnlocked,
          });
          setNumiMsgVi(st.rewardMessageVi);
          setNumiMsgEn(st.rewardMessageEn);
        }
        return;
      }

      audioManager.play('correct');
      setNumiMood('happy');
      setNumiMsgVi(`${res.feedbackVi} ${res.explanationVi}`.trim());
      setNumiMsgEn(`${res.feedbackEn} ${res.explanationEn}`.trim());
    } catch (err: any) {
      audioManager.play('incorrect');
      setNumiMood('encouraging');
      setNumiMsgVi(err.message || 'Có lỗi khi kiểm tra thao tác.');
      setNumiMsgEn(err.message || 'Unable to verify console action.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceTaskOrStage = async () => {
    if (!activeStage || !progress) return;
    audioManager.play('click');
    setTaskFeedback(null);
    setShowHint(false);

    if (activeTaskIdx + 1 < activeStage.tasks.length) {
      setTaskIdxByStage((prev) => ({
        ...prev,
        [activeStage.id]: activeTaskIdx + 1,
      }));
      return;
    }

    if (stageBanner?.nextStageId) {
      await handleSelectStage(stageBanner.nextStageId);
    }
  };

  const handlePlayAgain = async () => {
    setLoading(true);
    try {
      const res = await api.resetNumberExpressRun();
      setProgress(res.progress);
      setAnswersByTask({});
      setElapsedSeconds(0);
      elapsedRef.current = 0;
      setActiveStageId('sys-1');
      setTaskIdxByStage({
        'sys-1': 0,
        'sys-2': 0,
        'sys-3': 0,
        'sys-4': 0,
        'sys-5': 0,
        'sys-6': 0,
        'grand-challenge': 0,
      });
      setStageBanner(null);
      setTaskFeedback(null);
      setShowHint(false);
      setNumiMood('guiding');
      if (game) {
        const first = game.stages[0];
        setNumiMsgVi(first.storyVi);
        setNumiMsgEn(first.storyEn);
      }
      setScreen('PLAYING');
      audioManager.play('train_start');
    } catch (err: any) {
      setError(err.message || 'Không thể bắt đầu hành trình mới.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center text-slate-600 font-semibold">
        {lang === 'vi'
          ? 'Đang khởi động toa điều khiển Number Express...'
          : 'Powering up Number Express control cabin...'}
      </div>
    );
  }

  if (error || !game || !progress) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            {lang === 'vi' ? 'Chưa thể mở Number Express' : 'Number Express Locked'}
          </h2>
          <p className="text-sm text-slate-700">{error}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onGoToTopicLessons}
              className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold cursor-pointer"
            >
              {lang === 'vi' ? 'Vào học Chủ đề 3' : 'Go to Topic 3 Lessons'}
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold cursor-pointer"
            >
              {lang === 'vi' ? 'Về danh mục Game' : 'Back to Catalog'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== SCREEN 1: INTRO / TITLE MENU ====================
  if (screen === 'TITLE_MENU') {
    const hasProgress = progress.completedTaskIds.length > 0 && !progress.completedFinal;
    const isCompleted = progress.completedFinal && progress.status === 'completed';

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              audioManager.stopTrainMusic();
              onBackToCatalog();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{lang === 'vi' ? 'Quay về Danh mục Game' : 'Back to Game Catalog'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              setShowGuideModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs sm:text-sm font-bold text-sky-900 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>{lang === 'vi' ? 'Hướng dẫn nhiệm vụ' : 'Mission Guide'}</span>
          </button>
        </div>

        {/* Hero Cover Card */}
        <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 relative min-h-[260px] bg-sky-950">
            <img
              src={game.coverImageUrl}
              alt={lang === 'vi' ? game.titleVi : game.titleEn}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white space-y-1.5">
              <div className="text-xs font-extrabold text-amber-300 tracking-wide">
                {lang === 'vi'
                  ? 'CHỦ ĐỀ 3 · SỐ CÓ NHIỀU CHỮ SỐ'
                  : 'TOPIC 3 · MULTI-DIGIT NUMBERS'}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
                {lang === 'vi' ? game.titleVi : game.titleEn}
              </h1>
              <p className="text-xs sm:text-sm text-sky-200 font-semibold">
                {lang === 'vi' ? game.subtitleVi : game.subtitleEn}
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <NumiAssistant
                lang={lang}
                avatarUrl={game.numiAvatarUrl}
                mood="greeting"
                messageVi={game.storyIntroVi}
                messageEn={game.storyIntroEn}
                showHint={false}
                onToggleHint={() => {}}
              />

              {/* Compact Run Telemetry */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                  <div className="text-[11px] font-bold text-amber-800">
                    {lang === 'vi' ? 'Điểm cao nhất' : 'Best Score'}
                  </div>
                  <div className="font-math tabular-nums text-lg font-extrabold text-amber-950 mt-0.5">
                    {progress.bestScore}/{game.maxScore}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
                  <div className="text-[11px] font-bold text-sky-800">
                    {lang === 'vi' ? 'Tiến độ chặng' : 'Systems'}
                  </div>
                  <div className="font-math tabular-nums text-lg font-extrabold text-sky-950 mt-0.5">
                    {progress.completedSystemIds.length}/7
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[11px] font-bold text-emerald-800">
                    {lang === 'vi' ? 'Thao tác đúng' : 'Solved'}
                  </div>
                  <div className="font-math tabular-nums text-lg font-extrabold text-emerald-950 mt-0.5">
                    {progress.completedTaskIds.length}/{game.totalTasks}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleStartJourney}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-extrabold text-base shadow-sm cursor-pointer transition-colors"
              >
                <TrainFront className="w-5 h-5" />
                <span>
                  {isCompleted
                    ? lang === 'vi'
                      ? 'Xem Bảng Vinh Danh'
                      : 'View Victory Screen'
                    : hasProgress
                    ? lang === 'vi'
                      ? 'Tiếp tục hành trình'
                      : 'Resume Journey'
                    : lang === 'vi'
                    ? 'Bắt đầu hành trình'
                    : 'Start Journey'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {isCompleted && (
                <button
                  type="button"
                  onClick={handlePlayAgain}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl border-2 border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 font-display font-bold text-sm cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{lang === 'vi' ? 'Chơi lại từ đầu' : 'Play Again'}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 7-Stage Roadmap Overview */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Compass className="w-5 h-5 text-sky-600" />
              <span>
                {lang === 'vi'
                  ? 'Hành trình 6 Hệ thống Vận hành & Thử thách Cuối'
                  : 'Unified 6-System Route & Grand Challenge'}
              </span>
            </h2>
            <span className="text-xs font-bold text-slate-500 font-math tabular-nums">
              {studentName} · {studentClass}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {game.stages.map((st, idx) => {
              const done = progress.completedSystemIds.includes(st.id);
              const isUnlocked =
                idx === 0 || progress.completedSystemIds.includes(game.stages[idx - 1].id);
              const solvedInStage = st.tasks.filter((t) =>
                progress.completedTaskIds.includes(t.id)
              ).length;
              const isGrand = st.id === 'grand-challenge';

              return (
                <article
                  key={st.id}
                  className={`rounded-2xl border bg-white overflow-hidden flex flex-col transition-all duration-200 ${
                    done
                      ? 'border-emerald-300 shadow-xs hover:shadow-md'
                      : isUnlocked
                      ? isGrand
                        ? 'border-rose-300 shadow-xs hover:shadow-md'
                        : 'border-slate-200 shadow-xs hover:shadow-md'
                      : 'border-slate-200 opacity-80'
                  }`}
                >
                  {/* Large Clean Illustration — Zero Text Overlaid */}
                  <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                    {st.backgroundImageUrl && (
                      <img
                        src={st.backgroundImageUrl}
                        alt={lang === 'vi' ? st.nameVi : st.nameEn}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className={`w-full h-full object-cover transition-transform duration-300 ${
                          isUnlocked ? 'hover:scale-105' : 'grayscale opacity-70'
                        }`}
                      />
                    )}
                  </div>

                  {/* All Text, Status, Progress & Action Button Below Image */}
                  <div
                    className={`p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4 ${
                      done
                        ? 'bg-emerald-50/30'
                        : isGrand && isUnlocked
                        ? 'bg-rose-50/30'
                        : 'bg-white'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className={isGrand ? 'text-rose-700' : 'text-sky-700'}>
                          {lang === 'vi' ? st.lessonRefVi : st.lessonRefEn}
                        </span>
                        <span
                          className={`shrink-0 ${
                            done
                              ? 'text-emerald-700'
                              : isUnlocked
                              ? 'text-sky-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {done
                            ? lang === 'vi'
                              ? 'Đã hoàn thành'
                              : 'Completed'
                            : isUnlocked
                            ? lang === 'vi'
                              ? 'Đang mở khóa'
                              : 'Unlocked'
                            : lang === 'vi'
                            ? 'Chưa mở khóa'
                            : 'Locked'}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-extrabold text-slate-900 leading-snug">
                        {lang === 'vi' ? st.nameVi : st.nameEn}
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {lang === 'vi' ? st.subtitleVi : st.subtitleEn}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 font-math tabular-nums">
                        <span>
                          {lang === 'vi' ? 'Tiến độ:' : 'Progress:'} {solvedInStage}/{st.tasks.length}
                        </span>
                        <span className="text-amber-700 font-bold">
                          +{st.bonusPoints} {lang === 'vi' ? 'điểm thưởng' : 'bonus pts'}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!isUnlocked}
                        onClick={() => handleEnterStageFromMenu(st.id)}
                        className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                          done
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer'
                            : isUnlocked
                            ? isGrand
                              ? 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer'
                              : 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {done ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              {lang === 'vi' ? 'Xem lại / Ôn tập' : 'Review Zone'}
                            </span>
                          </>
                        ) : isUnlocked ? (
                          <>
                            <Play className="w-4 h-4" />
                            <span>
                              {lang === 'vi' ? 'Bắt đầu khu vực' : 'Start Zone'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>
                              {lang === 'vi'
                                ? `Hoàn thành Hệ thống ${st.orderNum - 1}`
                                : `Complete System ${st.orderNum - 1}`}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Past Completed Journeys */}
        {runs.length > 0 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
            <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-sky-600" />
              <span>{lang === 'vi' ? 'Lịch sử các chuyến tàu đã hoàn thành' : 'Completed Express Runs'}</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">{lang === 'vi' ? 'Lượt' : 'Run'}</th>
                    <th className="py-2 pr-3">{lang === 'vi' ? 'Điểm số' : 'Score'}</th>
                    <th className="py-2 pr-3">{lang === 'vi' ? 'Huy hiệu' : 'Badge'}</th>
                    <th className="py-2 pr-3">{lang === 'vi' ? 'Thời gian' : 'Time'}</th>
                    <th className="py-2">{lang === 'vi' ? 'Danh hiệu' : 'Title'}</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 last:border-b-0">
                      <td className="py-2 pr-3 font-math font-bold">#{r.attemptNumber}</td>
                      <td className="py-2 pr-3 font-math tabular-nums font-extrabold text-amber-700">
                        {r.score}/{game.maxScore}
                      </td>
                      <td className="py-2 pr-3 font-semibold capitalize">{r.badgeTier}</td>
                      <td className="py-2 pr-3 font-math tabular-nums">{formatDuration(r.elapsedSeconds)}</td>
                      <td className="py-2 font-semibold text-slate-700">{r.titleEarned}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {showGuideModal && renderGuideModal()}
      </div>
    );
  }

  function renderGuideModal() {
    if (!game) return null;
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4 shadow-xl border border-slate-200">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-extrabold text-slate-900">
              {lang === 'vi' ? 'Hướng dẫn Điều hành Number Express' : 'Number Express Operations Guide'}
            </h3>
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {game.stages.map((st) => (
              <div key={st.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-extrabold text-slate-900">
                  {lang === 'vi' ? st.nameVi : st.nameEn}{' '}
                  <span className="text-sky-700 font-semibold">
                    ({lang === 'vi' ? st.lessonRefVi : st.lessonRefEn})
                  </span>
                </div>
                <p className="mt-1">{lang === 'vi' ? st.howToVi : st.howToEn}</p>
              </div>
            ))}
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-semibold">
              {lang === 'vi'
                ? 'Tính điểm: +10đ mỗi thao tác đúng (tối đa 210đ), +30đ mỗi hệ thống (180đ), +50đ Thử thách Cuối, +100đ Hoàn thành hành trình = 540đ. Trả lời sai KHÔNG bị trừ điểm!'
                : 'Scoring: +10 pts per task (210 max), +30 pts per system (180 max), +50 pts Grand Challenge, +100 pts Full Journey = 540 pts. Wrong answers NEVER deduct points!'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuideModal(false)}
            className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
          >
            {lang === 'vi' ? 'Đã rõ, quay lại buồng lái!' : 'Got it, back to cockpit!'}
          </button>
        </div>
      </div>
    );
  }

  // ==================== SCREEN 4: GRAND VICTORY SCREEN ====================
  if (screen === 'VICTORY') {
    const totalAttempts = Math.max(1, progress.correctCount + progress.wrongAttempts);
    const accuracyPct = Math.round((progress.correctCount / totalAttempts) * 100);
    const badgeInfo = getBadgeMeta(progress.badgeTier, lang);

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <style>{`
          @keyframes nxBurst {
            0% { transform: scale(0.3); opacity: 0.95; }
            60% { transform: scale(1.15); opacity: 0.85; }
            100% { transform: scale(1.45); opacity: 0; }
          }
          .nx-firework {
            animation: nxBurst 2.4s ease-out infinite;
          }
        `}</style>

        {/* Grand Central Station Banner with Fireworks */}
        <section className="relative rounded-3xl overflow-hidden border-2 border-amber-300 shadow-lg bg-slate-950">
          <img
            src={game.grandStationImageUrl}
            alt="Grand Central Station"
            referrerPolicy="no-referrer"
            className="w-full h-64 sm:h-80 object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />

          {/* Compositor-safe CSS Fireworks */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="nx-firework absolute top-8 left-12 w-20 h-20 rounded-full border-4 border-dashed border-amber-300" />
            <div className="nx-firework [animation-delay:0.8s] absolute top-10 right-16 w-24 h-24 rounded-full border-4 border-dashed border-rose-400" />
            <div className="nx-firework [animation-delay:1.5s] absolute top-16 left-1/2 w-16 h-16 rounded-full border-4 border-dashed border-cyan-300" />
          </div>

          <div className="relative z-10 p-6 sm:p-8 text-white space-y-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-display font-extrabold text-xs">
              <Trophy className="w-4 h-4" />
              <span>NUMBER EXPRESS MASTER – BẬC THẦY ĐIỀU HÀNH SỐ HỌC</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              {lang === 'vi'
                ? `Chúc mừng Trưởng ban ${studentName} (${studentClass})!`
                : `Congratulations Chief Operator ${studentName} (${studentClass})!`}
            </h1>
            <p className="text-sm sm:text-base text-sky-100 max-w-2xl">
              {lang === 'vi'
                ? 'Đoàn tàu siêu tốc Number Express đã hoàn thành toàn bộ 6 hệ thống và cập bến Nhà ga Trung tâm phục vụ Đại hội Những Con Số!'
                : 'The Number Express restored all 6 systems and arrived safely at Grand Central Station for the Great Number Congress!'}
            </p>
          </div>
        </section>

        <NumiAssistant
          lang={lang}
          avatarUrl={game.numiAvatarUrl}
          mood="celebrating"
          messageVi="Hoan hô! Tất cả các toa tàu đều lấp lánh ánh sáng số học! Em hãy xem bảng thành tích và huy hiệu đạt được nhé!"
          messageEn="Bravo! Every express carriage gleams with number mastery! Check out your dispatcher score and badge below!"
          showHint={false}
          onToggleHint={() => {}}
        />

        {/* Badge & Complete Score Breakdown */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
          <div className={`p-4 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-3 ${badgeInfo.cls}`}>
            <div className="flex items-center gap-3">
              <Award className="w-8 h-8 shrink-0" />
              <div>
                <div className="font-display font-extrabold text-base sm:text-lg">
                  {badgeInfo.label}
                </div>
                <div className="text-xs font-semibold opacity-90">{badgeInfo.note}</div>
              </div>
            </div>
            <div className="font-math tabular-nums text-2xl font-extrabold">
              {progress.score} / {game.maxScore}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
              <div className="text-[11px] font-bold text-amber-800">
                {lang === 'vi' ? 'Tổng điểm' : 'Score'}
              </div>
              <div className="font-math tabular-nums text-lg font-extrabold text-amber-950">
                {progress.score}/{game.maxScore}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
              <div className="text-[11px] font-bold text-sky-800">
                {lang === 'vi' ? 'Hệ thống' : 'Systems'}
              </div>
              <div className="font-math tabular-nums text-lg font-extrabold text-sky-950">
                {progress.completedSystemIds.length}/7
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div className="text-[11px] font-bold text-emerald-800">
                {lang === 'vi' ? 'Nhiệm vụ đúng' : 'Correct'}
              </div>
              <div className="font-math tabular-nums text-lg font-extrabold text-emerald-950">
                {progress.correctCount}/{game.totalTasks}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
              <div className="text-[11px] font-bold text-rose-800">
                {lang === 'vi' ? 'Lần thử sai' : 'Wrong Tries'}
              </div>
              <div className="font-math tabular-nums text-lg font-extrabold text-rose-950">
                {progress.wrongAttempts}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200">
              <div className="text-[11px] font-bold text-indigo-800">
                {lang === 'vi' ? 'Độ chính xác' : 'Accuracy'}
              </div>
              <div className="font-math tabular-nums text-lg font-extrabold text-indigo-950">
                {accuracyPct}%
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200">
              <div className="text-[11px] font-bold text-slate-700">
                {lang === 'vi' ? 'Thời gian' : 'Time'}
              </div>
              <div className="font-math tabular-nums text-lg font-extrabold text-slate-900">
                {formatDuration(elapsedSeconds)}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handlePlayAgain}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-extrabold text-sm sm:text-base cursor-pointer shadow-sm"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Chơi lại để chinh phục điểm tối đa' : 'Play Again'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                setScreen('TITLE_MENU');
              }}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Màn hình chính Game' : 'Game Title Menu'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                audioManager.stopTrainMusic();
                onBackToCatalog();
              }}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Quay về Danh mục Game' : 'Back to Catalog'}</span>
            </button>
          </div>
        </section>

        {/* Play History */}
        {runs.length > 0 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3">
            <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-sky-600" />
              <span>{lang === 'vi' ? 'Lịch sử thành tích' : 'Run History'}</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">{lang === 'vi' ? 'Lượt' : 'Run'}</th>
                    <th className="py-2 pr-3">{lang === 'vi' ? 'Điểm' : 'Score'}</th>
                    <th className="py-2 pr-3">{lang === 'vi' ? 'Huy hiệu' : 'Badge'}</th>
                    <th className="py-2 pr-3">{lang === 'vi' ? 'Sai' : 'Wrong'}</th>
                    <th className="py-2">{lang === 'vi' ? 'Thời gian' : 'Duration'}</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 last:border-b-0">
                      <td className="py-2 pr-3 font-math font-bold">#{r.attemptNumber}</td>
                      <td className="py-2 pr-3 font-math tabular-nums font-extrabold text-amber-700">
                        {r.score}/{game.maxScore}
                      </td>
                      <td className="py-2 pr-3 font-semibold capitalize">{r.badgeTier}</td>
                      <td className="py-2 pr-3 font-math tabular-nums">{r.wrongAttempts}</td>
                      <td className="py-2 font-math tabular-nums">{formatDuration(r.elapsedSeconds)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    );
  }

  // ==================== SCREEN 2 & 3: ACTIVE CONTROL ROOM (+ PAUSE OVERLAY) ====================
  const activeTaskSolved = activeTask
    ? progress.completedTaskIds.includes(activeTask.id)
    : false;
  const isStageCompleted = activeStage
    ? progress.completedSystemIds.includes(activeStage.id)
    : false;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
      {/* Top Control Room HUD */}
      <header className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-sky-700">
            <span>{lang === 'vi' ? game.titleVi : game.titleEn}</span>
            <span aria-hidden="true">·</span>
            <span>
              {activeStage
                ? lang === 'vi'
                  ? activeStage.nameVi
                  : activeStage.nameEn
                : ''}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {lang === 'vi'
              ? `Trưởng ban: ${studentName} (${studentClass}) · Lượt #${progress.attemptsCount}`
              : `Operator: ${studentName} (${studentClass}) · Run #${progress.attemptsCount}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-math tabular-nums text-sm font-extrabold flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>
              {progress.score}/{game.maxScore}
            </span>
          </div>

          <div className="px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 font-math tabular-nums text-xs font-bold flex items-center gap-1.5">
            <Flag className="w-3.5 h-3.5 text-sky-600" />
            <span>
              {progress.completedSystemIds.length}/7{' '}
              {lang === 'vi' ? 'chặng' : 'stages'}
            </span>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 font-math tabular-nums text-xs font-bold flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-600" />
            <span>{formatDuration(elapsedSeconds)}</span>
          </div>

          {progress.completedFinal && (
            <button
              type="button"
              onClick={() => setScreen('VICTORY')}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              {lang === 'vi' ? 'Bảng Vinh danh' : 'Victory Screen'}
            </button>
          )}
        </div>
      </header>

      {/* Panoramic Window + Train Car Route Map */}
      <ExpressTrainScene
        lang={lang}
        stages={game.stages}
        activeStageId={activeStageId}
        completedSystemIds={progress.completedSystemIds}
        completedTaskIds={progress.completedTaskIds}
        accelerating={accelerating}
        onSelectStage={handleSelectStage}
      />

      {/* Numi Guide Bar */}
      <NumiAssistant
        lang={lang}
        avatarUrl={game.numiAvatarUrl}
        mood={numiMood}
        messageVi={numiMsgVi}
        messageEn={numiMsgEn}
        hintVi={activeTask?.hintVi}
        hintEn={activeTask?.hintEn}
        showHint={showHint}
        onToggleHint={() => setShowHint((v) => !v)}
      />

      {/* Stage Completed Acceleration Banner */}
      {stageBanner && (
        <div className="rounded-3xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-sky-50 to-amber-50 p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>
                +{stageBanner.bonusPoints} {lang === 'vi' ? 'điểm thưởng' : 'bonus pts'} ·{' '}
                {lang === 'vi' ? stageBanner.titleVi : stageBanner.titleEn}
              </span>
            </div>
            <p className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              {lang === 'vi' ? stageBanner.messageVi : stageBanner.messageEn}
            </p>
          </div>
          {stageBanner.nextStageId && (
            <button
              type="button"
              onClick={() => handleSelectStage(stageBanner.nextStageId!)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-xs shrink-0 cursor-pointer"
            >
              <span>
                {stageBanner.nextStageId === 'grand-challenge'
                  ? lang === 'vi'
                    ? 'Tiến vào Thử thách Cuối'
                    : 'Enter Grand Challenge'
                  : lang === 'vi'
                  ? 'Khởi hành hệ thống tiếp theo'
                  : 'Launch Next System'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Main Control Room Workbench */}
      {activeStage && activeTask && (
        <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          {/* Active System Backdrop Header */}
          <div className="relative p-5 bg-slate-900 text-white overflow-hidden">
            <img
              src={game.controlRoomImageUrl}
              alt="Number Express Control Cabin"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-25"
            />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-sky-300">
                  {lang === 'vi' ? activeStage.lessonRefVi : activeStage.lessonRefEn}
                </div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold">
                  {lang === 'vi' ? activeStage.nameVi : activeStage.nameEn}
                </h2>
                <p className="text-xs text-slate-200 mt-0.5">
                  {lang === 'vi' ? activeStage.howToVi : activeStage.howToEn}
                </p>
              </div>

              {/* Task 1 / 2 / 3 Stepper */}
              <div className="flex flex-wrap gap-2">
                {activeStage.tasks.map((t, idx) => {
                  const solved = progress.completedTaskIds.includes(t.id);
                  const active = idx === activeTaskIdx;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        audioManager.play('click');
                        setTaskIdxByStage((prev) => ({
                          ...prev,
                          [activeStage.id]: idx,
                        }));
                        setTaskFeedback(null);
                        setShowHint(false);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-slate-950 shadow-xs'
                          : solved
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {solved && <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>
                        {idx + 1}. {lang === 'vi' ? t.badgeVi : t.badgeEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Task Prompt & Interactive Console */}
          <div className="p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-sky-700">
                  {lang === 'vi' ? activeTask.badgeVi : activeTask.badgeEn} · +
                  {activeTask.points} {lang === 'vi' ? 'điểm' : 'pts'}
                </span>
                {isStageCompleted && (
                  <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {lang === 'vi' ? 'Hệ thống đã hoàn thành' : 'System Online'}
                  </span>
                )}
              </div>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                {lang === 'vi' ? activeTask.titleVi : activeTask.titleEn}
              </h3>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {lang === 'vi' ? activeTask.promptVi : activeTask.promptEn}
              </p>
            </div>

            <InteractiveNumberConsole
              key={activeTask.id}
              task={activeTask}
              lang={lang}
              answer={answersByTask[activeTask.id]}
              isSolved={activeTaskSolved}
              onChangeAnswer={(next) =>
                setAnswersByTask((prev) => ({
                  ...prev,
                  [activeTask.id]: next,
                }))
              }
              onSubmit={handleVerifyActiveTask}
              submitting={submitting}
            />

            {/* Positive Feedback / Explanation Box */}
            {taskFeedback && taskFeedback.taskId === activeTask.id && (
              <div
                className={`p-4 rounded-2xl border-2 space-y-2 ${
                  taskFeedback.isCorrect
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-amber-300 bg-amber-50 text-amber-950'
                }`}
              >
                <div className="font-display font-extrabold text-sm sm:text-base">
                  {lang === 'vi' ? taskFeedback.msgVi : taskFeedback.msgEn}
                </div>
                {(taskFeedback.expVi || taskFeedback.expEn) && (
                  <p className="text-xs sm:text-sm opacity-90">
                    {lang === 'vi' ? taskFeedback.expVi : taskFeedback.expEn}
                  </p>
                )}
                {taskFeedback.isCorrect && activeTaskIdx + 1 < activeStage.tasks.length && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleAdvanceTaskOrStage}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      <span>
                        {lang === 'vi'
                          ? 'Tiếp tục thao tác tiếp theo'
                          : 'Next Task'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Bottom Persistent Control Dock */}
      <footer className="rounded-2xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              setShowGuideModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-sky-600" />
            <span>{lang === 'vi' ? 'Hướng dẫn' : 'Guide'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              void api.saveNumberExpressElapsed(elapsedSeconds).catch(() => {});
              setScreen('PAUSED');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Pause className="w-4 h-4 text-amber-600" />
            <span>{lang === 'vi' ? 'Tạm dừng' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !sfxEnabled;
              setSfxEnabled(next);
              audioManager.setSoundEffectsEnabled(next);
              if (next) audioManager.play('click');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
              sfxEnabled
                ? 'border-cyan-200 bg-cyan-50 text-cyan-800'
                : 'border-slate-200 bg-slate-100 text-slate-500'
            }`}
          >
            {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{lang === 'vi' ? 'Âm thanh' : 'SFX'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !trainMusicOn;
              setTrainMusicOn(next);
              audioManager.setTrainMusicEnabled(next);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
              trainMusicOn
                ? 'border-violet-200 bg-violet-50 text-violet-800'
                : 'border-slate-200 bg-slate-100 text-slate-600'
            }`}
          >
            <Music className="w-4 h-4" />
            <span>{lang === 'vi' ? 'Nhạc hành trình' : 'Train Music'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              void api.saveNumberExpressElapsed(elapsedSeconds).catch(() => {});
              setScreen('TITLE_MENU');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{lang === 'vi' ? 'Màn hình chính Game' : 'Game Menu'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              audioManager.stopTrainMusic();
              void api.saveNumberExpressElapsed(elapsedSeconds).catch(() => {});
              onBackToCatalog();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{lang === 'vi' ? 'Danh mục Game' : 'Catalog'}</span>
          </button>
        </div>
      </footer>

      {showGuideModal && renderGuideModal()}

      {/* Pause Overlay */}
      {screen === 'PAUSED' && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-xl border border-slate-200">
            <TrainFront className="w-10 h-10 text-sky-600 mx-auto" />
            <h3 className="font-display text-xl font-extrabold text-slate-900">
              {lang === 'vi' ? 'Chuyến tàu đang tạm dừng' : 'Express Paused'}
            </h3>
            <p className="text-sm text-slate-600">
              {lang === 'vi'
                ? 'Điểm số, thao tác đã hoàn thành và đồng hồ hành trình đã được lưu an toàn trên đám mây.'
                : 'Your score, completed tasks, and timer are safely saved to the cloud.'}
            </p>
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                setScreen('PLAYING');
              }}
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Tiếp tục hành trình' : 'Resume Journey'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
